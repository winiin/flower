const canvas = document.getElementById('garden');
const ctx = canvas.getContext('2d');
const replay = document.getElementById('replay');
let W, H, dpr, start = performance.now(), flowers = [], stems = [], leaves = [];
const TAU = Math.PI * 2;
const rand = (a,b) => a + Math.random() * (b-a);
const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
const ease = t => { t=clamp(t,0,1); return 1-Math.pow(1-t,3); };

function resize(){
  dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
  canvas.width = Math.round(W*dpr); canvas.height = Math.round(H*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  buildBouquet();
}
function buildBouquet(){
  const cx = W*.54, baseY = H*.91;
  const scale = Math.min(W/900,H/700,1.15);
  const count = W < 600 ? 15 : 22;
  stems=[]; leaves=[]; flowers=[];
  for(let i=0;i<count;i++){
    const spread = (i/(count-1)-.5);
    const height = rand(.30,.59)*H;
    const x = cx + spread*W*.45 + rand(-18,18)*scale;
    const topX = x + spread*rand(35,105)*scale + rand(-18,18)*scale;
    const topY = baseY-height;
    const bend = rand(-35,35)*scale;
    const stem = {x, y:baseY, cx:x+bend, cy:baseY-height*.55, tx:topX, ty:topY, delay:rand(0,.9), width:rand(1.6,3.2)*scale};
    stems.push(stem);
    const leafCount = Math.floor(height/(rand(42,58)*scale));
    for(let j=1;j<=leafCount;j++){
      const t=j/(leafCount+1);
      const side=(j%2?1:-1);
      leaves.push({stem,t,side,size:rand(13,25)*scale,delay:stem.delay+.35+t*.45,rot:rand(-.35,.35)});
    }
    const type = Math.random()>.25 ? 'pink' : 'white';
    flowers.push({x:topX,y:topY,delay:stem.delay+1.2+rand(0,.45),size:rand(17,27)*scale,petals:Math.floor(rand(7,10)),type,rotation:rand(0,TAU),sway:rand(.025,.06)});
  }
  // A few taller central stems make the bouquet feel layered.
  for(let i=0;i<5;i++){
    const x=cx+rand(-W*.12,W*.12), y=baseY-rand(.53,.68)*H;
    const s={x:cx+rand(-W*.08,W*.08),y:baseY,cx:x+rand(-20,20),cy:baseY*.48,tx:x,ty:y,delay:rand(.3,.9),width:rand(2,3)*scale};
    stems.push(s); flowers.push({x,y,delay:s.delay+1.35,size:rand(19,27)*scale,petals:8,type:Math.random()>.2?'pink':'white',rotation:rand(0,TAU),sway:rand(.025,.05)});
  }
}
function pointOn(s,t){
  const u=1-t;
  return {x:u*u*s.x+2*u*t*s.cx+t*t*s.tx,y:u*u*s.y+2*u*t*s.cy+t*t*s.ty};
}
function drawStem(s,progress,time){
  const p=ease((time-s.delay)/2.5); if(p<=0)return;
  const end=clamp(progress*p,0,1);
  ctx.beginPath(); const startP=pointOn(s,0); ctx.moveTo(startP.x,startP.y);
  for(let i=1;i<=35;i++){const t=end*i/35;const q=pointOn(s,t);ctx.lineTo(q.x,q.y);}
  ctx.strokeStyle='#47763f';ctx.lineWidth=s.width;ctx.lineCap='round';ctx.stroke();
  // fine highlight along the stem
  ctx.strokeStyle='rgba(160,190,105,.25)';ctx.lineWidth=Math.max(.5,s.width*.25);ctx.stroke();
}
function drawLeaf(item,time){
  const p=ease((time-item.delay)/.65);if(p<=0)return;
  const s=item.stem, at=pointOn(s,item.t); const size=item.size*p;
  const sway=Math.sin(time*.8+item.t*8)*.035;
  ctx.save();ctx.translate(at.x,at.y);ctx.rotate(item.side*(.65+item.rot+sway));
  ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(size*.8,-size*.72,size*1.55,0);ctx.quadraticCurveTo(size*.7,size*.52,0,0);
  const g=ctx.createLinearGradient(0,-size*.4,size*1.4,size*.2);g.addColorStop(0,'#8eaa52');g.addColorStop(.55,'#426f36');g.addColorStop(1,'#23452a');
  ctx.fillStyle=g;ctx.fill();ctx.strokeStyle='rgba(184,205,123,.45)';ctx.lineWidth=.65;ctx.beginPath();ctx.moveTo(1,0);ctx.quadraticCurveTo(size*.65,-size*.05,size*1.38,0);ctx.stroke();ctx.restore();
}
function drawFlower(f,time){
  const grow=ease((time-f.delay)/1.05);if(grow<=0)return;
  const sway=Math.sin(time*.8+f.x*.01)*f.sway;
  ctx.save();ctx.translate(f.x+Math.sin(time*.65+f.y)*2,f.y);ctx.rotate(f.rotation+sway);ctx.scale(grow,grow);
  const isPink=f.type==='pink';
  const colors=isPink?['#ffe0e8','#f5a0b8','#d9678b']:['#fff8e9','#f2d5d7','#d8b6c4'];
  for(let i=0;i<f.petals;i++){
    ctx.save();ctx.rotate(i*TAU/f.petals);
    ctx.beginPath();ctx.ellipse(0,-f.size*.53,f.size*.27,f.size*.58,0,0,TAU);
    const grad=ctx.createLinearGradient(0,-f.size,0,0);grad.addColorStop(0,colors[0]);grad.addColorStop(.55,colors[1]);grad.addColorStop(1,colors[2]);
    ctx.fillStyle=grad;ctx.fill();ctx.strokeStyle='rgba(255,225,231,.34)';ctx.lineWidth=.55;ctx.stroke();ctx.restore();
  }
  const center=ctx.createRadialGradient(-2,-3,1,0,0,f.size*.22);center.addColorStop(0,'#f8e8a4');center.addColorStop(.6,'#c78b46');center.addColorStop(1,'#75502c');
  ctx.beginPath();ctx.arc(0,0,f.size*.2,0,TAU);ctx.fillStyle=center;ctx.fill();
  for(let i=0;i<12;i++){const a=i*TAU/12;ctx.beginPath();ctx.arc(Math.cos(a)*f.size*.13,Math.sin(a)*f.size*.13,1,0,TAU);ctx.fillStyle='#fff0b4';ctx.fill();}
  ctx.restore();
}
function render(now){
  const t=(now-start)/1000;ctx.clearRect(0,0,W,H);
  // A soft pool of light behind the bouquet.
  const glow=ctx.createRadialGradient(W*.54,H*.48,5,W*.54,H*.48,Math.min(W,H)*.48);
  glow.addColorStop(0,'rgba(85,112,65,.13)');glow.addColorStop(1,'rgba(8,12,9,0)');ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);
  stems.forEach(s=>drawStem(s,1,t));
  leaves.forEach(l=>drawLeaf(l,t));
  flowers.forEach(f=>drawFlower(f,t));
  requestAnimationFrame(render);
}
replay.addEventListener('click',()=>{start=performance.now();buildBouquet();});
addEventListener('resize',resize);
resize();requestAnimationFrame(render);
