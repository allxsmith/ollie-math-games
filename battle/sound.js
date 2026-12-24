/* Battle mode, part 5: original music and sound effects, all played by small synthesizers. */
(function(){
'use strict';
const BT=window.BT,hz=m=>440*Math.pow(2,(m-69)/12);
let ac=null,mu=null,fx=null,nb=null,sc='off',timer=0,nt=0,st=0,last={},gemN=0,gemT=0,heat=()=>0;
const TUNE=[ // one row per bar: chord, then eight steps of melody (0 = rest)
 ['Dm',74,0,77,76,74,0,69,0],['Dm',74,76,77,79,81,0,77,0],['Gm',82,0,81,79,77,0,79,0],['A',76,0,73,0,69,73,76,0],
 ['Dm',74,0,77,76,74,0,69,0],['Bb',70,74,77,82,81,0,77,0],['Gm',79,0,77,76,74,70,67,0],['A',73,0,76,0,69,0,0,0],
 ['F',77,77,0,81,84,0,81,0],['C',79,79,0,76,72,0,76,0],['Gm',74,74,0,79,82,0,79,0],['Dm',77,0,76,0,74,0,69,0],
 ['Bb',82,0,81,82,77,0,74,0],['Gm',79,0,77,79,74,0,70,0],['A',73,76,79,76,73,76,69,73],['Dm',74,0,69,0,74,0,0,0]];
const CH={Dm:[38,62,65,69],Gm:[43,62,67,70],A:[45,61,64,69],Bb:[46,62,65,70],F:[41,60,65,69],C:[36,60,64,67]};
function env(g,t,a,v,d){g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,v),t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d)}
function tone(ty,f0,f1,t,d,v,out,a){const o=ac.createOscillator(),g=ac.createGain();o.type=ty;o.frequency.setValueAtTime(Math.max(20,f0),t);if(f1)o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+d);env(g,t,a||.006,v,d);o.connect(g);g.connect(out);o.start(t);o.stop(t+d+(a||.006)+.03);return o}
function hiss(t,d,v,ty,f0,f1,out,q){const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nb;s.loop=true;b.type=ty;b.frequency.setValueAtTime(f0,t);if(f1)b.frequency.exponentialRampToValueAtTime(f1,t+d);b.Q.value=q||.8;env(g,t,.005,v,d);s.connect(b);b.connect(g);g.connect(out);s.start(t,Math.random());s.stop(t+d+.05)}
function step(i,t,e){
  const bar=TUNE[(i>>3)%16],s=i&7,c=CH[bar[0]],n=bar[s+1],boss=sc==='boss',menu=sc==='menu',h=heat(),up=boss?2:0;
  if(menu){if(n&&s%2===0)tone('triangle',hz(n),0,t,e*1.6,.09,mu);if(s===0)tone('sine',hz(c[0]+12),0,t,e*6,.13,mu,.03);if(s===4)for(let k=1;k<4;k++)tone('triangle',hz(c[k]),0,t,e*2,.03,mu);return}
  if(n){tone('square',hz(n+up),0,t,e*.85,.052,mu);tone('triangle',hz(n+up-12),0,t,e*.85,.06,mu);if(h>1.6)tone('sawtooth',hz(n+up+12)*1.004,0,t,e*.5,.012,mu)}
  if(s===0||s===4)tone('triangle',hz(c[0]+up+(s?7:0)),0,t,e*1.5,.26,mu);
  if(boss||h>2.4)tone('sawtooth',hz(c[0]+up),0,t,e*.6,.045,mu);
  if(s===2||s===6)for(let k=1;k<4;k++)tone('square',hz(c[k]+up),0,t,e*.4,.016,mu);
  if(h>.9)tone('triangle',hz(c[1+(s%3)]+up+12),0,t+e/2,e*.35,.022,mu);
  if(s===0||s===4||(boss&&s===3)||(h>2&&s===7))tone('sine',150,45,t,.13,.42,mu);
  if(s===2||s===6)hiss(t,.11,.13,'bandpass',1900,0,mu);
  hiss(t,.03,s%2?.05:.03,'highpass',7500,0,mu);if(h>.5)hiss(t+e/2,.025,.026,'highpass',8500,0,mu);
}
function tick(){if(!ac||sc==='off')return;const bpm=sc==='menu'?96:sc==='boss'?162:138+Math.min(14,heat()*4),e=30/bpm;if(nt<ac.currentTime-.3)nt=ac.currentTime+.05;while(nt<ac.currentTime+.16){step(st,nt,e);nt+=e;st=(st+1)%128}}
const GAP={hit:.055,poof:.05,gem:.045,pop:.07,boom:.08,tock:.06,crack:.1,chomp:.1,splash:.1,swish:.08};
const S={
  pop:t=>{tone('sine',620,190,t,.09,.2,fx);hiss(t,.05,.09,'lowpass',1400,0,fx)},
  swish:t=>hiss(t,.16,.13,'bandpass',2400,5200,fx,1.6),
  whip:t=>{hiss(t,.13,.14,'bandpass',900,4200,fx,2);hiss(t+.13,.05,.22,'highpass',2600,0,fx);tone('sine',300,900,t,.14,.06,fx)},
  slap:t=>{hiss(t,.05,.26,'highpass',1700,0,fx);tone('triangle',420,160,t,.08,.22,fx)},
  tock:t=>tone('triangle',900,500,t,.05,.12,fx),
  lob:t=>tone('sine',240,620,t,.2,.12,fx),
  boom:t=>{hiss(t,.32,.34,'lowpass',900,160,fx);tone('sine',130,42,t,.26,.32,fx)},
  thud:t=>{tone('sine',105,30,t,.5,.62,fx);hiss(t,.36,.34,'lowpass',420,110,fx)},
  splash:t=>{hiss(t,.3,.16,'bandpass',1500,500,fx,1.2);tone('sine',700,300,t,.1,.08,fx);tone('sine',500,900,t+.09,.09,.06,fx)},
  rainbow:t=>[76,81,85,88].forEach((m,i)=>tone('triangle',hz(m),0,t+i*.035,.16,.07,fx)),
  crow:t=>{[[520,700,.1],[700,740,.1],[740,1020,.16],[1020,640,.34]].reduce((a,q)=>{tone('sawtooth',q[0],q[1],a,q[2],.075,fx,.012);tone('square',q[0]*1.5,q[1]*1.5,a,q[2],.02,fx,.012);return a+q[2]*.86},t)},
  rock:t=>{for(let k=0;k<3;k++)[50,57,62].forEach(m=>tone('sawtooth',hz(m+k*3),0,t+k*.26,.22,.05,fx))},
  cheep:t=>{for(let i=0;i<3;i++)tone('sine',2100+i*200,2900,t+i*.07,.05,.07,fx)},
  chomp:t=>{hiss(t,.06,.26,'lowpass',1300,0,fx);tone('square',190,80,t,.07,.13,fx);hiss(t+.08,.05,.15,'lowpass',900,0,fx)},
  hit:t=>{hiss(t,.035,.08,'bandpass',1400+Math.random()*900,0,fx,1.4)},
  poof:t=>{hiss(t,.15,.12,'bandpass',800+Math.random()*500,300,fx);tone('sine',340+Math.random()*180,820,t,.08,.05,fx)},
  gem:t=>{const n=ac.currentTime;gemN=n-gemT<.7?Math.min(14,gemN+1):0;gemT=n;tone('triangle',hz(81+[0,2,4,7,9,12,14,16,19,21,24,26,28,31,33][gemN]),0,t,.09,.075,fx)},
  hurt:t=>{tone('sawtooth',330,120,t,.2,.13,fx);hiss(t,.1,.14,'lowpass',1000,0,fx)},
  ko:t=>[67,64,60,55].forEach((m,i)=>tone('triangle',hz(m),hz(m-1),t+i*.17,.22,.15,fx)),
  level:t=>[72,76,79,84,88].forEach((m,i)=>{tone('square',hz(m),0,t+i*.055,.16,.065,fx);tone('triangle',hz(m-12),0,t+i*.055,.16,.07,fx)}),
  pick:t=>[79,86].forEach((m,i)=>tone('triangle',hz(m),0,t+i*.07,.15,.14,fx)),
  egg:t=>{for(let i=0;i<7;i++)hiss(t+.12+i*.1,.03,.16,'bandpass',900+i*160,0,fx,3);[72,79,84,88,91,96].forEach((m,i)=>tone('square',hz(m),0,t+.95+i*.06,.26,.06,fx))},
  power:t=>[60,67,72,79].forEach((m,i)=>tone('sawtooth',hz(m),0,t+i*.06,.2,.045,fx)),
  yum:t=>{tone('sine',420,640,t,.12,.14,fx);tone('sine',560,860,t+.13,.16,.14,fx)},
  magic:t=>{for(let i=0;i<8;i++)tone('sine',900+Math.random()*1600,0,t+i*.035,.13,.05,fx)},
  cackle:t=>{for(let i=0;i<8;i++)tone('sawtooth',(i<5?720:640)-i*22,(i<5?520:430)-i*18,t+i*.105,.075,.085,fx)},
  roar:t=>{const o=tone('sawtooth',170,58,t,.7,.17,fx,.05);hiss(t,.6,.16,'lowpass',620,160,fx);return o},
  horn:t=>[58,62,65].forEach(m=>tone('sawtooth',hz(m),0,t,.75,.06,fx,.03)),
  crack:t=>{hiss(t,.07,.24,'bandpass',1500,500,fx,1.4);tone('triangle',260,120,t,.07,.13,fx)},
  tick:t=>tone('square',1300,0,t,.04,.07,fx),
  dash:t=>hiss(t,.2,.17,'bandpass',500,2600,fx,1.2),
  win:t=>[62,66,69,74,78,81,86].forEach((m,i)=>{tone('square',hz(m),0,t+i*.08,.3,.055,fx);tone('triangle',hz(m-12),0,t+i*.08,.3,.08,fx)})
};
BT.sound={
  init(ctx,music,effects){if(!ctx||ac===ctx)return;ac=ctx;const c=ctx.createDynamicsCompressor();c.connect(effects);mu=ctx.createGain();mu.gain.value=.8;mu.connect(music);fx=ctx.createGain();fx.gain.value=.85;fx.connect(c);nb=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;if(!timer)timer=setInterval(tick,40)},
  scene(s){if(s===sc)return;sc=s;st=0;if(ac)nt=ac.currentTime+.08},
  heat(f){heat=f},
  play(n){if(!ac||!S[n]||ac.state!=='running')return;const t=ac.currentTime;if(t-(last[n]||-9)<(GAP[n]||.12))return;last[n]=t;try{S[n](t+.005)}catch(e){}},
  names:Object.keys(S)
};
})();
