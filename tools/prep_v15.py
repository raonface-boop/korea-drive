# v1.5: GPT 뒤돌아보기 5장, 사나운 여포 2장, 웅장한 성문 3상태, 적토마 아이템
import sys;sys.path.insert(0,'tools')
from cut import sprites
from PIL import Image
b='art/gpt/samguk-run/';o='game/samguk/a/'
def save(im,name,h=None,w=None):
    if w: im=im.resize((w,max(1,int(im.height*w/im.width))),Image.LANCZOS)
    elif h: im=im.resize((max(1,int(im.width*h/im.height)),h),Image.LANCZOS)
    im.save(o+name+'.png',optimize=True);print(name,im.size)
for g in ['zf','tsc','xh','zl','sc']:
    s=sprites(b+f'look_{g}_v1.png');big=max(s,key=lambda t:t[2].width*t[2].height)[2];save(big,'look_'+g,h=360)
s=sorted(sprites(b+'lubu_fierce_v1.png'),key=lambda t:t[0]);s=[t for t in s if t[2].width*t[2].height>100000]
save(s[0][2],'lubu_up',h=440);save(s[1][2],'lubu_hit',h=440)
s=sorted([t for t in sprites(b+'gate_grand_v1.png',minarea=50000)],key=lambda t:t[0])
print('gate parts',[(t[0],t[2].size) for t in s])
names=['gate_c','gate_m','gate_b']
H=max(t[2].height for t in s[:3])
for t,n in zip(s[:3],names):
    im=t[2];c=Image.new('RGBA',(im.width,H),(0,0,0,0));c.paste(im,(0,H-im.height));save(c,n,w=720)
s=sprites(b+'horse_item_icon_v1.png');big=max(s,key=lambda t:t[2].width*t[2].height)[2];save(big,'horse',h=180)
# 성문: 깃발·지붕 사이에 갇힌 흰 하늘 지우기
import numpy as np
from scipy import ndimage
for n in ['gate_c','gate_m','gate_b']:
    a=np.array(Image.open(o+n+'.png').convert('RGBA'));w=(a[...,:3].min(axis=2)>238)&(a[...,3]>0)
    lab,k=ndimage.label(w);sz=ndimage.sum(w,lab,range(1,k+1))
    for i,s in enumerate(sz):
        if s>150:a[...,3][lab==i+1]=0
    Image.fromarray(a).save(o+n+'.png',optimize=True)
# 여포: 팔과 몸 사이에 갇힌 흰 바탕 지우기(눈·이빨 흰자는 작아서 남김)
for n in ['lubu_up','lubu_hit']:
    a=np.array(Image.open(o+n+'.png').convert('RGBA'));w=(a[...,:3].min(axis=2)>240)&(a[...,3]>0)
    lab,k=ndimage.label(w);sz=ndimage.sum(w,lab,range(1,k+1))
    for i,s_ in enumerate(sz):
        if s_>350:a[...,3][lab==i+1]=0
    Image.fromarray(a).save(o+n+'.png',optimize=True)
