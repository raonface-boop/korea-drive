# v1.10: 새 부장 4, 사신 필살 연출, 질주·무쌍 바람, 나무 팻말 HUD, 화웅 불구슬·수류탄, 여포 대각선, 발석차 처치 수 기준, 무쌍 6초, 컷인 크게·길게, 태사자 화살 방향·약화, 호부 그림
import sys
p=sys.argv[1];s=open(p).read();miss=[]
def R(a,b):
    global s
    n=s.count(a)
    if n!=1: miss.append((n,a[:80])); return
    s=s.replace(a,b)
new=' '.join(f'bf_{k}0 bf_{k}1 bj_{k}1 bj_{k}2 bj_{k}3' for k in ['gp','jj','jh','hd'])
R("const NAMES='","const NAMES='"+new+" wind0 wind1 shin_cheongryong shin_baekho shin_jujak shin_hyeonmu hud_plank hud_gauge hud_box hud_name orb_fire orb_crack orb_frag ")
# 부장 4명
R("const BJ_IDS=['zc','aj','cd','zh','df'];","""BJ.gp={name:'관평',run:['bj_gp1','bj_gp2'],atk:'bj_gp3',cd:.75,shots:(x,y,d)=>[{x,y,d:d*2.0,r:0,img:'knife',h:46,hw:62}],note:'큰 칼날, 느리지만 넓게',sup:'호위: 40초마다 1회 막기'};
BJ.jj={name:'조진',run:['bj_jj1','bj_jj2'],atk:'bj_jj3',cd:.6,shots:(x,y,d)=>[-40,0,40].map(v=>({x,y,d:d*.6,r:0,img:'knife',h:26,hw:40,vx:v})),note:'칼날 3연',sup:'군율: 관문 첫 10초 적 줄 간격 +0.2초'};
BJ.jh={name:'장흠',run:['bj_jh1','bj_jh2'],atk:'bj_jh3',cd:.7,shots:(x,y,d)=>[{x,y,d:d*1.8,r:-1,img:'knife',h:50,hw:44,pierce:1}],note:'창 꿰뚫기',sup:'검약: 아이템이 더 자주(+5%)'};
BJ.hd={name:'한당',run:['bj_hd1','bj_hd2'],atk:'bj_hd3',cd:.55,shots:(x,y,d)=>[{x,y,d:d*1.3,r:0,img:'fx_arrow',h:40,hw:40}],note:'화살',sup:'노련: 발석차가 늦게 온다(+10명)'};
const BJ_IDS=['zc','aj','cd','zh','df','gp','jj','jh','hd'];""")
R("const BLZ={zc:","const BLZ={gp:{ho:'아버지의 칼',l:['관우의 아들, 아버지 곁에서 싸웠다.','맥성에서 아버지와 함께 최후를 맞았다.']},\n jj:{ho:'조씨의 대들보',l:['조조의 조카뻘, 어려서부터 맹수를 잡았다.','훗날 대장군이 되어 제갈량을 막았다.']},\n jh:{ho:'손책의 첫 동료',l:['손책이 강을 건널 때부터 따랐다.','책을 손에서 놓지 않아 손권이 칭찬했다.']},\n hd:{ho:'삼대를 섬긴 활',l:['손견·손책·손권 삼대를 섬겼다.','활과 말에 능하고 힘이 셌다.']},\n zc:")
R("if(SAVE.bj==='cd'&&!G.cdShield){G.cdT+=dt;if(G.cdT>=60)","if((SAVE.bj==='cd'||SAVE.bj==='gp')&&!G.cdShield){G.cdT+=dt;if(G.cdT>=(SAVE.bj==='gp'?40:60))")
R("if(Math.random()<.35)G.pk.push({k:pick(","if(Math.random()<(SAVE.bj==='jh'?.4:.35))G.pk.push({k:pick(")
R("const iv=1.55*Math.max(.6,Math.pow(.97,G.stage))+(SAVE.bj==='aj'?.15:0);","const iv=1.55*Math.max(.6,Math.pow(.97,G.stage))+(SAVE.bj==='aj'?.15:0)+(SAVE.bj==='jj'&&G.secT<10?.2:0);")
# 부장 칸 9개(두 줄) + 열전 패널 아래로
R("BJ_IDS.forEach((b,i)=>{const x=36+i*94,y=512,on=SAVE.bj===b;cx.fillStyle=on?'#ffe08a':'#fff6dc';cx.strokeStyle=on?'#e4a627':'#8a5a2a';cx.lineWidth=on?5:3;rr(x,y,84,96,10);cx.fill();cx.stroke();\n  D('bf_'+b+(Math.floor((now+i)*(on?4:1.2))%2),x+42,y+80,on?66:58);label(BJ[b].name,x+42,y+88,13);\n  buttons.push({x,y,w:84,h:96,",
  "BJ_IDS.forEach((b,i)=>{const r=i<5?0:1,x=36+(r?47:0)+(i-5*r)*94,y=506+r*76,on=SAVE.bj===b;cx.fillStyle=on?'#ffe08a':'#fff6dc';cx.strokeStyle=on?'#e4a627':'#8a5a2a';cx.lineWidth=on?5:3;rr(x,y,84,70,10);cx.fill();cx.stroke();\n  D('bf_'+b+(Math.floor((now+i)*(on?4:1.2))%2),x+42,y+58,on?52:46);label(BJ[b].name,x+42,y+62,13);\n  buttons.push({x,y,w:84,h:70,")
R("rr(36,622,468,150,12);cx.fill();cx.stroke();","rr(36,660,468,132,12);cx.fill();cx.stroke();")
R("cx.fillText('「'+z.ho+'」',54,650);","cx.fillText('「'+z.ho+'」',54,686);")
R("cx.fillText(BJ[b].name,54+cx.measureText('「'+z.ho+'」').width*1.4,651);","cx.fillText(BJ[b].name,54+cx.measureText('「'+z.ho+'」').width*1.4,687);")
R("cx.fillText(z.l[0],54,680);cx.fillText(z.l[1],54,702);","cx.fillText(z.l[0],54,710);cx.fillText(z.l[1],54,728);")
R("cx.fillText('보좌 · '+BJ[b].sup,54,736);","cx.fillText('보좌 · '+BJ[b].sup,54,754);")
R("cx.fillText('공격 · '+BJ[b].note,54,758);","cx.fillText('공격 · '+BJ[b].note,54,776);")
# 발석차: 시간 대신 처치 수(관문 0은 50명, 점점 줄어 최소 35명), 발석차 중에는 연속 처치 시간이 줄지 않음
R("G.catNext-=dt;if(G.catNext<=0&&!G.cat&&","if(G.kills-(G.catK??G.kills)>=Math.max(35,50-2*G.stage)+(SAVE.bj==='hd'?10:0)&&!G.cat&&")
R("G.cat={side:G.lastSide,t:0,vol:0};","G.cat={side:G.lastSide,t:0,vol:0};G.catK=G.kills;")
R(" G.ctimer-=dt;if(G.ctimer<=0)G.combo=0;"," if(G.catK==null)G.catK=G.kills;if(!G.cat)G.ctimer-=dt;if(G.ctimer<=0)G.combo=0;")
# 무쌍: 기본 6초, 무기 20·50레벨 +1초
R("function musouT(){const l=SAVE.wl[G.cur]||1;return 5+(l>=10?1:0)+(l>=20?1:0);}","function musouT(){const l=SAVE.wl[G.cur]||1;return 6+(l>=20?1:0)+(l>=50?1:0);}")
R("(l>=10?' · 무쌍 +'+(l>=20?2:1)+'초':'')","(l>=20?' · 무쌍 +'+(l>=50?2:1)+'초':'')")
# 태사자: 화살비가 위로 날아가게, 3초 → 2.2초
R("const off=(t*900)%360;for(let y=-360+off;y<PY;y+=360)D('fx_arrowrain',X3,y+360,360);","const off=(t*900)%360;for(let y=PY+40-off;y>-360;y-=360)D('fx_arrowrain',X3,y,360,{r:Math.PI});")
R("tsc:{boss:.11,inv:3,vis:3}","tsc:{boss:.11,inv:2.2,vis:2.2}")
# 사신: 필살기 처음 0.8초에 크게
R("function drawSpecialS(S){const t=S.t,","const SHIN={gy:'cheongryong',zf:'baekho',zl:'cheongryong',xh:'hyeonmu',sc:'cheongryong',tsc:'baekho'};\nfunction drawShin(S){const t=S.t;if(t>.8||!SHIN[S.id])return;const k=t/.8;cx.save();cx.globalAlpha=Math.min(1,(.8-t)*3)*.9;D('shin_'+SHIN[S.id],VW/2+(S===G.sp2?60:0),620-k*120,420*(.85+.25*k),{mid:1});cx.restore();}\nfunction drawSpecialS(S){drawShin(S);const t=S.t,")
# 질주·무쌍: 화살표 기운 대신 말 머리에서 갈라지는 바람
R(" {const im=tinted('fx_aura',c);if(im){const h=mu?250:320,w=im.width*h/im.height;cx.save();cx.globalCompositeOperation='lighter';cx.globalAlpha=.7+.25*Math.sin(f*30);cx.drawImage(im,x-w/2,y-170-h,w,h);cx.restore();}}\n",
  " {const wn='wind'+(Math.floor(f*10)%2),h=mu?300:380;cx.save();cx.globalAlpha=.9;D(wn,x,y-200+h,h);cx.restore();}\n")
# 컷인: 세로로 크게, 0.8 → 1.8초
R("if(C.t>.8)G.cutin=null;else{const t=C.t,inn=Math.min(1,t/.14),out=t>.6?(t-.6)/.2:0,","if(C.t>1.8)G.cutin=null;else{const t=C.t,inn=Math.min(1,t/.14),out=t>1.6?(t-1.6)/.2:0,")
R("cx.fillRect(0,300,VW,190);cx.fillStyle=GEN[C.id].col;cx.fillRect(0,300,VW,5);cx.fillRect(0,485,VW,5);cx.beginPath();cx.rect(0,300,VW,190);cx.clip();D('full_'+C.id,x,560,330);if(C.id2)D('full_'+C.id2,VW-x,560,330);",
  "cx.fillRect(0,250,VW,290);cx.fillStyle=GEN[C.id].col;cx.fillRect(0,250,VW,6);cx.fillRect(0,534,VW,6);cx.beginPath();cx.rect(0,250,VW,290);cx.clip();D('full_'+C.id,x,640,470);if(C.id2)D('full_'+C.id2,VW-x,640,470);")
R("label(GEN[C.id].name,40+150*inn,360,38,'#fff6dc','#2a0a04');cx.textAlign='left';label(SPTXT[C.id],40+150*inn,410,22,","label(GEN[C.id].name,40+150*inn,330,40,'#fff6dc','#2a0a04');cx.textAlign='left';label(SPTXT[C.id],40+150*inn,385,24,")
# 호부: 동료 얼굴 대신 백호 부절
R("cx.clip();D('full_'+q,p.x,yy+70,130);cx.restore();label('호부'","cx.clip();D('shin_baekho',p.x,yy,74,{mid:1});cx.restore();label('호부'")
# 화웅: 불구슬, 수류탄(큰 구슬이 내려오다 터져 8갈래)
R("shot=(x,vx,vy,big)=>{b.pose=.35;G.eb.push({x,y:b.y-40,vx,vy,r:0,big});}","shot=(x,vx,vy,big)=>{b.pose=.35;G.eb.push({x,y:b.y-40,vx,vy,r:0,big,img:b.img==='boss2'?'orb_fire':null});}")
R("if(b.img==='boss1')seq=[seq[0],'jump',...seq.slice(1)];","if(b.img==='boss1')seq=[seq[0],'jump',...seq.slice(1)];if(b.img==='boss2'&&s>=1)seq=[...seq,'gren'];")
R(" else if(k==='orb'){const l=laneOf(G.px)"," else if(k==='gren'){b.pose=.6;G.eb.push({x:b.x,y:b.y-40,vx:(G.px-b.x)*.35,vy:250,r:0,big:1,gren:1,by:PY-300,img:'orb_crack'});b.atk=1.8+br;}\n else if(k==='orb'){const l=laneOf(G.px)")
R("G.eb=G.eb.filter(b=>{b.x+=b.vx*dt;b.y+=b.vy*dt;","const _nb=[];G.eb=G.eb.filter(b=>{if(b.gren&&b.y>=b.by){for(let i=0;i<8;i++){const a=i*Math.PI/4+.39;_nb.push({x:b.x,y:b.y,vx:Math.cos(a)*210,vy:Math.sin(a)*210+70,r:a,img:'orb_frag'});}G.shake=.25;sfx('stone');return false;}b.x+=b.vx*dt;b.y+=b.vy*dt;")
R("return b.y<VH+40;});","return b.y<VH+40;});G.eb.push(..._nb);")
R("for(const e of G.eb){D('orb_b',e.x,e.y,e.big?92:36,{mid:1,r:e.r*2});}","for(const e of G.eb){D(e.img||'orb_b',e.x,e.y,e.gren?120:e.big?92:e.img==='orb_frag'?44:e.img?46:36,{mid:1,r:e.img==='orb_frag'?Math.atan2(e.vy,e.vx)+Math.PI/2:e.r*2});}")
# 여포: 관문 3부터 절반 확률로 대각선 파동(예고 균열도 대각선)
R("G.lub={t:0,x:VW/2,y:-160,lanes:[a,a+1,a+2],wave:null};","G.lub={t:0,x:VW/2,y:-160,lanes:[a,a+1,a+2],wave:null,dir:G.stage>=2&&Math.random()<.5?(a===0?1:a===2?-1:Math.random()<.5?-1:1):0};")
R("L.lanes.includes(laneOf(G.px))","L.lanes.map(l=>l+lubSh(L)).includes(laneOf(G.px))")
R("&&L.lanes.includes(laneOf(e.x))","&&L.lanes.map(l=>l+lubSh(L)).includes(laneOf(e.x))")
R("function updLubu(dt){","function lubSh(L){return L.wave&&L.dir?L.dir*Math.floor((L.wave.y-L.y-20)/170):0;}\nfunction updLubu(dt){")
R("for(let y=L.y+60;y<PY+40;y+=h*.9)D('crack',LANES[l],y+h,w);","for(let y=L.y+60;y<PY+40;y+=h*.9)D('crack',LANES[l]+(L.dir||0)*Math.floor((y-L.y-20)/170)*LANE_W,y+h,w);")
R("D('lubu_wave',LANES[L.lanes[1]],L.wave.y+60,","D('lubu_wave',LANES[L.lanes[1]]+lubSh(L)*LANE_W,L.wave.y+60,")
# 화면 팻말: 가로 두루마리 → 나무 팻말(3분할), 아이템 칸·이름 띠
R("function scrollH(x,y,w,h){","function scrollH(x,y,w,h){const i=IMG.hud_plank;if(i&&i.width){const k=h/i.height,c=Math.min(i.height*.55,i.width/2);cx.drawImage(i,0,0,c,i.height,x,y,c*k,h);cx.drawImage(i,c,0,i.width-2*c,i.height,x+c*k,y,w-2*c*k,h);cx.drawImage(i,i.width-c,0,c,i.height,x+w-c*k,y,c*k,h);return;}")
R("cx.fillStyle='rgba(40,18,4,.55)';rr(VW-42,y-34,36,40,8);cx.fill();","D('hud_box',VW-24,y-14,44,{mid:1});")
R("{const z=LZ[G.cur];label(","{const z=LZ[G.cur];D('hud_name',VW/2,946,40,{mid:1});label(")
if miss:
    for m in miss: print('MISS',m)
open(p+'.new','w').write(s);print('written',len(s))
