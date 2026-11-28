import json,sys
from ultralytics import YOLO
from PIL import Image, ImageDraw
m=YOLO('yolov8s.pt')
out={}
for n in ['classroom','canteen','corridor','gate','parking','library','entrance']:
    im=Image.open(f'{n}.jpg'); W,H=im.size
    r=m.predict(f'{n}.jpg',conf=0.2,imgsz=1920,verbose=False)[0]
    L=[]
    d=ImageDraw.Draw(im)
    for b,c,s in zip(r.boxes.xyxy.tolist(),r.boxes.cls.tolist(),r.boxes.conf.tolist()):
        cl=m.names[int(c)]
        if cl not in('person','car','motorcycle','truck','bus'): continue
        x1,y1,x2,y2=b
        L.append([cl,round(x1/W,4),round(y1/H,4),round((x2-x1)/W,4),round((y2-y1)/H,4),round(s,2)])
        d.rectangle(b,outline=(0,255,0) if cl=='person' else (255,200,0),width=3)
    out[n]={'size':[W,H],'boxes':L}
    im.save(f'dbg_{n}.jpg')
    print(n,W,H,sum(1 for x in L if x[0]=='person'),'persons',sum(1 for x in L if x[0]!='person'),'veh')
json.dump(out,open('detections.json','w'))
