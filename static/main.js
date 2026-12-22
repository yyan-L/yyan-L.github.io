const headings={about:"About Me",education:"Education",publications:"Publications",awards:"Awards",blogs:"Blogs",tools:"Tools"}
const paths={orcid:"M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M8 10v6M8 7v.3M11 8v8h2a4 4 0 0 0 0-8Z",linkedin:"M3 3h18v18H3zM8 11v6M8 7v.5M12 11v6M12 14q5-7 5 0v3",about:"M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21v-2a8 6 0 0 1 16 0v2",education:"M1 9l11-6 11 6-11 6zM5 12v5q7 6 14 0v-5M22 10v7",publications:"M3 4h7l2 2 2-2h7v16h-7l-2 2-2-2H3zM12 6v15",awards:"M19 9a7 7 0 1 1-14 0 7 7 0 1 1 14 0M7 14l-1 8 6-3 6 3-1-8",blogs:"M4 20l1-5L17 3l4 4L9 19zM14 6l4 4",tools:"M8 6l-6 6 6 6M16 6l6 6-6 6M14 3l-4 18",email:"M2 5h20v14H2zM2 6l10 8L22 6",cv:"M5 2h9l5 5v15H5zM9 12h6M9 16h6"}
const $=id=>document.getElementById(id)
function add(parent,tag,str=''){const el=document.createElement(tag);el.textContent=str;parent.append(el);return el}
function icon(el,key){el.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[key]+'"/></svg>')}
const d=profile
$('brand').textContent=d.en||d.cn
document.title=(d.en||d.cn)+' · '+d.subject
for(let key of ['subject','subtitle'])$(key).textContent=d[key]
if(d.image)$('photo').src=d.image
$('nameplate').textContent=d.en||d.cn
if(d.en&&d.cn)add($('nameplate'),'span',d.cn)

$('copyright').textContent='© '+new Date().getFullYear()+' '+(d.en||d.cn)
function link(parent,title,url,key){
 const a=add(parent,'a',title);a.href=url
 if(key)icon(a,key)
 if(url.startsWith('https://')){a.target='_blank';a.rel='noopener'}
}
link($('menu'),'Home','#homeTop')
const links=document.querySelector('.links')
if(d.email)link(links,d.email,'mailto:'+d.email,'email')
paths.group='M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-8 10 0 20 8-10 0-20';for(let [k,title,ico] of [['scholar','Google Scholar','education'],['rg',d.rg==='https://www.researchgate.net/'?'ResearchGate 官网':'ResearchGate','blogs'],['orcid','ORCID','orcid'],['linkedin','LinkedIn','linkedin'],['github','GitHub','tools'],['group','AI4C Group','group'],['cv','CV','cv']])if(/^https?:\/\//.test(d[k]) || (k==='cv' && /^cv\/[\w.-]+\.pdf$/i.test(d[k])))link(links,title,d[k],ico)
for(const [key,title] of Object.entries(headings)){
 if(key!=='publications'&&!d[key])continue
 let block=$('about')
 if(key!=='about'){
 block=add($('sections'),'section');block.id=key
 link($('menu'),title.replace('Selected ',''),'#'+key)
 }
 icon(add(block,'h2',title),key)
 if(key==='about'){add(block,'p',d[key]);continue}
 if(key==='publications'){
 const bar=add(block,'div')
 bar.className='years'
 const list=add(block,'div')
 const years=[...new Set(publications.map(p=>p.year))]
 function display(year){
   list.replaceChildren()
   for(const button of bar.children)button.setAttribute('aria-pressed',button.dataset.year===year)
   for(const paper of publications){
     if(year!=='All'&&paper.year!==year)continue
     const article=add(list,'article')
     link(article,paper.title,paper.doi?'https://doi.org/'+paper.doi:'https://scholar.google.com/citations?view_op=view_citation&user=S2sDersAAAAJ&citation_for_view=S2sDersAAAAJ:'+encodeURIComponent(paper.scholarId))
     const authors=add(article,'div')
     paper.authors.split(', ').forEach((name,i)=>{
       if(i)authors.append(', ')
       if(name==='Yan Liu' && paper.authors.split(', ').filter(n=>n==='Yan Liu').length===1)add(authors,'strong',name).className='author'
       else authors.append(name)
     })
     const info=add(article,'small'),journal=paper.journal.split(/,? (?=[a-z]?\d)/)[0];add(info,'span',journal).className='journal';info.append(paper.journal.slice(journal.length)+' · '+paper.year+(paper.source?' · '+paper.source:''))
   }
 }
 for(const year of ['All',...years]){
   const button=add(bar,'button',year==='All'?'All ('+publications.length+')':year)
   button.dataset.year=year
   button.onclick=()=>display(year)
 }
 display('All')
}
 for(const line of (d[key]||'').split('\n').filter(Boolean)){
 let row=add(block,'article'),m=line.match(/https?:\/\/\S+$/)
 if(m)link(row,line.slice(0,m.index).trim()||m[0],m[0])
 else if(line.includes('·')){let [first,...rest]=line.split('·');add(row,'b',first);row.append(' · '+rest.join('·'))}
 else row.textContent=line
  if(key==='education')row.dataset.school=/Auckland/.test(line)?'auckland':/Singapore/.test(line)?'nus':'';const b=row.querySelector('b');if(key==='education'&&b&&d.group&&b.textContent.includes('AI4C Group')){const [x,y]=b.textContent.split('AI4C Group');b.textContent=x;link(b,'AI4C Group',d.group);b.append(y)}
 }
}
const nav=[...$('menu').children]
function track(){
 let active=nav.filter(a=>$(a.hash.slice(1)).getBoundingClientRect().top<150).pop()||nav[0]
 if(innerHeight+scrollY>=document.documentElement.scrollHeight-2)active=nav.at(-1)
 nav.forEach(a=>a.classList.toggle('active',a===active))
}
addEventListener('scroll',track);track()
