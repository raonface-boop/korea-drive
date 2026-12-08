# v1.8 패치: 무쌍=질주그림, 태사자 크기, 기운 이미지, 엽전 개편, 뒤돌아보기 확대, 정원지 점프·지진파, 호부 협공
import sys
p=sys.argv[1];s=open(p).read()
miss=[]
def R(a,b):
    global s
    n=s.count(a)
    if n!=1: miss.append((n,a[:90])); return
    s=s.replace(a,b)
R("const NAMES='","const NAMES='fx_aura silver cwj_jump cwj_land quake ")
# 태사자 새 달리기 그림(폭 좁음) 1.3배
R("tsc:{name:'태사자',img:'g_tsc',frames:3,","tsc:{name:'태사자',img:'g_tsc',frames:3,dsc:1.3,")
R("if(blink)return;shadow(x,y-8,h*.3);const bob=Math.sin(f*7*Math.PI/1.5)*2.2;D(genImg(id,f),x,y+bob,h,{r:lean});}",
  "if(blink)return;shadow(x,y-8,h*.3);const bob=Math.sin(f*7*Math.PI/1.5)*2.2;D(genImg(id,f),x,y+bob,h*(g.dsc||1),{r:lean});}")
# 무쌍도 질주 그림
R("if(G.dash)drawDash(G.cur,G.px,PY+58);","if(G.dash||G.musou>0)drawDash(G.cur,G.px,PY+58,!G.dash);")
# 앞 기운: GPT 그림 + 나라 색
R("function drawDash(id,x,y){const f=G.frame,n='dash_'+id+(Math.floor(f*14)%2),c=GEN[id].col;",
  "const _tint={};function tinted(n,col){const k=n+col;if(_tint[k])return _tint[k];const i=IMG[n];if(!i||!i.width)return null;const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d');x.drawImage(i,0,0);x.globalCompositeOperation='source-atop';x.globalAlpha=.55;x.fillStyle=col;x.fillRect(0,0,c.width,c.height);return _tint[k]=c;}\n"
  "function drawDash(id,x,y,mu){const f=G.frame,n='dash_'+id+(Math.floor(f*14)%2),c=GEN[id].col;")
R(" cx.save();cx.globalCompositeOperation='lighter';const g=cx.createLinearGradient(x,y-330,x,y-170);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(1,c);cx.fillStyle=g;cx.globalAlpha=.55+.2*Math.sin(f*30);\n cx.beginPath();cx.moveTo(x,y-340);cx.lineTo(x-70,y-175);cx.lineTo(x+70,y-175);cx.closePath();cx.fill();cx.restore();\n",
  " {const im=tinted('fx_aura',c);if(im){const h=mu?250:320,w=im.width*h/im.height;cx.save();cx.globalCompositeOperation='lighter';cx.globalAlpha=.7+.25*Math.sin(f*30);cx.drawImage(im,x-w/2,y-170-h,w,h);cx.restore();}}\n")
# 적토마 질주 끝나면 바로 다음 보스
R("G.dash.t+=dt;G.secT=Math.min(40,G.secT+10*dt);","G.dash.t+=dt;G.secT=Math.min(44.6,G.secT+10*dt);")
# 엽전: 장수 발밑 쪽으로 무작위 속도·퍼짐으로 떨어짐, 자동 흡입 범위 없음(정봉 부장만 조금), 질주 중에도 좌우로 직접 먹기
R("  p.vy=Math.min(p.vy+500*dt,SPEED);p.y+=p.vy*dt;",
  "  if(p.fall==null){const st=Math.min(.5,.1*G.stage);p.fall=SPEED*(.85+st+Math.random()*(.35+st));if(p.vx==null)p.vx=rnd(-80,80);}p.vy=Math.min(p.vy+700*dt,p.fall);p.y+=p.vy*dt;p.x=clamp(p.x+p.vx*dt,ROAD_L+20,ROAD_R-20);p.vx*=Math.pow(.35,dt);")
R("if(G.magnet>0||G.dash||d<(90+(SAVE.bj==='df'?40:0))){","if(G.magnet>0||d<(SAVE.bj==='df'?70:0)){")
R("  if(Math.hypot(G.px-p.x,PY-40-p.y)<42){p.got=1;getItem(p);}}","  if(Math.abs(G.px-p.x)<46&&Math.abs(PY-40-p.y)<54){p.got=1;getItem(p);}}")
R("if(G.dash){if(G.dashGot>=20)return;n=Math.min(n,20-G.dashGot);G.dashGot+=n;}","if(G.dash)n*=2;")
R("if(p.k==='coin'){addCoins(1);addScore(5);sfx('coin');}","if(p.k==='coin'){addCoins(2);addScore(5);sfx('coin');}\n else if(p.k==='silver'){addCoins(5);addScore(20);sfx('coin');txt('+5',p.x,p.y,'#e8f0ff');}")
R("addCoins(10)","addCoins(20)")
R("if(e.k==='brute')for(let i=0;i<3;i++)G.pk.push({k:'coin',","if(e.k==='brute'){G.pk.push({k:'silver',x:e.x,y:e.y-40,vy:-260});}if(e.k==='brute')for(let i=0;i<2;i++)G.pk.push({k:'coin',")
R("const h=p.k==='coin'?54:64;","const h=p.k==='coin'?46:p.k==='silver'?44:64;")
# 뒤돌아보기: 2.6배, 화면 한가운데까지
R("ly=PY+64+(640-(PY+64))*e;shadow(G.px,ly-14,55*(1+.8*e));D(G.cur==='gy'?'gy_look':'look_'+G.cur,G.px+(VW/2-G.px)*e,ly,(G.cur==='gy'?185:170)*(1+.8*e));",
  "ly=PY+64+(700-(PY+64))*e;shadow(G.px+(VW/2-G.px)*e,ly-14,55*(1+1.6*e));D(G.cur==='gy'?'gy_look':'look_'+G.cur,G.px+(VW/2-G.px)*e,ly,(G.cur==='gy'?185:170)*(1+1.6*e));")
# 정원지 점프 → 착지 지진파
R("function bossPattern(b){const s=G.stage,seq=s===0?['fan','orb']:s===1?['fan','beam','wall']:['fan','aim','orb','beam','wall'],br=s>=3?.7:1;",
  "function bossPattern(b){const s=G.stage;let seq=s===0?['fan','orb']:s===1?['fan','beam','wall']:['fan','aim','orb','beam','wall'];if(b.img==='boss1')seq=['jump',...seq];const br=s>=3?.7:1;")
R(" else if(k==='orb'){const l=laneOf(G.px)",
  " else if(k==='jump'){const l=clamp(laneOf(G.px),1,3);b.jump={t:0,l};b.tx=LANES[l];b.mv=2.4;b.atk=2.0+br;}\n else if(k==='orb'){const l=laneOf(G.px)")
R(" b.pose=Math.max(0,(b.pose||0)-dt);if(b.beam){",
  " if(b.jump){const J=b.jump;J.t+=dt;if(J.t>=.85&&!J.landed){J.landed=1;b.x=LANES[J.l];G.shake=.55;sfx('hit');G.quake={y:b.y-20,ls:[J.l-1,J.l,J.l+1],hit:0};}if(J.t>1.5)b.jump=null;}\n b.pose=Math.max(0,(b.pose||0)-dt);if(b.beam){")
R(" b.hit=Math.max(0,(b.hit||0)-dt);if(b.charge){",
  " if(G.quake){const Q=G.quake;Q.y+=520*dt;if(!Q.hit&&Math.abs(Q.y-(PY-20))<36&&Q.ls.includes(laneOf(G.px))){Q.hit=1;hurt();}if(Q.y>VH+80)G.quake=null;}\n b.hit=Math.max(0,(b.hit||0)-dt);if(b.charge){")
R("function bossFrame(b){const p=BOSSFR[b.img];if(!p)return b.img;",
  "function bossFrame(b){const p=BOSSFR[b.img];if(!p)return b.img;if(b.jump){if(b.jump.t<.85)return 'cwj_jump';if(b.jump.t<1.3)return 'cwj_land';}")
R("D(bossFrame(b),b.x,b.y+Math.abs(Math.sin(f*9))*-6,bh,{a:b.dead?1-b.dt/1.2:1});",
  "const J=b.jump,air=J&&J.t<.85,jy=air?-Math.sin(J.t/.85*Math.PI)*200:0;if(air){cx.save();cx.globalAlpha=.35+.55*J.t/.85;D('warn',LANES[J.l],b.y+30,LANE_W*1.6*(.6+.4*J.t/.85),{mid:1});cx.restore();}D(bossFrame(b),b.x,b.y+jy+(J?0:Math.abs(Math.sin(f*9))*-6),bh,{a:b.dead?1-b.dt/1.2:1});")
R(" for(const e of G.eb){D('orb_b',",
  " if(G.quake){const Q=G.quake,qi=IMG.quake,qh=qi&&qi.width?LANE_W*1.15*qi.height/qi.width:80;for(const l of Q.ls)if(l>=0&&l<5)D('quake',LANES[l],Q.y,qh,{mid:1});}\n for(const e of G.eb){D('orb_b',")
R("function stageClear(){G.en=[];G.eb=[];G.st=[];","function stageClear(){G.en=[];G.eb=[];G.st=[];G.quake=null;")
# 호부(협공): 대기 장수가 뛰어나와 필살기를 같이
R("const S=G.sp;if(!S)return;S.t+=dt;const ln=l=>Math.abs(laneOf(l)-S.l)<=1;",
  "for(const key of ['sp','sp2']){const S=G[key];if(!S)continue;S.t+=dt;const ln=l=>Math.abs(laneOf(l)-S.l)<=1;")
R(" if(S.t>S.vis)G.sp=null;}"," if(S.t>S.vis)G[key]=null;}}")
R(" if(G.special>0||G.sp)updSpecial(dt);"," if(G.special>0||G.sp||G.sp2)updSpecial(dt);")
R("function drawSpecial(){const S=G.sp,t=S.t,",
  "function drawSpecial(){for(const S of [G.sp,G.sp2])if(S)drawSpecialS(S);}\nfunction drawSpecialS(S){const t=S.t,")
R(" if(G.sp)drawSpecial();"," if(G.sp||G.sp2)drawSpecial();")
R("if(T.drop){if(Math.random()<.6)G.pk.push({k:'gourd',x:e.x,y:e.y-40,vy:-160});",
  "if(T.drop){if(Math.random()<.6)G.pk.push({k:'gourd',x:e.x,y:e.y-40,vy:-160});if(Math.random()<.04&&partner(G.cur)!==G.cur)G.pk.push({k:'hobu',x:e.x-30,y:e.y-40,vy:-220});")
R(" else if(p.k==='seal'){",
  " else if(p.k==='hobu'){const q=partner(G.cur),c=SP[q];if(!G.sp)startSpecial();G.sp2={id:q,t:0,vis:c.vis,x:G.px,l:laneOf(G.px),nx:0};G.special=Math.max(G.special,c.inv,1.5);if(G.boss&&G.boss.on&&!G.boss.dead)bossHit(G.boss.max*c.boss);G.cutin={t:0,id:G.cur,id2:q};sfx('kiai');}\n else if(p.k==='seal'){")
R("  if(p.k==='seal'||p.k==='vault'){",
  "  if(p.k==='hobu'){const q=partner(G.cur),yy=p.y+Math.sin(f*8+p.x)*4;cx.save();cx.shadowColor='#ffe08a';cx.shadowBlur=20;cx.fillStyle='#c8462a';cx.strokeStyle='#e4a627';cx.lineWidth=5;cx.beginPath();cx.arc(p.x,yy,34,0,7);cx.fill();cx.stroke();cx.restore();cx.save();cx.beginPath();cx.arc(p.x,yy,30,0,7);cx.clip();D('full_'+q,p.x,yy+70,130);cx.restore();label('호부',p.x,yy+46,15,'#ffe08a');continue;}\n  if(p.k==='seal'||p.k==='vault'){")
R("cx.rect(0,300,VW,190);cx.clip();D('full_'+C.id,x,560,330);cx.restore();",
  "cx.rect(0,300,VW,190);cx.clip();D('full_'+C.id,x,560,330);if(C.id2)D('full_'+C.id2,VW-x,560,330);cx.restore();")
R("label(GEN[C.id].name,40+150*inn,360,38,'#fff6dc','#2a0a04');cx.textAlign='left';label(SPTXT[C.id],40+150*inn,410,22,'#ffe08a','#2a0a04');",
  "if(C.id2){label(GEN[C.id].name+' · '+GEN[C.id2].name,VW/2,370,34,'#fff6dc','#2a0a04');label('협공!',VW/2,425,30,'#ffe08a','#2a0a04');}else{label(GEN[C.id].name,40+150*inn,360,38,'#fff6dc','#2a0a04');cx.textAlign='left';label(SPTXT[C.id],40+150*inn,410,22,'#ffe08a','#2a0a04');}")
if miss:
    for m in miss: print('MISS',m)
open(p+'.new','w').write(s);print('written',len(s))
