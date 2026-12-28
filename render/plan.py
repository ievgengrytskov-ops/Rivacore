import cv2,numpy as np
im=cv2.imread('src/assets/photos/dam-aerial.jpg'); H,W=im.shape[:2]; print(W,H)
g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY); s=2
base=cv2.resize(im,(2400,int(2400*H/W)),interpolation=cv2.INTER_AREA); h,w=base.shape[:2]
f=base.copy()
for _ in range(4): f=cv2.bilateralFilter(f,9,40,9)
L=cv2.cvtColor(f,cv2.COLOR_BGR2LAB)[...,0]
paper=np.full((h*s//2,w*s//2,3),(248,248,245),np.uint8); out=paper.copy()
# survey grid
for x in range(0,w,120): cv2.line(out,(x,0),(x,h),(225,222,213),1,cv2.LINE_AA)
for y in range(0,h,120): cv2.line(out,(0,y),(w,y),(225,222,213),1,cv2.LINE_AA)
# tone isolines, drawn like contours
sm=cv2.GaussianBlur(L,(0,0),9)
for i,t in enumerate(range(20,240,9)):
    c,_=cv2.findContours((sm>t).astype(np.uint8),cv2.RETR_LIST,cv2.CHAIN_APPROX_NONE)
    for k in c:
        if len(k)<140: continue
        p=k[:,0,:].astype(np.float32); n=len(p); q=np.stack([np.convolve(np.r_[p[-7:,j],p[:,j],p[:7,j]],np.ones(15)/15,'valid') for j in(0,1)],1); 
        edge=(p[:,0]<3)|(p[:,0]>w-4)|(p[:,1]<3)|(p[:,1]>h-4)
        seg=[];
        for a,e in zip(q,edge):
            if e:
                if len(seg)>20: cv2.polylines(out,[np.int32(np.array(seg)*8)],False,(150,112,66) if i%5==0 else (190,170,146),2 if i%5==0 else 1,cv2.LINE_AA,3)
                seg=[]
            else: seg.append(a)
        if len(seg)>20: cv2.polylines(out,[np.int32(np.array(seg)*8)],False,(150,112,66) if i%5==0 else (190,170,146),2 if i%5==0 else 1,cv2.LINE_AA,3)
# hard edges as ink linework
e=cv2.Canny(cv2.GaussianBlur(L,(0,0),1.6),38,95); n,lab,st,_=cv2.connectedComponentsWithStats(e,connectivity=8); keep=np.isin(lab,np.where(st[:,4]>70)[0][1:]).astype(np.uint8)*255
a=cv2.GaussianBlur(keep,(0,0),.75).astype(np.float32)/255*1.7; a=np.clip(a,0,1)[...,None]; out=(out*(1-a)+np.array((66,46,30),np.float32)*a).astype(np.uint8)
cv2.imwrite('src/assets/photos/dam-plan.png',out); cv2.imwrite('reports/plan.jpg',np.vstack([cv2.resize(base,(1400,int(1400*h/w))),cv2.resize(out,(1400,int(1400*h/w)),interpolation=cv2.INTER_AREA)]),[1,88])

# Night version for the dark theme of design 1: the same lines, light on blueprint blue.
import cv2 as _cv, numpy as _np
_im = _cv.imread('src/assets/photos/dam-plan.png').astype('f4'); _bg = _np.median(_im.reshape(-1, 3), 0)
_t = _np.clip((_bg.mean() - _im.mean(2)) / (_bg.mean() - 60), 0, 1)[..., None] ** .8
_out = _np.array([0x37, 0x25, 0x0e], 'f4') * (1 - _t) + _np.array([0xf2, 0xde, 0xbd], 'f4') * _t
_cv.imwrite('src/assets/photos/dam-plan-dark.png', (_np.round(_out / 4) * 4).clip(0, 255).astype('uint8'), [_cv.IMWRITE_PNG_COMPRESSION, 9])
