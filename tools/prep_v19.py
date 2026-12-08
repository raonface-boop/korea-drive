# v1.10: 새 부장 4명(관평 gp·조진 jj·장흠 jh·한당 hd), 사신 4, 질주 바람 2, 화면 팻말, 보스 불구슬
import sys;sys.path.insert(0,'tools')
from cut import sprites
from PIL import Image
import numpy as np
b='art/gpt/samguk-run/v19/';o='game/samguk/a/'
def save(im,name,h=None,w=None):
    if w: im=im.resize((w,max(1,int(im.height*w/im.width))),Image.LANCZOS)
    elif h: im=im.resize((max(1,int(im.width*h/im.height)),h),Image.LANCZOS)
    im.save(o+name+'.png',optimize=True)
def big(f):s=sprites(b+f);return max(s,key=lambda t:t[2].width*t[2].height)[2]
for k in ['gp','jj','jh','hd']:
    save(big(k+'_stand.png'),f'bf_{k}0',h=200);save(big(k+'_cheer.png'),f'bf_{k}1',h=200)
    save(big(k+'_run1.png'),f'bj_{k}1',h=180);save(big(k+'_run2.png'),f'bj_{k}2',h=180);save(big(k+'_atk.png'),f'bj_{k}3',h=180)
def soft(f,name,h):  # 반투명 기운: 흰 바탕 → 밝기로 투명도
    a=np.array(Image.open(b+f).convert('RGB')).astype(float);al=np.clip((255-a.min(axis=2))/120.0,0,1)
    im=Image.fromarray(np.dstack([a,al*255]).astype('uint8'),'RGBA');im=im.crop(im.getbbox());save(im,name,h=h)
soft('wind1.png','wind0',420);soft('wind2.png','wind1',420)
for s in ['cheongryong','baekho','jujak','hyeonmu']:save(big(f'shin_{s}.png'),'shin_'+s,h=420)
save(big('hud_plank2.png'),'hud_plank',w=480);save(big('hud_gauge.png'),'hud_gauge',h=320);save(big('hud_box.png'),'hud_box',w=96);save(big('hud_plank.png'),'hud_name',w=480)
save(big('boss_fireorb.png'),'orb_fire',w=160);save(big('boss_crackorb.png'),'orb_crack',w=200);save(big('boss_frag.png'),'orb_frag',h=120)
