// 드라이브 배경음악 3곡 (nohgali-game/music.html 의 음악 엔진을 옮겨 옴) — window.DriveMusic
(function(){
const NAMES={C:0,'C#':1,D:2,'D#':3,E:4,F:5,'F#':6,G:7,'G#':8,A:9,'A#':10,B:11};
function hz(n){const m=n.match(/^([A-G]#?)(\d)$/);return 440*Math.pow(2,(NAMES[m[1]]+(+m[2]+1)*12-69)/12);}

let ac=null,master=null,noiseBuf=null,BUS={};
let live=null,out=null;
function buildGraph(ctx){
  ac=ctx;master=ctx.createGain();master.gain.value=.5;
  const comp=ctx.createDynamicsCompressor();master.connect(comp);comp.connect(ctx.destination);
  BUS={};for(const [k,fq,q] of [['lp3200',3200,.7],['lp2600',2600,.7],['bass',1100,2],['pad',1600,.7],['arp',4000,.7]]){const fl=ctx.createBiquadFilter();fl.type='lowpass';fl.frequency.value=fq;fl.Q.value=q;fl.connect(master);BUS[k]=fl;}
  noiseBuf=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
}
function setup(){
  if(live)return;
  live=new (window.AudioContext||window.webkitAudioContext)();
  out=live.createGain();out.gain.value=.6;out.connect(live.destination);
}
function env(g,t,a,peak,dec,sus,len,rel){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.linearRampToValueAtTime(peak*sus,t+a+dec);g.gain.setValueAtTime(peak*sus,t+Math.max(a+dec,len));g.gain.linearRampToValueAtTime(0,t+Math.max(a+dec,len)+rel);}
function tone(type,f,t,len,vol,opt={}){
  const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);
  if(opt.detune)o.detune.value=opt.detune;
  if(opt.vib){const l=ac.createOscillator(),lg=ac.createGain();l.frequency.value=5.5;lg.gain.value=f*.012;l.connect(lg);lg.connect(o.frequency);l.start(t+.12);l.stop(t+len+.4);}
  o.connect(g);g.connect(opt.bus?BUS[opt.bus]:master);
  env(g,t,opt.a||.005,vol,opt.d||.08,opt.s??.6,len,opt.r||.06);
  o.start(t);o.stop(t+len+(opt.r||.06)+.05);
}
function noise(t,len,vol,ftype,ff){const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noiseBuf;f.type=ftype;f.frequency.value=ff;s.connect(f);f.connect(g);g.connect(master);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+len);s.start(t);s.stop(t+len+.02);}
function kick(t,v=.55){noise(t,.02,v*.4,"highpass",2500);const o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(45,t+.13);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+.25);o.connect(g);g.connect(master);o.start(t);o.stop(t+.3);}
const snare=(t,v=.35)=>{noise(t,.16,v,'bandpass',1900);tone('triangle',190,t,.04,v*.5,{d:.04,s:0,r:.03});};
const hat=(t,v=.12,open)=>noise(t,open?.18:.04,v,'highpass',7500);

// 악기: lead, ep(일렉피아노), bass, pad, arp, pulse
const INST={
  lead:(f,t,l)=>tone('square',f,t,l,.12,{vib:1,bus:'lp3200',d:.1,s:.7,r:.08}),
  lead2:(f,t,l)=>{tone('sawtooth',f,t,l,.09,{vib:1,bus:'lp2600',d:.1,s:.75,r:.1});tone('square',f,t,l,.05,{detune:9,bus:'lp2600',d:.1,s:.75,r:.1});},
  ep:(f,t,l)=>{tone('triangle',f,t,l,.075,{a:.004,d:.35,s:.3,r:.12});tone('sine',f*2,t,Math.min(l,.12),.03,{a:.002,d:.1,s:0,r:.05});},
  bass:(f,t,l)=>tone('sawtooth',f,t,l,.13,{bus:'bass',d:.12,s:.55,r:.04}),
  pad:(f,t,l)=>tone('sawtooth',f,t,l,.03,{a:.2,bus:'pad',d:.3,s:.8,r:.4}),
  arp:(f,t,l)=>tone('square',f,t,l*.8,.035,{bus:'arp',d:.05,s:.2,r:.03}),
  pulse:(f,t,l)=>tone('square',f,t,l*.92,.09,{d:.05,s:.75,r:.03}),
  pbass:(f,t,l)=>tone('triangle',f,t,l*.9,.22,{d:.05,s:.8,r:.03}),
  chip:(f,t,l)=>tone('square',f,t,l*.7,.04,{d:.04,s:.5,r:.02})
};

// 노트열 → 이벤트 [step,len,inst,freq]
function line(inst,seq,start=0){const ev=[];let s=start;for(const [n,d] of seq){if(n!=='r')ev.push([s,d,inst,hz(n)]);s+=d;}return ev;}
function P(str){return str.trim().split(/\s+/).map(x=>{const [n,d]=x.split(':');return [n,+d];});}

const SONGS=[];
// ---------- 1. 시티팝 드라이브 (D장조, 16분음표 단위) ----------
{
  const mel=P(`r:2 A4:2 D5:2 E5:2 F#5:4 E5:2 D5:2  E5:6 C#5:2 A4:8
    r:2 G4:2 B4:2 D5:2 F#5:4 E5:2 D5:2  E5:4 F#5:2 G5:2 A5:8
    B5:4 A5:2 F#5:2 A5:4 F#5:2 E5:2  F#5:6 D5:2 B4:8
    r:2 E5:2 F#5:2 G5:2 F#5:4 E5:2 D5:2  E5:8 C#5:4 A4:4`);
  const CH=[['G3','B3','D4','F#4'],['F#3','A3','C#4','E4'],['E3','G3','B3','D4'],['A3','D4','E4','G4'],['G3','B3','D4','F#4'],['F#3','A3','C#4','E4'],['E3','G3','B3','D4'],['A3','C#4','E4','G4']];
  const ROOT=['G2','F#2','E2','A2','G2','F#2','E2','A2'];
  const ev=[...line('lead',mel)];
  for(let b=0;b<8;b++){
    const o=b*16;let chord=CH[b];
    const half=(b===5)?['B3','D#4','F#4','A4']:(b===3?['A3','C#4','E4','G4']:chord);
    for(const [st,l,c] of [[0,3,chord],[6,2,chord],[10,4,half]])for(const n of c)ev.push([o+st,l,'ep',hz(n)]);
    const r=hz(b===5?'F#2':ROOT[b]),r2=hz(b===5?'B2':ROOT[b]);
    for(const [st,l,f] of [[0,3,r],[3,1,r*2],[6,2,r],[8,2,r2],[10,2,r2*1.5],[12,2,r2],[14,2,r2*2]])ev.push([o+st,l,'bass',f]);
    for(let s=0;s<16;s+=2)ev.push([o+s,1,s===14?'hatO':'hat',0]);
    ev.push([o,1,'kick',0],[o+8,1,'kick',0],[o+11,1,'kickS',0],[o+4,1,'snare',0],[o+12,1,'snare',0]);
  }
  SONGS.push({name:'시티팝 드라이브',bpm:108,spb:4,len:128,ev});
}
// ---------- 2. 아케이드 질주 (A단조) ----------
{
  const mel=P(`E5:4 A5:4 G5:2 E5:2 D5:4  C5:6 A4:2 C5:4 D5:4
    E5:4 G5:4 E5:2 D5:2 C5:4  D5:8 B4:4 G4:4
    A5:4 B5:2 C6:2 B5:4 A5:4  G5:4 F5:2 E5:2 F5:4 A5:4
    G5:4 E5:2 C5:2 E5:4 G5:4  B5:8 G5:4 D5:4`);
  const CH=[['A3','C4','E4'],['F3','A3','C4'],['C4','E4','G4'],['G3','B3','D4']];
  const ROOT=['A1','F1','C2','G1'];
  const ev=[...line('lead2',mel)];
  for(let b=0;b<8;b++){
    const o=b*16,c=CH[b%4],r=hz(ROOT[b%4]);
    for(const n of c)ev.push([o,16,'pad',hz(n)]);
    for(let s=0;s<16;s+=2)ev.push([o+s,2,'bass',s%4===2?r*2:r]);
    const ar=[...c.map(hz),hz(c[0])*2];for(let s=0;s<16;s++)ev.push([o+s,1,'arp',ar[s%4]*2]);
    for(let s=0;s<16;s+=4)ev.push([o+s,1,'kick',0]);
    ev.push([o+4,1,'snare',0],[o+12,1,'snare',0]);
    for(let s=2;s<16;s+=4)ev.push([o+s,1,'hatO',0]);
    for(let s=0;s<16;s+=4)ev.push([o+s,1,'hat',0]);
  }
  SONGS.push({name:'아케이드 질주',bpm:132,spb:4,len:128,ev});
}
// ---------- 3. 스케이터스 왈츠 (G장조, 8분음표 단위, 3/4) ----------
{
  const q=x=>x*2;
  const A=[['B4',3],['D5',2],['E5',1],['E5',6],['C5',3],['E5',2],['F#5',1],['F#5',6],['A5',3],['G5',2],['B4',1],['D5',3],['C5',2],['B4',1],['B4',3],['A4',3],['G4',1],['E5',1],['D5',1],['C5',1],['B4',1],['A4',1]];
  const B=[['B4',3],['D5',2],['E5',1],['E5',6],['C5',3],['E5',2],['F#5',1],['F#5',6],['A5',3],['G5',2],['B4',1],['D5',3],['C5',2],['B4',1],['B4',3],['A4',3],['G4',6]];
  const mel=[...A,...B].map(([n,d])=>[n,q(d)]);
  const ev=[...line('pulse',mel)];
  const CH={G:['G2',['B3','D4','G4']],D7:['D2',['C4','F#4','A3']],Em:['E2',['G3','B3','E4']],Am:['A2',['C4','E4','A3']],D:['D2',['D4','F#4','A3']]};
  const prog=['G','G','D7','D7','D7','D7','G','G','Em','Em','Am','Am','D','D7','G','D7','G','G','D7','D7','D7','D7','G','G','Em','Em','Am','Am','D','D7','G','G'];
  prog.forEach((k,b)=>{const o=b*6,[r,c]=CH[k];ev.push([o,2,'pbass',hz(r)]);for(const n of c){ev.push([o+2,1,'chip',hz(n)]);ev.push([o+4,1,'chip',hz(n)]);}ev.push([o,1,'hat',0]);});
  SONGS.push({name:'스케이터스 왈츠',bpm:190,spb:2,len:32*6,ev});
}

let cur=-1,srcNode=null;
async function render(S){
  if(S.buf)return S.buf;
  const SR=44100,step=60/S.bpm/S.spb,L=S.len*step,tail=1.5;
  const off=new OfflineAudioContext(2,Math.ceil((L+tail)*SR),SR);
  buildGraph(off);
  for(const [st,l,inst,f] of S.ev){const t=st*step+.001,len=l*step;
    if(inst==='kick')kick(t);else if(inst==='kickS')kick(t,.35);else if(inst==='snare')snare(t);else if(inst==='hat')hat(t);else if(inst==='hatO')hat(t,.09,1);else INST[inst](f,t,len);}
  const r=await off.startRendering();
  const n=Math.round(L*SR),buf=live.createBuffer(2,n,SR);
  for(let c=0;c<2;c++){const sd=r.getChannelData(c),dd=buf.getChannelData(c);dd.set(sd.subarray(0,n));for(let k=n;k<sd.length&&k-n<n;k++)dd[k-n]+=sd[k];}
  S.buf=buf;return buf;
}
async function play(i){setup();if(live.state!=='running'){try{await live.resume();}catch(_){}}
  stop();cur=i;const S=SONGS[i];await render(S);if(cur!==i)return;
  srcNode=live.createBufferSource();srcNode.buffer=S.buf;srcNode.loop=true;srcNode.connect(out);srcNode.start();}
function stop(){if(srcNode){try{srcNode.stop();}catch(_){}srcNode.disconnect();srcNode=null;}}
// 효과음: 타이어 끽, 충돌 쿵
function sfx(kind){setup();const t=live.currentTime,g=live.createGain();g.connect(out);
  if(kind==='skid'){const s=live.createBufferSource(),f=live.createBiquadFilter(),b=live.createBuffer(1,live.sampleRate*.6,live.sampleRate),d=b.getChannelData(0);for(let k=0;k<d.length;k++)d[k]=Math.random()*2-1;s.buffer=b;f.type='bandpass';f.frequency.value=2600;f.Q.value=6;s.connect(f);f.connect(g);g.gain.setValueAtTime(.25,t);g.gain.exponentialRampToValueAtTime(.001,t+.6);s.start(t);}
  else if(kind==='crash'){const o=live.createOscillator();o.type='square';o.frequency.setValueAtTime(120,t);o.frequency.exponentialRampToValueAtTime(40,t+.3);o.connect(g);g.gain.setValueAtTime(.4,t);g.gain.exponentialRampToValueAtTime(.001,t+.35);o.start(t);o.stop(t+.4);}}
window.DriveMusic={names:SONGS.map(s=>s.name),play,stop,sfx,setVol:v=>{setup();out.gain.value=v;}};
})();
