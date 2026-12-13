const canvas = document.getElementById('garden');
const ctx = canvas.getContext('2d');
const replay = document.getElementById('replay');
let W, H, dpr, startTime = 0, raf;
const palette = [
  ['#d95d61','#f4a09a','#8d263f'], ['#d68ab2','#f5c0d3','#873e68'],
  ['#e5c17a','#fff0bd','#a66d35'], ['#c9b6dc','#f0d9ec','#765a91'],
  ['#d77b48','#f3bd8c','#8e3e32'], ['#e7d7c0','#fff5df','#9c8a75'],
  ['#b9c76e','#e6e79c','#697a42']
];
let stars = [], stems = [], flowers = [];

function resize() {
  const r = canvas.getBoundingClientRect();
  dpr = Math.min(devicePixelRatio || 1, 2);
  W = r.width; H = r.height;
  canvas.width = W*dpr; canvas.height = H*dpr;
  ctx.setTransform(dpr,0,0,dpr,0,0);
  makeScene();
}
function rand(a,b){ return a + Math.random()*(b-a); }
function makeScene() {
  stars = Array.from({length:95},()=>({x:rand(0,W),y:rand(0,H*.82),r:rand(.35,1.25),p:rand(0,6.28)}));
  stems=[]; flowers=[];
  const count = 13;
  for(let i=0;i<count;i++){
    const spread = (i-(count-1)/2);
    const x = W/2 + spread*rand(13,19);
    const height = rand(H*.35,H*.72) - Math.abs(spread)*rand(1,4);
    const sway = rand(-22,22);
    const bend = rand(-18,18);
    stems.push({x, y:H*.87, topY:H*.87-height, sway, bend, delay:rand(.15,2.0), leaves:Math.floor(rand(2,5)), phase:rand(0,6.28)});
    flowers.push({x,y:H*.87-height, size:rand(13,24), color:palette[i%palette.length], delay:rand(2.0,4.5), rot:rand(-.4,.4), petals:Math.floor(rand(7,10)), seed:rand(0,100)});
  }
}
function ease(t){ return 1-Math.pow(1-t,3); }
function stemPoint(s,t,time){
  const sway=Math.sin(time*.0012+s.phase)*3;
  const x=s.x + (s.bend+sway)*t + s.sway*Math.sin(t*Math.PI*.8)*.25;
  const y=s.y+(s.topY-s.y)*t;
  return {x,y};
}
function drawLeaf(x,y,angle,scale,alpha){
  ctx.save(); ctx.translate(x,y); ctx.rotate(angle); ctx.globalAlpha=alpha;
  ctx.beginPath(); ctx.moveTo(0,0); ctx.bezierCurveTo(10*scale,-12*scale,23*scale,-10*scale,27*scale,0);
  ctx.bezierCurveTo(17*scale,10*scale,6*scale,8*scale,0,0);
  const g=ctx.createLinearGradient(0,-8*scale,24*scale,6*scale);
  g.addColorStop(0,'#b6c98c');g.addColorStop(1,'#35583e');ctx.fillStyle=g;ctx.fill();
  ctx.strokeStyle='#d2d9a1aa';ctx.lineWidth=.6;ctx.beginPath();ctx.moveTo(1,0);ctx.lineTo(24*scale,0);ctx.stroke();
  ctx.restore();
}
function drawFlower(f, progress, time){
  const p=ease(Math.max(0,Math.min(1,progress)));
  if(p<=0)return;
  const [base,light,dark]=f.color;
  const bloom=p;
  ctx.save(); ctx.translate(f.x,f.y); ctx.rotate(f.rot + Math.sin(time*.001+f.seed)*.035);
  const petalR=f.size*bloom;
  for(let i=0;i<f.petals;i++){
    const a=(Math.PI*2/f.petals)*i;
    ctx.save();ctx.rotate(a);
    ctx.translate(0,-petalR*.23);
    ctx.scale(.12+.88*bloom,.12+.88*bloom);
    const grad=ctx.createLinearGradient(0,-petalR*1.1,0,petalR*.25);
    grad.addColorStop(0,light);grad.addColorStop(.62,base);grad.addColorStop(1,dark);
    ctx.fillStyle=grad;ctx.globalAlpha=.95;
    ctx.beginPath();ctx.moveTo(0,0);
    ctx.bezierCurveTo(-petalR*.62,-petalR*.28,-petalR*.52,-petalR*1.18,0,-petalR*1.08);
    ctx.bezierCurveTo(petalR*.55,-petalR*1.12,petalR*.62,-petalR*.28,0,0);ctx.fill();
    ctx.strokeStyle='#fff4df55';ctx.lineWidth=.7;ctx.stroke();
    ctx.restore();
  }
  const center=petalR*.24;
  const cg=ctx.createRadialGradient(-center*.3,-center*.3,1,0,0,center);
  cg.addColorStop(0,'#fff0ad');cg.addColorStop(.5,'#bd8644');cg.addColorStop(1,'#493024');
  ctx.fillStyle=cg;ctx.beginPath();ctx.arc(0,0,center,0,Math.PI*2);ctx.fill();
  for(let j=0;j<18;j++){
    const a=j*2.399, rr=randDet(j,f.seed)*center*.75;
    ctx.fillStyle=j%2?'#f8d98c':'#67432c';ctx.beginPath();ctx.arc(Math.cos(a)*rr,Math.sin(a)*rr,1,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
}
function randDet(n,seed){const x=Math.sin(n*127.1+seed*311.7)*43758.5453;return x-Math.floor(x);}
function draw(time){
  ctx.clearRect(0,0,W,H);
  const elapsed=(time-startTime)/1000;
  // distant pinprick lights
  stars.forEach(s=>{
    const a=.15+.55*(.5+.5*Math.sin(time*.001+s.p));
    ctx.globalAlpha=a;ctx.fillStyle='#e8d9c2';ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,Math.PI*2);ctx.fill();
  });ctx.globalAlpha=1;

  // soft ground shadow
  const shadow=ctx.createRadialGradient(W/2,H*.88,2,W/2,H*.88,W*.28);
  shadow.addColorStop(0,'#000000aa');shadow.addColorStop(1,'#00000000');
  ctx.fillStyle=shadow;ctx.fillRect(0,H*.68,W,H*.32);

  stems.forEach((s,i)=>{
    const t=ease(Math.max(0,Math.min(1,(elapsed-s.delay)/2.3)));
    if(t<=0)return;
    const steps=35;
    ctx.beginPath();
    for(let j=0;j<=steps;j++){
      const q=j/steps*t, pt=stemPoint(s,q,time);
      if(j===0)ctx.moveTo(pt.x,pt.y);else ctx.lineTo(pt.x,pt.y);
    }
    ctx.strokeStyle='#547a4e';ctx.lineWidth=2.1;ctx.lineCap='round';ctx.stroke();
    ctx.strokeStyle='#a6bd7c66';ctx.lineWidth=.7;ctx.stroke();
    for(let l=0;l<s.leaves;l++){
      const q=.2+l*.15;
      if(t>q){const pt=stemPoint(s,q,time);const side=(l+i)%2?1:-1;drawLeaf(pt.x,pt.y,side*(.45+q*.5),.45+q*.18,Math.min(1,(t-q)*5));}
    }
  });
  flowers.forEach((f,i)=>{
    const s=stems[i];
    const pt=stemPoint(s,1,time);
    f.x=pt.x;f.y=pt.y;
    drawFlower(f,(elapsed-f.delay)/1.35,time);
  });
  // tiny drifting pollen
  for(let i=0;i<24;i++){
    const x=(i*83+time*.008*(i%3+1))%W;
    const y=(H*.25 + (i*47)% (H*.55) + Math.sin(time*.001+i)*8);
    ctx.globalAlpha=.25+.25*Math.sin(time*.002+i);
    ctx.fillStyle='#e8c88c';ctx.fillRect(x,y,1,1);
  }
  ctx.globalAlpha=1;
  raf=requestAnimationFrame(draw);
}
function restart(){
  cancelAnimationFrame(raf);startTime=performance.now();makeScene();raf=requestAnimationFrame(draw);
}
replay.addEventListener('click',restart);
window.addEventListener('resize',resize);
resize();restart();
