import json,re,sys
import numpy as np,cv2
from ultralytics import YOLO
sys.path.insert(0,'tools')
m=YOLO('yolov8s.pt')
txt=open('assets/detections.js').read()
D=json.loads(re.search(r'window.DET=(.*);',txt).group(1))
src=cv2.imread('tools/fisheye_src.jpg')
VARS=[(0,0),(1,0),(2,0),(3,0),(0,1),(1,1),(2,1)]
def raw(img,conf=.2,imgsz=1280):
    r=m.predict(img,conf=conf,imgsz=imgsz,verbose=False)[0]
    return [(*b,s) for b,c,s in zip(r.boxes.xyxy.tolist(),r.boxes.cls.tolist(),r.boxes.conf.tolist()) if m.names[int(c)]=='person' and (b[3]-b[1])>10]
def nms(L,thr=.45):
    if not L:return L
    bx=[[x1,y1,x2-x1,y2-y1] for x1,y1,x2,y2,s in L];sc=[s for *_,s in L]
    k=cv2.dnn.NMSBoxes(bx,sc,.2,thr);return [L[i] for i in np.array(k).flatten()]
def fish_det(im):
    S=im.shape[0];L=[]
    for r in range(4):
        t=np.rot90(im,r).copy()
        for x1,y1,x2,y2,s in raw(t,.25,1024):
            # rotate box back: np.rot90 k=r counter-clockwise; inverse = rot by -r
            pts=[(x1,y1),(x2,y2)]
            out=[]
            for (x,y) in pts:
                for _ in range(r):  # undo one ccw rotation => rotate cw: (x,y)->(S-y... )
                    x,y=S-y,x
                out.append((x,y))
            (a,b),(c,d)=out
            L.append((min(a,c),min(b,d),max(a,c),max(b,d),s))
    return nms(L,.35)
def tiles(im,x0,y0,w,h,tw,th):
    L=[]
    for ox in range(0,w-tw+1,(w-tw)//max(1,(w//tw)*2-2) if w>tw else 1):
        t=im[y0:y0+h,x0+ox:x0+ox+tw]
        for x1,y1,x2,y2,s in raw(t,.22,1280):L.append((x1+x0+ox,y1+y0,x2+x0+ox,y2+y0,s))
        if w==tw:break
    return L
out_dbg={}
for i,(rot,mir) in enumerate(VARS,1):
    im=np.rot90(src,rot).copy()
    if mir: im=im[:,::-1].copy()
    S=im.shape[0]
    fl=fish_det(im);sc=720/S
    D[f'fe{i}_fish']=[['p',round((280+x1*sc)/1280,3),round(y1*sc/720,3),round((x2-x1)*sc/1280,3),round((y2-y1)*sc/720,3),round(s,2)] for x1,y1,x2,y2,s in fl]
    pano=cv2.imread(f'assets/fe{i}_pano.jpg');L=[]
    for hy in (0,360):L+=tiles(pano,0,hy,1280,360,426,360)
    L=nms(L,.35);D[f'fe{i}_pano']=[['p',round(x1/1280,3),round(y1/720,3),round((x2-x1)/1280,3),round((y2-y1)/720,3),round(s,2)] for x1,y1,x2,y2,s in L]
    quad=cv2.imread(f'assets/fe{i}_quad.jpg');L=[]
    for k in range(4):
        ox,oy=(k%2)*640,(k//2)*360
        for x1,y1,x2,y2,s in raw(quad[oy:oy+360,ox:ox+640],.25,1280):L.append((x1+ox,y1+oy,x2+ox,y2+oy,s))
    D[f'fe{i}_quad']=[['p',round(x1/1280,3),round(y1/720,3),round((x2-x1)/1280,3),round((y2-y1)/720,3),round(s,2)] for x1,y1,x2,y2,s in L]
    print(i,len(D[f'fe{i}_fish']),len(D[f'fe{i}_pano']),len(D[f'fe{i}_quad']))
    if i==1:
        for nm in('fish','pano','quad'):
            f=cv2.imread(f'assets/fe{i}_{nm}.jpg')
            for b in D[f'fe{i}_{nm}']:cv2.rectangle(f,(int(b[1]*1280),int(b[2]*720)),(int((b[1]+b[3])*1280),int((b[2]+b[4])*720)),(0,255,0),2)
            cv2.imwrite(f'tools/dbg_fe{i}_{nm}.jpg',f)
open('assets/detections.js','w').write('window.DET='+json.dumps(D,separators=(',',':'))+';')
