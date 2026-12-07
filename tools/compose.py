import sys; sys.path.insert(0,'/home/claude/comp')
from cut import sprites
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import glob
b='/home/claude/korea-drive/art/gpt/samguk-run/'
def pick(lst,x,y):
    return min(lst,key=lambda t:abs(t[0]-x)+abs(t[1]-y))[2]
G=sprites(b+'generals6_riding_back_v2.png'); T=sprites(b+'yellowturban6_v1.png'); I=sprites(b+'items12_v1.png')
guan=pick(G,166,11); solA=pick(T,186,44); solB=pick(T,608,85); flag=pick(T,1082,3); dengmao=pick(T,110,455)
coin=pick(I,31,26); gourd=pick(I,748,18); ox=pick(I,1097,53)
bg=Image.open(b+'bg_yellowturban_v1.png').convert('RGBA'); W,H=bg.size
def put(im,cx,bottom,h):
    r=h/im.height; im2=im.resize((int(im.width*r),int(h)),Image.LANCZOS)
    bg.alpha_composite(im2,(int(cx-im2.width/2),int(bottom-im2.height)))
road_l,road_r=105,835; lane=(road_r-road_l)/5
lx=[road_l+lane*(i+.5) for i in range(5)]
d=ImageDraw.Draw(bg)
# catapult warning lane 4
x=lx[3]
for y in range(240,1500,40): d.line([(x,y),(x,y+22)],fill=(139,63,232,230),width=8)
f=glob.glob('/usr/share/fonts/**/*CJK*Bold*',recursive=True) or glob.glob('/usr/share/fonts/**/*CJK*',recursive=True)
big=ImageFont.truetype(f[0],70); sm=ImageFont.truetype(f[0],34)
d.ellipse([x-42,190,x+42,274],fill=(139,63,232,255)); d.text((x,232),'!',font=big,fill='white',anchor='mm')
# C급 장수 far
put(dengmao,lx[1],430,230)
# soldier row with flag bearer middle
row=[solA,solB,flag,solA,solB]
for i,s in enumerate(row): put(s,lx[i],800,170 if s is not flag else 190)
# items
put(coin,lx[0],1010,60); put(coin,lx[0]+40,1060,60); put(gourd,lx[4],1050,85); put(ox,lx[3]-10,1180,80)
# bullets
for k in range(6):
    y=1260-k*80; d.ellipse([lx[2]-17,y-17,lx[2]+17,y+17],fill=(90,230,90,255),outline=(20,120,20,255),width=4)
put(guan,lx[2],1560,330)
# HUD
d.rounded_rectangle([12,12,W-12,92],radius=18,fill=(20,30,60,210))
d.text((30,52),'00:42',font=sm,fill='white',anchor='lm'); d.text((W/2,52),'1.2리',font=sm,fill='white',anchor='mm'); d.text((W-30,52),'01580',font=sm,fill='white',anchor='rm')
for k in range(5):
    y=380+k*62; d.rounded_rectangle([W-58,y,W-20,y+52],radius=8,fill=(240,190,40,255) if k>=2 else (60,60,70,200),outline=(30,30,30,255),width=3)
bg.convert('RGB').save('/home/claude/comp/mock_composite.jpg',quality=88)
