h=open('index.html',encoding='utf8').read();a=open('app.js',encoding='utf8').read()
def rh(x,y):
    global h
    assert x in h,x
    h=h.replace(x,y,1)
def ra(x,y):
    global a
    assert x in a,x
    a=a.replace(x,y,1)
rh("<title>ศูนย์ควบคุมอาคาร · ห้อง ผอ. — โรงเรียนตัวอย่าง (DEMO)</title>","<title>ศูนย์ควบคุมอาคาร · ห้อง ผอ. — โรงเรียนเทศบาล 1 บ้านท่าตะเภา (DEMO)</title>")
rh("<h1>โรงเรียนตัวอย่าง<small>COMMAND CENTER · ห้อง ผอ.</small></h1>","<h1>โรงเรียนเทศบาล 1 บ้านท่าตะเภา<small>จ.ชุมพร · COMMAND CENTER · ห้อง ผอ. (ชั้น 2)</small></h1>")
rh("ห้องเรียน = กล้อง Fisheye 360° · AI นับคนในพื้นที่","49 กล้อง: Fisheye 360° ×33 · มุมกว้าง 180° ×16 · AI นับคนในพื้นที่")
# floors/rooms: director room on floor 2
ra("rooms:['ห้อง ผอ./ธุรการ','ห้องประชุม'","rooms:['ห้องธุรการ/การเงิน','ห้องประชุม'")
ra("'ห้องวิทยาศาสตร์','ห้องพักครู']","'ห้องวิทยาศาสตร์','ห้อง ผอ./พักครู']")
ra("1:{top:['ห้อง ผอ.','ธุรการ',","1:{top:['ห้องธุรการ','การเงิน',")
ra("bot:['ห้องพักครู','ห้อง 2/4','ห้อง 2/5','ห้องเก็บของ']","bot:['ห้อง ผอ.','ห้อง 2/4','ห้อง 2/5','ห้องพักครู']")
# extra cams
ra("const ZONES=[","""(function(){
  const FE=[[105,'ห้อง 1/2','f1',.8],[106,'ห้อง 1/3','f1',.7],[107,'ห้องพยาบาล','f1',.12],[108,'ห้องประชุม','f1',.25],[109,'ศูนย์การเรียนรู้','f1',.35],
   [205,'ห้อง 2/3','f2',.9],[206,'ห้อง 2/4','f2',.75],[207,'ห้อง 2/5','f2',.6],[208,'ห้อง ผอ.','f2',.08],[209,'ห้องพักครู','f2',.3],[210,'ห้องวิทยาศาสตร์ 2','f2',.5],
   [304,'ห้อง 3/2','f3',.85],[305,'ห้อง 3/3','f3',.7],[306,'ห้อง 3/4','f3',.65],[307,'ห้อง 3/5','f3',.55],[308,'ห้องภาษา','f3',.45],[309,'ห้อง Maker','f3',.3],[310,'ห้องคอมพิวเตอร์ 2','f3',.5],
   [404,'ห้อง 4/2','f4',.85],[405,'ห้อง 4/3','f4',.7],[406,'ห้อง 4/4','f4',.6],[407,'ห้องศิลปะ','f4',.4],[408,'ห้องประชุมใหญ่','f4',.15],[409,'ห้องนาฏศิลป์','f4',.3],
   [503,'ห้องครัวโรงอาหาร','cn',.2]];
  FE.forEach(([n,name,z,keep],i)=>CAMS.push({id:'CAM-'+n,n:name,z,fe:(i%7)+1,keep}));
  CAMS.push({id:'CAM-110',n:'บันได A',z:'f1',img:'corridor',flip:1,zoom:1.4,cx:.6,cy:.55},{id:'CAM-111',n:'ทางเดิน ชั้น 1 ปีกขวา',z:'f1',img:'corridor',flip:1,zoom:1.2,cx:.4,cy:.6},
   {id:'CAM-212',n:'บันได B',z:'f2',img:'corridor',zoom:1.5,cx:.55,cy:.55},{id:'CAM-411',n:'ทางเดิน ชั้น 4 ปีกขวา',z:'f4',img:'corridor',flip:1,zoom:1.25,cx:.45,cy:.6},{id:'CAM-504',n:'ประตูโรงอาหาร',z:'cn',img:'entrance',flip:1});
  const zo={f1:1,f2:2,f3:3,f4:4,cn:5,out:6};CAMS.sort((p,q)=>zo[p.z]-zo[q.z]||p.id.localeCompare(q.id));
})();
const ZONES=[""")
# keep filter
ra("function computeGeo(c){","""const keepOK=(c,i)=>!c.keep||c.keep>=1||(((i+1)*2654435761+(+c.id.slice(4))*40503)>>>0)%100<c.keep*100;
function computeGeo(c){""")
ra("if(A>0&&a/A>.6)c.geo.push({i,t,x:cx1,y:cy1,w:cx2-cx1,h:cy2-cy1,s});});\n  c.key","if(A>0&&a/A>.6&&keepOK(c,i))c.geo.push({i,t,x:cx1,y:cy1,w:cx2-cx1,h:cy2-cy1,s});});\n  c.key")
ra("c.fishGeo=(window.DET[c.cntKey]||[]).map((b,i)=>i)","c.fishGeo=(window.DET[c.cntKey]||[]).map((b,i)=>i).filter(i=>keepOK(c,i))")
ra(".filter(b=>!hid[c.cntKey].has(b.i)):c.geo",".filter(b=>keepOK(c,b.i)&&!hid[c.cntKey].has(b.i)):c.geo")
ra("c.fe?(c.id==='CAM-301'?{min:5,max:24,zmax:6}:{min:5,max:32,zmax:12})","c.fe?(c.id==='CAM-301'?{min:5,max:24,zmax:6}:{min:(c.keep||1)>=.5?5:0,max:32,zmax:12})")
ra("(c.fe?' 360°':'')","(c.fe?' 360°':' 180°')")
ra("(c.fe?' · 360° Fisheye':'')","(c.fe?' · 360° Fisheye':' · 180°')")
open('index.html','w',encoding='utf8').write(h);open('app.js','w',encoding='utf8').write(a)
