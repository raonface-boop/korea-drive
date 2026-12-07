import numpy as np
from PIL import Image
from scipy import ndimage
def sprites(path, minarea=4000):
    im=Image.open(path).convert('RGBA'); a=np.array(im)
    rgb=a[...,:3].astype(int)
    white=(rgb.min(axis=2)>235)
    # background = white connected to border
    lab,n=ndimage.label(white)
    border=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}
    bg=np.isin(lab,list(border))
    # also drop light-grey shadows: near-grey low saturation light pixels connected to bg
    a[...,3]=np.where(bg,0,255)
    fg=~bg
    fg=ndimage.binary_closing(fg,iterations=3)
    lab2,n2=ndimage.label(fg)
    objs=ndimage.find_objects(lab2)
    out=[]
    for i,s in enumerate(objs):
        h=s[0].stop-s[0].start;w=s[1].stop-s[1].start
        if h*w<minarea: continue
        out.append((s[1].start,s[0].start,Image.fromarray(a[s])))
    out.sort(key=lambda t:(round(t[1]/200),t[0]))
    return out
