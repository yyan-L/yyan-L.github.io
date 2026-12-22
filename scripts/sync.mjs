import {readFileSync,writeFileSync,appendFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const id='S2sDersAAAAJ'
const orcid='0009-0007-6279-4570'
const url='https://scholar.google.com/citations?user='+id+'&hl=en&pagesize=100&sortby=pubdate'
const file='contents/publications.js'
const papers=JSON.parse(readFileSync(file,'utf8').replace(/^\s*const publications\s*=\s*/,'').replace(/;\s*$/,''))
assert(papers.length>0)
const entities={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '}
function clean(s=''){
 return s.replace(/<[^>]*>/g,'').replace(/&(#x[\da-f]+|#\d+|\w+);/gi,(m,k)=>k.startsWith('#')?String.fromCodePoint(Number(k.slice(1).replace(/^x/,'0x'))):entities[k]??m).replace(/\s+/g,' ').trim()
}
const key=s=>clean(s).normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
function parse(html){
 assert.equal(clean(html.match(/id="gsc_prf_in"[^>]*>([^<]+)/)?.[1]),'Yan Liu','Unexpected Scholar profile')
 const rows=[]
 for(const [row] of html.matchAll(/<tr class="gsc_a_tr"[^>]*>.*?<\/tr>/gs)){
  const title=clean(row.match(/class="gsc_a_at"[^>]*>(.*?)<\/a>/s)?.[1])
  const token=row.match(/citation_for_view=S2sDersAAAAJ:([\w-]+)/)?.[1]
  const [authors,journal]=[...row.matchAll(/<div class="gs_gray">(.*?)<\/div>/gs)].map(m=>clean(m[1].split('<span')[0]))
  const year=row.match(/class="gsc_a_y"[^>]*>.*?(\d{4})/s)?.[1]||'In press'
  assert(title&&token&&authors,'Scholar markup changed')
  rows.push({title,authors,journal:journal||'Google Scholar',year,scholarId:token})
 }
 assert(rows.length,'Empty Scholar response')
 return rows
}
async function get(url){
 const r=await fetch(url,{signal:AbortSignal.timeout(url.includes('crossref.org')?60000:25000),headers:{'User-Agent':'YanLiuAcademicHomepage/1.0 (+https://yyan-l.github.io/)'}})
 if(!r.ok)throw Error(new URL(url).hostname+' returned '+r.status)
 return r
}
function enrich(row,items){
 for(const work of items){
  if(!work.title?.[0]||key(work.title[0])!==key(row.title)||!/^10\.\d{4,9}\/\S+$/i.test(work.DOI)||/\.s\d+$/i.test(work.DOI))continue
  const names=work.author?.map(a=>[a.given,a.family].filter(Boolean).join(' '))||[]
  const matches=work.author?.filter((a,i)=>names[i]==='Yan Liu'&&(!a.ORCID||a.ORCID.endsWith(orcid)))||[]
  if(matches.length!==1||names.filter(x=>x==='Yan Liu').length!==1||names.some(x=>!x))continue
  if(!row.authors.split(', ')[0].toLowerCase().endsWith(work.author[0].family.toLowerCase()))continue
  return {...row,doi:work.DOI,authors:names.join(', ')}
 }
 return row
}
const same=(a,b)=>Boolean((a.scholarId&&a.scholarId===b.scholarId)||(a.doi&&b.doi&&a.doi.toLowerCase()===b.doi.toLowerCase())||key(a.title)===key(b.title))
async function merge(list,rows,lookup){
 let changes=0
 for(const row of rows){
  const index=list.findIndex(p=>same(p,row))
  if(index!==-1&&(list[index].doi||!list[index].scholarId))continue
  let updated=row
  try{updated=enrich(row,await lookup(row))}catch(e){console.warn('Crossref unavailable:',e.message)}
  if(index!==-1&&!updated.doi)continue
  if(list.some((p,i)=>i!==index&&same(p,updated)))continue
  if(index===-1)list.push(updated)
  else list[index]=updated
  changes++
 }
 return changes
}
async function lookup(row){
 await new Promise(resolve=>setTimeout(resolve,1100))
 const r=await get('https://api.crossref.org/works?rows=5&select=DOI,title,author&query.title='+encodeURIComponent(row.title))
 return (await r.json()).message.items
}
function verifiedWork(work){
 const authors=work.author||[]
 const names=authors.map(a=>[a.given,a.family].filter(Boolean).join(' '))
 const title=clean(work.title?.[0])
 const journal=clean(work['container-title']?.[0])
 const year=String(work.published?.['date-parts']?.[0]?.[0]||'')
 if(work.type!=='journal-article'||!title||!journal||!/^\d{4}$/.test(year)||!/^10\.\d{4,9}\/\S+$/i.test(work.DOI))return
 if(names.some(n=>!n)||names.filter(n=>n==='Yan Liu').length!==1)return
 if(!authors.some((a,i)=>names[i]==='Yan Liu'&&a.ORCID?.split('/').pop()===orcid))return
 return {title,authors:names.join(', '),year,journal,doi:work.DOI,source:'Crossref · ORCID'}
}
async function fallback(){
 const endpoint='https://api.crossref.org/works?filter=orcid:'+orcid+'&rows=100&select=title,DOI,author,published,container-title,type&sort=published&order=desc'
 const data=await (await get(endpoint)).json()
 const records=data.message.items.map(verifiedWork).filter(Boolean)
 assert(records.length,'No verified Crossref records')
 return records
}
if(process.argv.includes('--test')){
 const row={title:'Example A',authors:'Y Liu, Y Liu',journal:'Example',year:'2026',scholarId:'demo'}
 const work={title:['Example A'],DOI:'10.1111/example',author:[{given:'Yunxia',family:'Liu'},{given:'Yan',family:'Liu'}]}
 const list=[]
 assert.equal(await merge(list,[row,row],async()=>[]),1)
 assert.equal(await merge(list,[row],async()=>[work]),1)
 assert.equal(list[0].authors,'Yunxia Liu, Yan Liu')
 assert.equal(await merge(list,[row],async()=>[work]),0)
 assert.equal(list.length,1)
 assert.throws(()=>parse('<html>captcha</html>'))
 console.log('Deduplication, enrichment and blocked response tests passed')
}else{
 const input=process.argv.find(x=>x.startsWith('--fixture='))
 let rows,changes,source='Google Scholar'
 try{
  if(process.argv.includes('--fallback-test'))throw Error('Testing ORCID fallback')
  rows=parse(input?readFileSync(input.slice(10),'utf8'):await (await get(url)).text())
 }catch(error){
  if(input||!process.argv.includes('--fallback'))throw error
  console.warn('Scholar unavailable:',error.message)
  source='Crossref by ORCID'
  rows=await fallback()
 }
 if(source==='Google Scholar'){
  changes=await merge(papers,rows,lookup)
  for(const row of rows){
   const p=papers.find(x=>same(x,row))
   if(p?.source==='Crossref · ORCID'){delete p.source;changes++}
  }
 }else{
  changes=0
  for(const row of rows){
   if(!papers.some(p=>same(p,row))){papers.push(row);changes++}
  }
 }
 const report=source+' rows: '+rows.length+' | added or enriched: '+changes+' | total: '+papers.length
 console.log(report)
 if(process.env.GITHUB_STEP_SUMMARY)appendFileSync(process.env.GITHUB_STEP_SUMMARY,report+'\n')
 if(changes&&!input&&!process.argv.includes('--dry-run')&&!process.argv.includes('--fallback-test')){
  papers.sort((a,b)=>b.year.localeCompare(a.year))
  writeFileSync(file,'const publications = '+JSON.stringify(papers,null,2)+';\n')
 }
}
