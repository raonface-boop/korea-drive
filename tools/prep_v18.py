# v1.8: 질주 v4(앞다리 수정)·태사자 활, 태사자 달리기, 화웅 공격 v3, 질주 기운, 엽전 3종, 정원지 점프·착지, 지진 파동
import sys;sys.path.insert(0,'tools')
from cut import sprites
from PIL import Image
import numpy as np
from scipy import ndimage
b='art/gpt/samguk-run/';o='game/samguk/a/'
def save(im,name,h=None,w=None):
    if w: im=im.resize((w,max(1,int(im.height*w/im.width))),Image.LANCZOS)
    elif h: im=im.resize((max(1,int(im.width*h/im.height)),h),Image.LANCZOS)
    im.save(o+name+'.png',optimize=True)
def big(f):s=sprites(b+f);return max(s,key=lambda t:t[2].width*t[2].height)[2]
def holes(im,minsz=120):
    a=np.array(im.convert('RGBA'));w=(a[...,:3].min(axis=2)>238)&(a[...,3]>0)
    lab,k=ndimage.label(w);sz=ndimage.sum(w,lab,range(1,k+1))
    for i,s_ in enumerate(sz):
        if s_>minsz:a[...,3][lab==i+1]=0
    return Image.fromarray(a)
for g in ['gy','zf','zl','xh','sc']:
    save(big(f'dash4_{g}_a.png'),f'dash_{g}0',h=340);save(big(f'dash4_{g}_b.png'),f'dash_{g}1',h=340)
save(big('tsc5_1.png'),'dash_tsc0',h=340);save(big('tsc5_6.png'),'dash_tsc1',h=340)
ref=Image.open(o+'g_gy0.png') if __import__('os').path.exists(o+'g_gy0.png') else None
for i,f in enumerate(['tsc5_2','tsc5_3','tsc5_5']):save(big(f+'.png'),f'g_tsc{i}',h=300)
save(big('hw_atk_v3.png'),'hw_atk',h=360)
# 질주 기운: 흰색에 가까워 바탕과 구분이 어려워 밝기→투명도로
a=np.array(Image.open(b+'fx_dash_aura_v1.png').convert('RGB')).astype(float)
al=np.clip((255-a[...,2])/90.0,0,1)  # 노란 기 = 파랑 채널이 낮음
im=Image.fromarray(np.dstack([np.full(al.shape,255),np.full(al.shape,250),np.full(al.shape,235),al*255]).astype('uint8'),'RGBA');im=im.crop(im.getbbox());save(im,'fx_aura',h=360)
save(holes(big('coin_one_v1.png')),'coin',w=110)
save(holes(big('coin_bundle_v1.png')),'coinbag',w=130)
save(big('silver_v1.png'),'silver',w=120)
save(big('cwj_jump_v1.png'),'cwj_jump',h=360);save(big('cwj_land_v1.png'),'cwj_land',h=360)
save(big('fx_quake_v1.png'),'quake',w=300)
