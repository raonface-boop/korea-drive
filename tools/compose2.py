import sys; sys.path.insert(0,'/home/claude/comp')
from cut import sprites
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np, glob
b='/home/claude/korea-drive/art/gpt/samguk-run/'
def pick(lst,x,y): return min(lst,key=lambda t:abs(t[0]-x)+abs(t[1]-y))[2]
G=sprites(b+'generals6_riding_back_v2.png'); T=sprites(b+'yellowturban6_v1.png'); I=sprites(b+'items12_v1.png')
guan=pick(G,166,11); solA=pick(T,186,44); solB=pick(T,608,85); flag=pick(T,1082,3); dengmao=pick(T,110,455)
coin=pick(I,31,26); gourd=pick(I,748,18); ox=pick(I,1097,53)
# shot sprite from dark bg
S=np.array(Image.open(b+'shots6_v1.png').convert('RGB')).astype(float)[20:480,100:420]
bgc=np.array([2,10,50.]); diff=np.clip((S-bgc).max(axis=2)/200,0,1)
shot=np.dstack([S.clip(0,255),diff*255]).astype('uint8'); shot=Image.fromarray(shot,'RGBA')
f=glob.glob('/usr/share/fonts/**/*CJK*Bold*',recursive=True) or glob.glob('/usr/share/fonts/**/*CJK*',recursive=True)
sm=ImageFont.truetype(f[0],34)
def halo(im):
    a=im.split()[3]; g=a.filter(ImageFilter.MaxFilter(15)).filter(ImageFilter.GaussianBlur(6))
    w=Image.new('RGBA',im.size,(255,255,255,0)); w.putalpha(g.point(lambda v:min(255,v*1.3)))
    pad=Image.new('RGBA',(im.width,im.height),(0,0,0,0)); pad.alpha_composite(w); pad.alpha_composite(im); return pad
def make(mode,out):
    bg=Image.open(b+'bg_yellowturban_v1.png').convert('RGBA'); W,H=bg.size
    if mode=='3d':
        # perspective: top edge shrinks to 62% width, plus sky band
        k=0.62; topw=W*k; off=(W-topw)/2
        # map output quad -> input rect (PIL needs coeffs from output to input)
        import numpy.linalg as la
        src=[(0,0),(W,0),(W,H),(0,H)]; dst=[(off,0),(W-off,0),(W,H),(0,H)]
        A=[];B=[]
        for (x,y),(u,v) in zip(dst,src):
            A.append([x,y,1,0,0,0,-u*x,-u*y]);B.append(u)
            A.append([0,0,0,x,y,1,-v*x,-v*y]);B.append(v)
        c=la.solve(np.array(A),np.array(B))
        big=bg.resize((int(W*1.7),H)); # widen so sides fill
        bg2=bg.transform((W,H),Image.PERSPECTIVE,tuple(c),Image.BICUBIC)
        # fill transparent corners with grass color
        base=Image.new('RGBA',(W,H),(120,200,70,255)); base.alpha_composite(bg2); bg=base
        def X(x,y): # map flat x at y to perspective
            t=y/H; scale=k+(1-k)*t; return W/2+(x-W/2)*scale
        def S(y): return 0.62+0.38*(y/H)
    else:
        X=lambda x,y:x; S=lambda y:1.0
    road_l,road_r=105,835; lane=(road_r-road_l)/5; lx=[road_l+lane*(i+.5) for i in range(5)]
    def put(im,cx,bottom,h):
        h=h*S(bottom); r=h/im.height; im2=im.resize((max(1,int(im.width*r)),max(1,int(h))),Image.LANCZOS)
        bg.alpha_composite(im2,(int(X(cx,bottom)-im2.width/2),int(bottom-im2.height)))
    d=ImageDraw.Draw(bg)
    # catapult stone shadow warning on lane 4 at y=1150
    sx=X(lx[3],1150); r=60*S(1150)
    sh=Image.new('RGBA',(W,H),(0,0,0,0)); sd=ImageDraw.Draw(sh)
    sd.ellipse([sx-r,1150-r*.45,sx+r,1150+r*.45],fill=(40,20,0,110)); sd.ellipse([sx-r*.55,1150-r*.25,sx+r*.55,1150+r*.25],fill=(40,20,0,90))
    bg.alpha_composite(sh.filter(ImageFilter.GaussianBlur(3)))
    put(dengmao,lx[1],430,230)
    row=[solA,solB,flag,solA,solB]
    for i,s in enumerate(row): put(s,lx[i],800,170 if s is not flag else 190)
    for im,x,y,h in [(coin,lx[0],1010,62),(coin,lx[0]+45,1065,62),(gourd,lx[4],1050,90),(ox,lx[3]-20,1330,84)]:
        put(halo(im),x,y,h*1.15)
    for kk in range(4):
        y=1270-kk*120; put(shot,lx[2],y,95)
    put(guan,lx[2],1560,330)
    d=ImageDraw.Draw(bg)
    d.rounded_rectangle([12,12,W-12,92],radius=18,fill=(20,30,60,210))
    d.text((30,52),'00:42',font=sm,fill='white',anchor='lm'); d.text((W/2,52),'1.2리',font=sm,fill='white',anchor='mm'); d.text((W-30,52),'01580',font=sm,fill='white',anchor='rm')
    for kk in range(5):
        y=380+kk*62; d.rounded_rectangle([W-58,y,W-20,y+52],radius=8,fill=(240,190,40,255) if kk>=2 else (60,60,70,200),outline=(30,30,30,255),width=3)
    bg.convert('RGB').save(out,quality=88)
make('flat','/home/claude/comp/mock_flat_v2.jpg'); make('3d','/home/claude/comp/mock_3d_v2.jpg')
a=Image.open('/home/claude/comp/mock_flat_v2.jpg'); c=Image.open('/home/claude/comp/mock_3d_v2.jpg')
B=Image.new('RGB',(a.width*2+60,a.height+90),'white'); B.paste(a,(20,80)); B.paste(c,(a.width+40,80))
dd=ImageDraw.Draw(B); fnt=ImageFont.truetype(f[0],50); dd.text((20,15),'A. 평면 (위에서 내려다봄)',font=fnt,fill='black'); dd.text((a.width+40,15),'B. 가짜 3D (멀수록 좁아짐)',font=fnt,fill='black')
B.save('/home/claude/comp/view_compare.jpg',quality=85)
