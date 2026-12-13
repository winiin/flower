const canvas = document.getElementById('garden');
const ctx = canvas.getContext('2d');
const openGift = document.getElementById('openGift');
const replay = document.getElementById('replay');
let W, H, dpr, startTime = 0, raf, opened = false;

const palette = [
  ['#e66b75','#ffc0b7','#8e3049'], ['#d989b2','#ffd0e2','#873e68'],
  ['#e8c16f','#fff0b8','#a66d35'], ['#b9a2d4','#edddf6','#765a91'],
  ['#e38b55','#ffd0a0','#8e3e32'], ['#f0dfc8','#fff8e9','#9c8a75'],
  ['#c4d078','#eff0a7','#697a42'], ['#d87591','#f7b7c9','#873d59']
];
let stars = [], flowers = [], grass = [], pollen = [];

function rand(a,b){ return a + Math.random()*(b-a); }
function resize() {
  const r = canvas.getBoundingClientRect();
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = r.width; H = r.height;
  canvas.width = Math.max(1, Math.floor(W*dpr));
  canvas.height = Math.max(1, Math.floor(H*dpr));
  ctx.setTransform(dpr,0,0,dpr,0,0);
  makeScene();
}
function makeScene() {
  stars = Array.from({length:110},()=>({x:rand(0,W),y:rand(0,H*.75),r:rand(.35,1.15),p:rand(0,6.28)}));
  flowers = []; grass = []; pollen = [];
  // A wide, irregular field: many small blooms in front and taller flowers behind.
  const count = Math.max(54, Math.floor(W / 12));
  for(let i=0;i<count;i++){
    const x = (i/(count-1))*W + rand(-9,9);
    const depth = rand(0,1);
    const baseY = H*(.91 - depth*.30) + rand(-16,16);
    const height = H*(.17 + depth*.28) * rand(.72,1.15);
    flowers.push({
      x, baseY, topY:baseY-height, size:rand(5.5, depth ? 13 : 10),
      color:palette[Math.floor(rand(0,palette.length))],
      petals:Math.floor(rand(6,10)), delay:rand(.25,4.2),
      rot:rand(-.45,.45), phase:rand(0,6.28), sway:rand(3,13),
      leaves:Math.floor(rand(1,4)), seed:rand(0,100), depth
    });
  }
  // Additional scattered foreground flowers make the field feel deep, not like a row.
  for(let i=0;i<Math.floor(W/22);i++){
    const x=rand(0,W), baseY=rand(H*.91,H*1.04), height=rand(H*.13,H*.28);
    flowers.push({x,baseY,topY:baseY-height,size:rand(7,15),color:palette[Math.floor(rand(0,palette.length))],
      petals:Math.floor(rand(6,10)),delay:rand(.8,4.8),rot:rand(-.5,.5),phase:rand(0,6.28),
      sway:rand(4,15),leaves:Math.floor(rand(1,3)),seed:rand(0,100),depth:rand(0,.4)});
  }
  grass = Array.from({length:Math.floor(W/5)},()=>({x:rand(0,W),y:rand(H*.78,H*1.02),h:rand(12,65),a:rand(-.5,.5),p:rand(0,6.28)}));
  pollen = Array.from({length:55},()=>({x:rand(0,W),y:rand(0,H),r:rand(.6,1.6),p:rand(0,6.28),speed:rand(.15,.55)}));
}
function ease(t){ t=Math.max(0,Math.min(1,t)); return 1-Math.pow(1-t,3); }
function point(f,t,time){
  const sway=Math.sin(time*.0011+f.phase)*f.sway;
  return {x:f.x+sway*t, y:f.baseY+(f.topY-f.baseY)*t};
}
function drawFlower(f,progress,time){
  const bloom=ease(progress); if(bloom<=0)return;
  const [base,light,dark]=f.color;
  const pt=point(f,1,time);
  ctx.save(); ctx.translate(pt.x,pt.y); ctx.rotate(f.rot+Math.sin(time*.001+f.phase)*.035);
  const r=f.size*bloom;
  for(let i=0;i<f.petals;i++){
    ctx.save(); ctx.rotate(Math.PI*2*i/f.petals); ctx.translate(0,-r*.2);
    const g=ctx.createLinearGradient(0,-r*1.1,0,r*.2);
    g.addColorStop(0,light);g.addColorStop(.62,base);g.addColorStop(1,dark);
    ctx.fillStyle=g;ctx.globalAlpha=.96;ctx.beginPath();ctx.moveTo(0,0);
    ctx.bezierCurveTo(-r*.62,-r*.25,-r*.53,-r*1.12,0,-r*1.04);
    ctx.bezierCurveTo(r*.53,-r*1.12,r*.62,-r*.25,0,0);ctx.fill();
    ctx.strokeStyle='#fff4df55';ctx.lineWidth=.5;ctx.stroke();ctx.restore();
  }
  const center=r*.22, cg=ctx.createRadialGradient(-center*.3,-center*.3,1,0,0,center);
  cg.addColorStop(0,'#fff3b9');cg.addColorStop(.55,'#c28b4c');cg.addColorStop(1,'#513322');
  ctx.fillStyle=cg;ctx.beginPath();ctx.arc(0,0,center,0,Math.PI*2);ctx.fill();
  ctx.restore();
}
function draw(time){
  ctx.clearRect(0,0,W,H);
  const elapsed=(time-startTime)/1000;
  stars.forEach(s=>{ctx.globalAlpha=.12+.4*(.5+.5*Math.sin(time*.001+s.p));ctx.fillStyle='#f3e5d0';ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,Math.PI*2);ctx.fill();});
  ctx.globalAlpha=1;
  // Grass silhouettes
  grass.forEach(g=>{
    const sway=Math.sin(time*.001+g.p)*5;
    ctx.strokeStyle='#78915c66';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(g.x,g.y);
    ctx.quadraticCurveTo(g.x+sway+g.a*15,g.y-g.h*.55,g.x+sway+g.a*28,g.y-g.h);ctx.stroke();
  });
  // Flowers are drawn from back to front for a layered meadow.
  const ordered=[...flowers].sort((a,b)=>a.depth-b.depth);
  ordered.forEach(f=>{
    const stemProgress=ease((elapsed-f.delay)/1.8);
    if(stemProgress>0){
      const top=point(f,stemProgress,time);
      ctx.beginPath();ctx.moveTo(f.x,f.baseY);ctx.quadraticCurveTo(f.x+f.sway*.35,f.baseY-f.baseY*.13,top.x,top.y);
      ctx.strokeStyle=f.depth>.55?'#718b54':'#58794a';ctx.lineWidth=f.depth>.55?1.2:1.7;ctx.stroke();
      for(let l=0;l<f.leaves;l++){
        const t=.32+l*.17, leaf=point(f,t,time);
        ctx.save();ctx.translate(leaf.x,leaf.y);ctx.rotate((l%2?1:-1)*.55+Math.sin(time*.001+f.phase)*.05);
        ctx.globalAlpha=Math.min(1,stemProgress*1.5);ctx.fillStyle='#78965c';
        ctx.beginPath();ctx.ellipse(7,0,9,3.1,.15,0,Math.PI*2);ctx.fill();ctx.restore();
      }
    }
    drawFlower(f,(elapsed-f.delay-1.05)/1.35,time);
  });
  pollen.forEach(p=>{
    const x=(p.x+time*.012*p.speed)%W, y=p.y+Math.sin(time*.0008+p.p)*9;
    ctx.globalAlpha=.15+.28*(.5+.5*Math.sin(time*.002+p.p));ctx.fillStyle='#f2d69a';
    ctx.beginPath();ctx.arc(x,y,p.r,0,Math.PI*2);ctx.fill();
  });
  ctx.globalAlpha=1;
  raf=requestAnimationFrame(draw);
}
function startBloom(){
  cancelAnimationFrame(raf); startTime=performance.now(); makeScene(); raf=requestAnimationFrame(draw);
}
openGift.addEventListener('click',()=>{
  if(opened)return; opened=true;
  document.body.classList.add('revealed');
  requestAnimationFrame(()=>{resize();startBloom();});
});
replay.addEventListener('click',()=>{resize();startBloom();});
window.addEventListener('resize',()=>{if(opened){resize();startBloom();}});
