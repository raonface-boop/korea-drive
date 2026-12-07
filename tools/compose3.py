import sys; sys.path.insert(0,'/home/claude/korea-drive/tools')
from cut import sprites
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np, glob
b='/home/claude/korea-drive/art/gpt/samguk-run/'
UI=sprites(b+'ui_hud_v1.png'); YT=sprites(b+'yellowturban_elite_v1.png')
GU=sprites(b+'guanyu_ride_back_v4.png'); ZC=sprites(b+'zhoucang_back_v1.png')
PR=sprites(b+'props_catapult_fx_v1.png'); IT=sprites(b+'items12_v1.png')
S=np.array(Image.open(b+'shots6_v1.png').convert('RGB')).astype(float)[20:480,100:420]
bgc=np.array([2,10,50.]); diff=np.clip((S-bgc).max(axis=2)/200,0,1)
shot=Image.fromarray(np.dstack([S.clip(0,255),diff*255]).astype('uint8'),'RGBA')
F=glob.glob('/usr/share/fonts/**/*CJK*Bold*',recursive=True)[0]
def font(n): return ImageFont.truetype(F,n)
def halo(im):
    q=Image.new('RGBA',(im.width+30,im.height+30),(0,0,0,0)); q.alpha_composite(im,(15,15)); im=q
    a=im.split()[3]; g=a.filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(6))
    w=Image.new('RGBA',im.size,(255,255,255,0)); w.putalpha(g.point(lambda v:min(255,v*1.3)))
    p=Image.new('RGBA',im.size,(0,0,0,0)); p.alpha_composite(w); p.alpha_composite(im); return p
def sc(im,w): return im.resize((int(w),int(im.height*w/im.width)),Image.LANCZOS)
road=Image.open(b+'road_tile_sishui_v1.png').convert('RGBA'); W,H=road.size
C=road.copy(); d=ImageDraw.Draw(C,'RGBA')
for x0,y0,x1,y1,side in [(12,218,140,376,'L'),(12,1104,140,1259,'L'),(834,708,941,860,'R')]:
    if side=='L':
        d.rectangle([x0,y0,87,y1],fill=(255,200,94)); d.rectangle([88,y0,90,y1],fill=(70,35,2)); d.rectangle([91,y0,x1,y1],fill=(250,171,52))
    else:
        d.rectangle([x0,y0,849,y1],fill=(250,171,52)); d.rectangle([850,y0,852,y1],fill=(150,88,30)); d.rectangle([853,y0,x1,y1],fill=(253,195,84))
# subtle wheel ruts / pebbles so scrolling reads
rng=np.random.default_rng(3)
for _ in range(140):
    x=rng.integers(100,840); y=rng.integers(0,H); r=rng.integers(2,5)
    d.ellipse([x-r,y-r,x+r,y+r],fill=(170,110,40,70))
for lx in (242,394,546,698): # faint lane guides
    for y in range(0,H,60): d.line([lx,y,lx,y+28],fill=(255,240,200,60),width=3)
L=[166,318,470,622,774]
def put(im,cx,bottom,w,shadow=True):
    im=sc(im,w)
    if shadow:
        d.ellipse([cx-w*.38,bottom-12,cx+w*.38,bottom+10],fill=(90,50,10,70))
    C.alpha_composite(im,(int(cx-im.width/2),int(bottom-im.height)))
# catapult far back on right verge
cat=sc(PR[0][2],250); C.alpha_composite(cat,(W-150,170)); C.alpha_composite(cat.transpose(Image.FLIP_LEFT_RIGHT),(-100,560))
# enemy formation
row=[YT[0][2],YT[0][2],YT[7][2],YT[0][2],YT[0][2]]
for cx,im in zip(L,row): put(im,cx,470,118)
put(YT[2][2],L[1],760,150); put(YT[5][2],L[3],740,130)
# kill burst + coin drop in lane 5
put(PR[9][2],L[4]+10,640,120,False)
put(halo(sc(IT[0][2],100)),L[4],730,120,False)
put(halo(sc(IT[2][2],95)),L[3],1010,115,False)
# stone shadow: vertical ellipse in lane 2, stone falling above
sh=Image.new('RGBA',(W,H),(0,0,0,0)); sd=ImageDraw.Draw(sh)
for lane,cy,hh,al in [(0,1250,300,130),(1,1010,230,90),(4,930,190,65)]:
    cx=L[lane]; sd.ellipse([cx-62,cy-hh/2,cx+62,cy+hh/2],fill=(60,30,10,al)); sd.ellipse([cx-40,cy-hh/3,cx+40,cy+hh/3],fill=(40,20,5,int(al*.7)))
C.alpha_composite(sh.filter(ImageFilter.GaussianBlur(5)))
for lane,y,w in [(0,1010,150),(1,820,125),(4,770,110)]:
    st=sc(PR[5][2],w); C.alpha_composite(st,(int(L[lane]-w*.55),y))
# shots
for y in (1080,900,720): C.alpha_composite(sc(shot,64),(L[2]-32,y))
# player + 부장
put(GU[0][2],L[2],1560,175); put(ZC[1][2],L[3]+20,1540,92)
# HUD
top=sc(UI[0][2],600); C.alpha_composite(top,(178,18))
d.text((178+300,18+top.height/2),'2.4리   12,350',font=font(40),fill=(80,40,10),anchor='mm')
fr=sc(UI[2][2],140); C.alpha_composite(fr,(22,10))
face=sc(GU[0][2],70); C.alpha_composite(face,(22+70-35,10+30))
pz=sc(UI[3][2],92); C.alpha_composite(pz,(W-112,22))
full=sc(UI[5][2],360); emp=sc(UI[4][2],360); g=emp.copy(); g.paste(full.crop((0,0,int(360*.6),full.height)),(0,0)); C.alpha_composite(g,(178,18+top.height+4))
cb=sc(UI[1][2],250); C.alpha_composite(cb,(W-270,18+top.height+6))
d.text((W-270+165,18+top.height+6+cb.height/2),'1,284',font=font(30),fill=(80,40,10),anchor='mm')
kn=sc(UI[6][2],150); C.alpha_composite(kn,(22,160))
C.convert('RGB').save('/home/claude/korea-drive/docs/claude/samguk-test-screen-v2.jpg',quality=88)
