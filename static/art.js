function paint(){
const c=document.querySelector('canvas'),g=c.getContext('2d'),w=c.width=2*c.clientWidth,h=c.height=2*c.clientHeight
g.scale(h/360,h/360)
const W=w*360/h
let seed=321
const rand=()=> (seed=seed*16807%2147483647)/2147483647
function orb(x,y,r,colors,dx=0,dy=0){
 let f=g.createRadialGradient(x+dx*r,y+dy*r,0,x,y,r)
 colors.forEach((color,i)=>f.addColorStop(i/(colors.length-1),color))
 g.fillStyle=f;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()
}
orb(W*.72,180,600,['#1567a5','#0b3568','#061b4100'])
for(let i=0;i<350;i++){
 let x=rand()*W,y=rand()*360
 orb(x,y,rand()**5*24+1,['#8beaff55','#69bbff00'])
}
function lattice(offset,scale,blur){
 g.save();g.translate(W*(W<800?.97:.72),offset);g.rotate(-.31);g.scale(scale,scale)
 g.filter='blur('+blur+'px)'
 let points=[]
 for(let i=-7;i<=7;i++)for(let j=-4;j<=4;j++){
 let x=i*78.9,y=j*91.1+(i%2)*45.55
 for(let k=0;k<6;k++){
 let a=k*Math.PI/3,X=x+52.6*Math.cos(a),Y=y+52.6*Math.sin(a)
 if(!points.some(p=>Math.hypot(p.x-X,p.y-Y)<2))points.push({x:X,y:Y})
 }}
 for(let p of points){p.u=p.x*1.35+p.y*.42;p.v=p.y*.94+60*Math.sin(p.x/137+p.y/180);p.r=13+5*Math.sin(p.y/110)+rand()*5;p.type=rand()}
 for(let p of points)for(let q of points)if(q.x>p.x+.1&&Math.hypot(p.x-q.x,p.y-q.y)<55){
 let f=g.createLinearGradient(p.u,p.v,q.u,q.v)
 ;['#225792','#c9faff','#4ca8db'].forEach((v,i)=>f.addColorStop(i/2,v))
 g.strokeStyle=f;g.lineWidth=6;g.beginPath();g.moveTo(p.u,p.v);g.lineTo(q.u,q.v);g.stroke()
 g.lineWidth=1.3;g.strokeStyle='#ddffff';g.stroke()
 }
 for(let p of points){
 orb(p.u,p.v,p.r*1.7,['#50eaff88','#3ccaff00'])
 orb(p.u,p.v,p.r,p.type<.14?['white','#ffdaaa','#ff9056','#aa4221','#643532','#ffa965']:p.type<.46?['white','#eaffff','#98d9f7','#4476ae','#153060','#7de4ff']:['white','#4eeaff','#008cde','#054ca3','#071c52','#49dfff'],-.35,-.48)
 }
 g.restore()
}
g.globalAlpha=.4;lattice(80,.84,6);g.globalAlpha=1;lattice(190,1.58,0)
let f=g.createLinearGradient(0,0,W,0)
f.addColorStop(0,'#051734');f.addColorStop(.28,'#061a3af5');f.addColorStop(.68,W<800?'#09183aaa':'#07183a11');f.addColorStop(1,'#061b4100')
g.fillStyle=f;g.fillRect(0,0,W,360)
}
paint();window.addEventListener('resize',paint)
