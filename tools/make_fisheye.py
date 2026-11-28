import numpy as np, cv2, json
src=cv2.imread('tools/fisheye_src.jpg'); S=src.shape[0]
c=S/2; R=S*0.487
# variants: (rotation k*90, mirror)
VARS=[(0,0),(1,0),(2,0),(3,0),(0,1),(1,1),(2,1)]
def variant(rot,mir):
    im=np.rot90(src,rot).copy()
    if mir: im=im[:,::-1].copy()
    return im
def fish(im):
    sq=cv2.resize(im,(720,720),interpolation=cv2.INTER_AREA)
    cv=np.zeros((720,1280,3),np.uint8); cv[:,280:1000]=sq; return cv
def pano(im):
    W,H=1280,360; out=np.zeros((720,1280,3),np.uint8)
    u=np.arange(W)[None,:].repeat(H,0); v=np.arange(H)[:,None].repeat(W,1)
    r=R*(0.96-(0.96-0.07)*v/H)
    for half in range(2):
        th=np.pi*half+ (np.pi*u/W)+np.pi/2
        mx=(c+r*np.cos(th)).astype(np.float32); my=(c+r*np.sin(th)).astype(np.float32)
        out[half*360:(half+1)*360]=cv2.remap(im,mx,my,cv2.INTER_CUBIC)
    out[358:362]=(20,20,20)
    return out
def quad(im):
    TW,TH=640,360; out=np.zeros((720,1280,3),np.uint8)
    alpha=np.radians(52); hf=np.radians(95)
    tx=np.tan(hf/2); ty=tx*TH/TW
    u=(np.arange(TW)[None,:].repeat(TH,0)+.5)/TW*2-1; v=(np.arange(TH)[:,None].repeat(TW,1)+.5)/TH*2-1
    for k in range(4):
        phi=np.radians(45+90*k)
        F=np.array([np.sin(alpha)*np.cos(phi),np.sin(alpha)*np.sin(phi),np.cos(alpha)])
        up=np.array([0,0,-1.0]); U=up-up.dot(F)*F; U/=np.linalg.norm(U)
        Rt=np.cross(U,F); Rt/=np.linalg.norm(Rt)
        d=F[None,None,:]+u[...,None]*tx*Rt[None,None,:]-v[...,None]*ty*U[None,None,:]
        d/=np.linalg.norm(d,axis=2,keepdims=True)
        th=np.arccos(np.clip(d[...,2],-1,1)); ps=np.arctan2(d[...,1],d[...,0])
        r=R*th/(np.pi/2)
        mx=(c+r*np.cos(ps)).astype(np.float32); my=(c+r*np.sin(ps)).astype(np.float32)
        t=cv2.remap(im,mx,my,cv2.INTER_CUBIC)
        ox,oy=(k%2)*TW,(k//2)*TH; out[oy:oy+TH,ox:ox+TW]=t
    out[:,638:642]=(20,20,20); out[358:362,:]=(20,20,20)
    return out
for i,(rot,mir) in enumerate(VARS,1):
    im=variant(rot,mir)
    for nm,f in (('fish',fish),('pano',pano),('quad',quad)):
        cv2.imwrite(f'assets/fe{i}_{nm}.jpg',f(im),[cv2.IMWRITE_JPEG_QUALITY,84])
print('ok')
