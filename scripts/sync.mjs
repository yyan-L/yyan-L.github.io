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
 const r=await fetch(url,{signal:AbortSignal.timeout(25000),headers:{'User-Agent':'YanLiuAcademicHomepage/1.0 (+https://yyan-l.github.io/)'}})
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
 const html=input?readFileSync(input.slice(10),'utf8'):await (await get(url)).text()
 const rows=parse(html)
 const changes=await merge(papers,rows,lookup)
 const report='Scholar rows: '+rows.length+' | added or enriched: '+changes+' | total: '+papers.length
 console.log(report)
 if(process.env.GITHUB_STEP_SUMMARY)appendFileSync(process.env.GITHUB_STEP_SUMMARY,report+'\n')
 if(changes&&!input&&!process.argv.includes('--dry-run')){
  papers.sort((a,b)=>b.year.localeCompare(a.year))
  writeFileSync(file,'const publications = '+JSON.stringify(papers,null,2)+';\n')
 }
}
