window.SFX={muted:localStorage.getItem('sfx_muted')==='1',ctx:null,
init(){if(!this.ctx){this.ctx=new(window.AudioContext||window.webkitAudioContext)();this.comp=this.ctx.createDynamicsCompressor();this.comp.connect(this.ctx.destination)}if(this.ctx.state==='suspended')this.ctx.resume()},
tone(f,d,type='sine',v=.15,slide=0){this.init();const t=this.ctx.currentTime,o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,f+slide),t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(this.comp);o.start(t);o.stop(t+d)},
play(n){if(this.muted)return;const r=1+(Math.random()-.5)*.12;
if(n==='shoot')this.tone(900*r,.12,'sawtooth',.06,-600);
else if(n==='hit')this.tone(160*r,.09,'square',.18,-80);
else if(n==='kill')this.tone(90,.25,'sine',.3,-50);
else if(n==='boss_warn'){[0,.25,.5].forEach((d,i)=>setTimeout(()=>this.tone(220,.2,'square',.2),d*1000))}
else if(n==='levelup'){[523,659,784,1046].forEach((f,i)=>setTimeout(()=>this.tone(f,.18,'triangle',.18),i*90))}
else if(n==='pick')this.tone(700,.06,'square',.12);
else if(n==='gem')this.tone(1320*r,.12,'sine',.12,300);
else if(n==='boss_kill')this.tone(60,.6,'sine',.4,-30)},
toggle(){this.muted=!this.muted;localStorage.setItem('sfx_muted',this.muted?'1':'0');return this.muted}};
document.addEventListener('pointerdown',()=>window.SFX.init(),{once:true});
