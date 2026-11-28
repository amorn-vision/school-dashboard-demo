import json,re,numpy as np,cv2
txt=open('assets/detections.js').read();D=json.loads(re.search(r'window.DET=(.*);',txt).group(1))
W,H=1280,360
for i in range(1,8):
    L=[]
    for t,x,y,w,h,s in D[f'fe{i}_fish']:
        # fish canvas 1280x720: circle square 720 at x=280
        px=x*1280-280+w*640;py=y*720+h*360;sf=np.sqrt(w*1280*h*720)
        S=720;c=S/2;R=S*0.487
        dx,dy=px-c,py-c;r=np.hypot(dx,dy)
        if r<0.14*R or r>0.95*R: continue
        psi=np.arctan2(dy,dx);a=(psi-np.pi/2)%(2*np.pi);half=int(a//np.pi);u=(a-half*np.pi)/np.pi*W
        v=(0.96*R-r)/(0.89*R)*H
        bw=float(np.clip(sf*W/(np.pi*r)*0.55,38,105));bh=float(np.clip(bw*1.05,40,115))
        x1=max(0,u-bw/2);x2=min(W,u+bw/2);y1=max(0,v-bh*0.55);y2=min(H,v+bh*0.45)
        if x2-x1<25:continue
        L.append(['p',round(x1/1280,3),round((half*360+y1)/720,3),round((x2-x1)/1280,3),round((y2-y1)/720,3),s])
    D[f'fe{i}_pano']=L
    if i==1:
        f=cv2.imread('assets/fe1_pano.jpg')
        for b in L:cv2.rectangle(f,(int(b[1]*1280),int(b[2]*720)),(int((b[1]+b[3])*1280),int((b[2]+b[4])*720)),(0,255,0),2)
        cv2.imwrite('tools/dbg_fe1_pano.jpg',f)
    print(i,len(L))
open('assets/detections.js','w').write('window.DET='+json.dumps(D,separators=(',',':'))+';')
