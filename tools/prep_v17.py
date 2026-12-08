# v1.7: 질주 뒷모습 6명×2, 화웅·정원지 동작, 한글 붓글씨, 경고 원, 보스 기공탄·에너지파, 적토마 v2, 아이콘, 큰 전신 그림
import sys;sys.path.insert(0,'tools')
from cut import sprites
from PIL import Image
import numpy as np
b='art/gpt/samguk-run/';o='game/samguk/a/'
def save(im,name,h=None,w=None):
    if w: im=im.resize((w,max(1,int(im.height*w/im.width))),Image.LANCZOS)
    elif h: im=im.resize((max(1,int(im.width*h/im.height)),h),Image.LANCZOS)
    im.save(o+name+'.png',optimize=True)
def big(f):s=sprites(b+f);return max(s,key=lambda t:t[2].width*t[2].height)[2]
def unwhite(f,name,h=None,w=None):
    a=np.array(Image.open(b+f).convert('RGB')).astype(float)
    al=1-a.min(axis=2)/255.0; al=np.clip((al-0.05)/0.95,0,1)
    c=np.where(al[...,None]>0.01,(a-(1-al[...,None])*255)/np.maximum(al[...,None],0.01),0)
    im=Image.fromarray(np.dstack([c.clip(0,255),al*255]).astype('uint8'),'RGBA');im=im.crop(im.getbbox());save(im,name,h=h,w=w)
# 질주 2장씩 (가운데 정렬·같은 높이)
pairs={'gy':('dash2_gy_a_v1','dash2_gy_b_v1')}
for g in ['zl','tsc','zf','sc','xh']:pairs[g]=(f'dash3_{g}_x_v1',f'dash3_{g}_y_v1')
for g,(x,y) in pairs.items():
    for i,f in enumerate((x,y)):save(big(f+'.png'),f'dash_{g}{i}',h=340)
# 보스 동작: v2 3장(달리기·걷기) + v1 4번째(공격)
def frames(f,minarea=20000):
    s=sorted([t for t in sprites(b+f,minarea=minarea)],key=lambda t:t[0]);s=[t for t in s if t[2].height>200];return [t[2] for t in s]
hw=frames('boss_hw_motion_v2.png');hw1=frames('boss_hw_motion_v1.png')
cw=frames('boss_cwj_motion_v2.png');cw1=frames('boss_cwj_motion_v1.png')
print('hw',len(hw),len(hw1),'cw',len(cw),len(cw1))
for i,im in enumerate(hw[:3]):save(im,f'hw{i}',h=360)
save(hw1[-1],'hw_atk',h=360)
for i,im in enumerate(cw[:3]):save(im,f'cwj{i}',h=360)
save(cw1[-1],'cwj_atk',h=360)
# 붓글씨(먹)·불꽃
unwhite('brush_ilgito_k_v1.png','br_ilgito',w=900)
unwhite('brush_ilgyeok_v1.png','br_ilgyeok',w=1000)
unwhite('fx_clash_v1.png','fx_clash',w=700)
# 경고 원·기공탄·에너지파·적토마·아이콘·전신
save(big('fx_warn_circle_v2.png'),'warn',w=240)
save(big('fx_boss_orb_v1.png'),'orb_b',w=220)
save(big('fx_boss_beam_v1.png'),'beam',w=180)
save(big('horse_item_v2.png'),'horse',h=180)
for f,n in [('item_mokwoo_v1','ic_mokwoo'),('item_seal_v1','ic_seal'),('item_vault_v1','ic_vault'),('item_gourd_v1','ic_gourd'),('icon_weapon_v1','ic_weapon')]:save(big(f+'.png'),n,w=160)
for g in ['gy','zf','zl','xh','sc','tsc']:save(big(f'full_{g}_v1.png'),'full_'+g,h=520)
# 화웅 공격은 v1 그림체가 달라서 v2의 칼 치켜든 장을 공격 자세로, 불꽃은 칼이 비치지 않게 흰 바탕만 지움
save(hw[1],'hw_atk',h=360)
save(big('fx_clash_v1.png'),'fx_clash',w=700)
