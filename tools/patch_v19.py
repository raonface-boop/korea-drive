# v1.9 패치: 지진파 2줄·점프 순서, 관우↓장비↑, 판정 넉넉, 무쌍 시간(무기 10·20), 부장 유도탄, 출진 버튼 크게, 테스트 버튼
import sys
p=sys.argv[1];s=open(p).read()
miss=[]
def R(a,b):
    global s
    n=s.count(a)
    if n!=1: miss.append((n,a[:90])); return
    s=s.replace(a,b)
# 정원지: 점프는 두 번째 패턴부터, 지진파는 착지 칸 + 옆 한 칸(2줄)
R("if(b.img==='boss1')seq=['jump',...seq];","if(b.img==='boss1')seq=[seq[0],'jump',...seq.slice(1)];")
R("G.quake={y:b.y-20,ls:[J.l-1,J.l,J.l+1],hit:0};","G.quake={y:b.y-20,ls:[J.l,J.l+(Math.random()<.5?-1:1)],hit:0};")
# 관우 반달 3번 → 2번
R("if(S.id==='gy'){while(S.nx<3&&S.t>=S.nx){","if(S.id==='gy'){while(S.nx<2&&S.t>=S.nx){")
R("const SP={gy:{boss:.12,inv:3,vis:3},","const SP={gy:{boss:.12,inv:2.2,vis:2.2},")
# 장비: 필살기 내 칸 → 3칸, 평소 공격 강화
R("else if(S.id==='zf'){if(S.t<.3)spKill(e=>Math.abs(e.x-G.px)<LANE_W*.6);}","else if(S.id==='zf'){if(S.t<.5)spKill(e=>ln(e.x));}")
R("fire:(x,y)=>[{x:x-16,y,d:.5,hw:30},{x:x+16,y,d:.5,hw:30}]","fire:(x,y)=>[{x:x-16,y,d:.65,hw:36},{x:x+16,y,d:.65,hw:36}]")
R("SPTXT={gy:'반달 참격 3번',zf:'포효 1칸 관통',","SPTXT={gy:'반달 참격 2번',zf:'포효 3칸',")
# 맞는 판정 넉넉하게(그림은 그대로)
R("if(Math.abs(s.x-e.x)<(s.hw||38)&&","if(Math.abs(s.x-e.x)<(s.hw||38)*1.25+6&&")
# 무쌍 시간: 무기 10레벨 +1초, 20레벨 +1초
R("function startMusou(){G.musou=5;","function musouT(){const l=SAVE.wl[G.cur]||1;return 5+(l>=10?1:0)+(l>=20?1:0);}\nfunction startMusou(){G.musou=musouT();")
R("eff:l=>'피해 +'+Math.round((l-1)*15)+'%'}","eff:l=>'피해 +'+Math.round((l-1)*15)+'%'+(l>=10?' · 무쌍 +'+(l>=20?2:1)+'초':'')}")
# 부장 탄: 가까운 적을 따라감(유도탄)
R("for(const k of G.kn){k.y-=700*dt;if(k.vx)k.x+=k.vx*dt;if(k.h<50)k.r+=14*dt;}",
  "for(const k of G.kn){let tg=null,bd=1e9;for(const e of G.en){if(e.dead||e.y<-20||e.y>k.y)continue;const d=Math.hypot(e.x-k.x,e.y-k.y);if(d<bd){bd=d;tg=e;}}if(!tg&&G.boss&&G.boss.on&&!G.boss.dead)tg=G.boss;if(tg)k.vx=clamp((k.vx||0)+clamp((tg.x-k.x)*6,-1400,1400)*dt,-460,460);k.y-=700*dt;if(k.vx)k.x+=k.vx*dt;if(k.h<50)k.r+=14*dt;}")
# 장수 화면 출진 준비 버튼 크게
R("btn('뒤로',14,920,120,36,()=>{state='title';},'#8a7a6a');\n btn(SAVE.main===id?'출진 준비 ▶':'이 장수로 출진 ▶',250,918,276,40,",
  "btn('뒤로',14,884,110,64,()=>{state='title';},'#8a7a6a');\n btn(SAVE.main===id?'출진 준비 ▶':'이 장수로 출진 ▶',134,878,392,74,")
# 테스트 버튼(출시 때 뺌): 첫 화면에 엽전 10만 / 진행 초기화
R("label('화면을 좌우로 끌어서 이동 · 공격은 자동',VW/2,912,15);}",
  "label('화면을 좌우로 끌어서 이동 · 공격은 자동',VW/2,912,15);\n btn('[테스트] 엽전 +10만',70,848,195,44,()=>{SAVE.coins+=100000;save();},'#3a8a3a');btn('[테스트] 초기화',275,848,195,44,()=>{SAVE.coins=0;SAVE.best=0;SAVE.wl={gy:1,zf:1,zl:1,xh:1,sc:1,tsc:1};for(const k in SAVE.up)SAVE.up[k]={p:0,m:0,d:0};save();},'#8a7a6a');}")
if miss:
    for m in miss: print('MISS',m)
open(p+'.new','w').write(s);print('written',len(s))
