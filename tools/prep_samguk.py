import sys; sys.path.insert(0,'/home/claude/korea-drive/tools')
from cut import sprites
from PIL import Image
import numpy as np
b='art/gpt/samguk-run/'; o='game/samguk/a/'
def save(im,name,h=None,w=None):
    if w: im=im.resize((w,max(1,int(im.height*w/im.width))),Image.LANCZOS)
    elif h: im=im.resize((max(1,int(im.width*h/im.height)),h),Image.LANCZOS)
    im.save(o+name+'.png',optimize=True)
S=lambda f:[t[2] for t in sprites(b+f+'.png')]
GU=S('guanyu_ride_back_v4'); [save(GU[i],f'gy{i}',h=240) for i in range(3)]
MU=S('guanyu_musou_v2'); [save(MU[i],f'mu{i}',h=360) for i in range(3)]
ZC=S('zhoucang_back_v1'); [save(ZC[i],f'zc{i-1}',h=180) for i in (1,2,3)]; save(ZC[0],'knife',h=70)
YT=S('yellowturban_elite_v1')
for n,i in [('shield',0),('shieldX',1),('brute',2),('bruteX',4),('cav',5),('cavX',6),('flag',7),('flagX',9),('boss1',10),('boss1X',11)]: save(YT[i],n,w=300 if 'boss' in n else 200)
Y6=S('yellowturban6_v1')
for n,i in [('spear',0),('club',1),('cav2',3)]: save(Y6[i],n,h=220)
PR=S('props_catapult_fx_v1')
for n,i in [('cat',0),('catF',1),('stone',5),('crash',6),('burst',9)]: save(PR[i],n,w=260)
IT=S('items12_v1')
for n,i in [('coin',0),('coinbag',1),('gourd',2),('magnet',14),('armor',8)]: save(IT[i],n,w=120)
HT=S('huatuo_revive_v1')
for n,i in [('down',0),('hua',1),('needle',2),('heal',4),('rise',5),('ring',6)]: save(HT[i],n,h=300)
SP=S('guanyu_special_v1'); save(SP[1],'slash',w=560); save(SP[2],'dragon',w=520)
UI=S('ui_hud_v1')
for n,i in [('bar',0),('coinbox',1),('frame',2),('pause',3),('gEmpty',4),('gFull',5),('knots',6)]: save(UI[i],n,w=600 if n=='bar' else 380)
k=UI[6]; w=k.width//3; save(k.crop((0,0,w,k.height)),'knot',h=90)
# shot from dark bg
A=np.array(Image.open(b+'shots6_v1.png').convert('RGB')).astype(float)[20:480,100:420]
d=np.clip((A-np.array([2,10,50.])).max(axis=2)/200,0,1)
save(Image.fromarray(np.dstack([A.clip(0,255),d*255]).astype('uint8'),'RGBA'),'orb',h=90)
for n,f in [('road1','road_tile_yellowturban_v1'),('road2','road_tile_sishui_v1'),('gate','bg_sishuiguan_gate_v1')]:
    im=Image.open(b+f+'.png').convert('RGB'); im=im.resize((540,int(im.height*540/im.width)),Image.LANCZOS); im.save(o+n+'.jpg',quality=85)
from PIL import ImageDraw
im=Image.open(b+'road_tile_sishui_v1.png').convert('RGB'); d=ImageDraw.Draw(im)
for x0,y0,x1,y1,side in [(12,218,140,376,'L'),(12,1104,140,1259,'L'),(834,708,941,860,'R')]:
    if side=='L': d.rectangle([x0,y0,87,y1],fill=(255,200,94)); d.rectangle([88,y0,90,y1],fill=(70,35,2)); d.rectangle([91,y0,x1,y1],fill=(250,171,52))
    else: d.rectangle([x0,y0,849,y1],fill=(250,171,52)); d.rectangle([850,y0,852,y1],fill=(150,88,30)); d.rectangle([853,y0,x1,y1],fill=(253,195,84))
im.resize((540,int(im.height*540/im.width)),Image.LANCZOS).save(o+'road2.jpg',quality=85)
BH=S('boss_huaxiong_lubu_v1'); save(BH[0],'boss2',w=300); save(BH[1],'lubu',w=300)
# gate: purple enemy flags -> dark red
hsv=np.array(Image.open(o+'gate.jpg').convert('HSV')).astype(int)
h=hsv[...,0];m=(h>170)&(h<225)&(hsv[...,1]>60)
hsv[...,0]=np.where(m,0,h); hsv[...,1]=np.where(m,np.minimum(255,hsv[...,1]+20),hsv[...,1])
Image.fromarray(hsv.astype('uint8'),'HSV').convert('RGB').save(o+'gate.jpg',quality=85)
# v0.5: 장수 6명 뒷모습 + 장풍 6종
G6=S('generals6_riding_back_v3')
for n,i in [('g_zf',1),('g_zl',2),('g_xh',3),('g_sc',4),('g_tsc',5)]: save(G6[i],n,h=240)
A=np.array(Image.open(b+'shots6_v1.png').convert('RGB')).astype(float)
for k in range(6):
    r,c=divmod(k,3); cell=A[r*512:(r+1)*512, c*512:(c+1)*512]
    bg=np.median(cell[:20,:20].reshape(-1,3),axis=0); d=np.clip(((cell-bg).max(axis=2)-25)/180,0,1)
    im=Image.fromarray(np.dstack([cell.clip(0,255),d*255]).astype('uint8'),'RGBA'); bb=im.getbbox(); im=im.crop(bb)
    save(im,f'sh{k}',h=90)
# 부장 4명 (달리기 2 + 공격 1, 대기 1)
for key,f in [('aj','yuejin'),('cd','chendao'),('zh','caohong'),('df','dingfeng')]:
    B=S('bujang_'+f+'_v1')
    for k in range(4): save(B[k],f'bj_{key}{k}',h=180)
# v0.7: 관문은 성벽 띠만 잘라 아래를 흐리게(길이 계속 흐르게)
gi=Image.open(o+'gate.jpg').convert('RGBA'); W2,H2=gi.size; cut=int(H2*0.27)
band=gi.crop((0,0,W2,cut)); al=np.array(band.split()[3]).astype(float)
f=40
for yy in range(cut-f,cut): al[yy,:]=255*(cut-yy)/f
band.putalpha(Image.fromarray(al.astype('uint8'))); band.save(o+'gateband.png',optimize=True)
# v0.8: 관우 새 그림, 무쌍 새 그림, 정면 6명, 대장기
GV=S('guanyu_ride_back_v5'); [save(GV[i],f'gy{i}',h=240) for i in range(3)]
MV=S('guanyu_musou_v3'); [save(MV[i],f'mu{i}',h=360) for i in range(3)]
FR=S('generals6_front_v1')
for n,(a,b2) in {'gy':(0,1),'zf':(2,3),'zl':(5,4),'xh':(8,6),'sc':(9,7),'tsc':(10,11)}.items():
    save(FR[a],f'f_{n}0',h=200); save(FR[b2],f'f_{n}1',h=200)
FL=S('boss_flags_v1')
for n,i in [('flagY_fly',0),('flagY',1),('flagR_fly',4),('flagR',5)]:
    save(FL[i],n,h=240)
# v1.0: 새 길 배경(입체감) — 이음매 섞기
def seamless(path,outn,k=80):
    a=np.asarray(Image.open(path).convert('RGB')).astype(float); H=a.shape[0]
    w=np.linspace(0,1,k)[:,None,None]
    top=a[H-k:H]*(1-w)+a[0:k]*w
    out=np.concatenate([top,a[k:H-k]],0)
    im=Image.fromarray(out.clip(0,255).astype('uint8')); im=im.resize((540,int(im.height*540/im.width)),Image.LANCZOS); im.save(o+outn+'.jpg',quality=85)
seamless(b+'road_tile_yellowturban_v2.png','road1'); seamless(b+'road_tile_sishui_v2.png','road2')
# ===== v1.1 일괄 =====
G5=S('generals5_run_back_v1')
for r,n in enumerate(['g_zf','g_zl','g_xh','g_sc','g_tsc']):
    for k in range(3): save(G5[r*3+k],f'{n}{k}',h=240)
HS=S('huatuo_solo_v1'); [save(HS[i],f'hua_{n}',h=300) for i,n in enumerate(['needle','herb','wave'])]
save(S('guanyu_lookback_v1')[0],'gy_look',h=300)
BF=S('bujang5_front_v1')
for n,i in [('zc0',0),('zc1',1),('aj0',9),('aj1',2),('cd0',3),('cd1',4),('zh0',5),('zh1',6),('df0',7),('df1',8)]: save(BF[i],'bf_'+n,h=200)
CB=S('catapult_bigstone_v1')
for n,i in [('bigstone',0),('rock0',3),('rock1',4),('rock2',5)]: save(CB[i],n,w=220)
LB=S('lubu_attack_v1')
for n,i in [('lubu_up',0),('lubu_hit',1),('lubu_wave',4),('crack',5)]: save(LB[i],n,w=420 if n=='lubu_wave' else 300)
GS=S('gate_states_v1')
for n,i in [('gate_c',0),('gate_o',1),('gate_b',2)]: save(GS[i],n,w=540)
def unwhite(src,box,name,h):
    a=np.array(Image.open(b+src).convert('RGB').crop(box)).astype(float)
    al=1-a.min(axis=2)/255.0; al=np.clip((al-0.04)/0.96,0,1)
    c=np.where(al[...,None]>0.01,(a-(1-al[...,None])*255)/np.maximum(al[...,None],0.01),0)
    im=Image.fromarray(np.dstack([c.clip(0,255),al*255]).astype('uint8'),'RGBA'); im=im.crop(im.getbbox()); save(im,name,h=h)
unwhite('fx_arrowrain_v1.png',(0,0,660,880),'fx_arrowfan',300)
unwhite('fx_arrowrain_v1.png',(640,0,1520,880),'fx_arrowrain',360)
unwhite('fx_arrowrain_v1.png',(1540,0,1780,880),'fx_arrow',120)
unwhite('special_fx5_v1.png',(40,0,410,505),'fx_zf',400)
unwhite('special_fx5_v1.png',(420,0,990,505),'fx_zl',360)
unwhite('special_fx5_v1.png',(960,100,1536,505),'fx_xh',300)
unwhite('special_fx5_v1.png',(140,500,690,1024),'fx_sc',300)

# ---- v1.2: 피클 033 편성 화면 조각 (2배 해상도로 줄여 저장) ----
def prep_033():
    from PIL import Image
    S='art/pickle/samguk-ui-033/';O='game/samguk/a/'
    Image.open(S+'select_tabs_frame@2x.png').convert('RGB').save(O+'ui_sel2_frame.jpg',quality=86)
    for n in ['wei','shu','wu']:
        for s in ['','_active']:
            Image.open(S+f'tab_{n}{s}.png').resize((272,124),Image.LANCZOS).save(O+f'ui_tab_{n}{s}.png',optimize=True)
    Image.open(S+'general_big_card.png').save(O+'ui_bigcard.png',optimize=True)
    for n in ['arrow_left','arrow_right']:Image.open(S+n+'.png').resize((160,160),Image.LANCZOS).save(O+'ui_'+n+'.png',optimize=True)
    for n in ['dot_empty','dot_filled']:Image.open(S+n+'.png').resize((32,32),Image.LANCZOS).save(O+'ui_'+n+'.png',optimize=True)
if __name__=='__main__' and 'v12' in __import__('sys').argv: prep_033()
