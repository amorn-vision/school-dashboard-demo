(function(){
'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const cssV=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const chartCols=()=>({grid:cssV('--chart-grid')||'#17263e',label:cssV('--chart-label')||'#6f84a6',pv:cssV('--am')||'#fbbf24',ld:cssV('--cy')||'#22d3ee',dn:cssV('--cy')||'#22d3ee',up:cssV('--pu')||'#a78bfa',tr:cssV('--gr')||'#38e8c6'});
const R=(a,b)=>a+Math.random()*(b-a), RI=(a,b)=>Math.floor(R(a,b+1)), pick=a=>a[Math.floor(Math.random()*a.length)];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const fmt=(n,d=0)=>Number(n).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const pad=n=>String(n).padStart(2,'0');
const QS=new URLSearchParams(location.search);

/* ---------- scale stage to window ---------- */
function fit(){const s=Math.min(innerWidth/1920,innerHeight/1080);const st=$('#stage');st.style.transform=`translate(${(innerWidth-1920*s)/2}px,${(innerHeight-1080*s)/2}px) scale(${s})`}
addEventListener('resize',fit);fit();

/* ---------- time (Bangkok) + simulation ---------- */
const bkk=()=>new Date(Date.now()+7*3600e3);
const bkkH=()=>{const d=bkk();return d.getUTCHours()+d.getUTCMinutes()/60+d.getUTCSeconds()/3600};
const T0=Date.now();let simBase=null,simNote='';
(function(){
  const t=QS.get('t');
  if(t&&/^\d{1,2}:\d{2}/.test(t)){const [h,m]=t.split(':').map(Number);simBase=h+m/60;simNote='ตั้งเวลาจำลอง'}
  else{const h=bkkH();if(h<7||h>16.4){simBase=11+10/60;simNote='นอกเวลาเรียน'}}
})();
const simH=()=>simBase==null?bkkH():(simBase+(Date.now()-T0)/3.6e6)%24;
function hms(h){const t=Math.floor(h*3600);return pad(Math.floor(t/3600)%24)+':'+pad(Math.floor(t/60)%60)+':'+pad(t%60)}
const dateISO=()=>{const d=bkk();return d.getUTCFullYear()+'-'+pad(d.getUTCMonth()+1)+'-'+pad(d.getUTCDate())};
if(simBase!=null){const b=$('#simBadge');b.style.display='';b.textContent='⏱ ข้อมูลจำลองเวลา '+hms(simBase).slice(0,5)+' ('+simNote+')'}
function clock(){
  const d=new Date();
  $('#clkT').textContent=d.toLocaleTimeString('th-TH',{timeZone:'Asia/Bangkok',hour12:false});
  $('#clkD').textContent=d.toLocaleDateString('th-TH',{timeZone:'Asia/Bangkok',weekday:'long',day:'numeric',month:'long',year:'numeric'})+' (เวลาไทย)';
  const ts=dateISO()+' '+hms(simH());
  $$('.ts').forEach(e=>e.textContent=ts);
}
setInterval(clock,1000);

/* ---------- SOLAR ---------- */
const PMAX=37, TARIFF=4.5, CO2F=0.5;
const sstep=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
function pvBase(h){const c=Math.pow(Math.max(0,Math.sin(Math.PI*(h-6.2)/11.6)),1.25);const cl=clamp(.9+.07*Math.sin(h*3.1+1)+.05*Math.sin(h*7.7)*.6,.55,1);return PMAX*c*cl}
function ldBase(h){const act=sstep(7,8.5,h)*(1-sstep(16,17.6,h));return Math.max(4,5.2+21*act-3.2*Math.exp(-Math.pow((h-12.1)/.55,2))+1.0*Math.sin(h*3.3)*act)}
let pvNow=0,ldNow=0;
function solarTick(){
  const h=simH();
  pvNow=Math.max(0,pvBase(h)*(1+R(-.035,.035)));ldNow=Math.max(3.8,ldBase(h)*(1+R(-.04,.04)));
  let kwh=0;for(let x=6;x<h;x+=.05)kwh+=pvBase(x)*.05;
  const net=ldNow-pvNow;
  $('#sPv').innerHTML=fmt(pvNow,1)+'<em>kW</em>';$('#sPvS').textContent=fmt(pvNow/PMAX*100,0)+'% ของกำลังพีค '+PMAX+' kW';
  $('#sLd').innerHTML=fmt(ldNow,1)+'<em>kW</em>';$('#sLdS').textContent='PV รับโหลด '+fmt(clamp(pvNow/ldNow*100,0,100),0)+'%';
  const imp=net>=0;$('#sGl').textContent=imp?'นำเข้าจากกริด (Import)':'ส่งออกกริด (Export)';
  const g=$('#sGr');g.className='num '+(imp?'c-rd':'c-gr');g.innerHTML=fmt(Math.abs(net),1)+'<em>kW</em>';$('#sGrS').textContent=imp?'ใช้ไฟจากการไฟฟ้า':'ไฟส่วนเกินขายคืน';
  $('#sKwh').innerHTML=fmt(kwh,0)+'<em>kWh</em>';$('#sKwhS').textContent='เทียบเมื่อวาน '+(kwh>0?'+3%':'—');
  const mon=27*172+kwh, yr=55200+mon;
  $('#sSd').textContent='฿'+fmt(kwh*TARIFF);$('#sSm').textContent='฿'+fmt(mon*TARIFF);$('#sSy').textContent='฿'+fmt(yr*TARIFF);
  $('#sCo').innerHTML='<span class="c-gr">'+fmt(kwh*CO2F,0)+'</span> kg <span style="color:var(--dim)">/</span> <span class="c-gr">'+fmt(yr*CO2F/1000,1)+'</span> ตัน';
  drawSolar(h);
  window.__solarH=h;if(window.Solar3D) Solar3D.setTime(h);
}
function hiDPI(c){const w=c.width/2,h=c.height/2,x=c.getContext('2d');x.setTransform(2,0,0,2,0,0);x.clearRect(0,0,w,h);return {x,w,h}}
function drawSolar(hNow){
  const {x,w,h}=hiDPI($('#cSolar'));const L=40,Rr=8,Tp=8,B=22,pw=w-L-Rr,ph=h-Tp-B,YM=50;
  const X=hh=>L+hh/24*pw,Y=v=>Tp+ph-v/YM*ph;
  const CC=chartCols();x.font='11px "Noto Sans Thai",sans-serif';x.strokeStyle=CC.grid;x.fillStyle=CC.label;x.lineWidth=1;
  for(let v=0;v<=YM;v+=10){x.beginPath();x.moveTo(L,Y(v));x.lineTo(w-Rr,Y(v));x.stroke();x.textAlign='right';x.fillText(v+' kW',L-5,Y(v)+4)}
  x.textAlign='center';for(let t=0;t<=24;t+=3){x.fillText(pad(t)+':00',X(t),h-6)}
  // forecast dashed
  const path=(fn,a,b)=>{x.beginPath();for(let t=a;t<=b+1e-9;t+=.1){const px=X(t),py=Y(fn(t));t===a?x.moveTo(px,py):x.lineTo(px,py)}};
  x.setLineDash([4,4]);x.lineWidth=1.5;x.strokeStyle='rgba(251,191,36,.45)';path(pvBase,hNow,24);x.stroke();
  x.strokeStyle='rgba(34,211,238,.45)';path(ldBase,hNow,24);x.stroke();x.setLineDash([]);
  // actual prod area
  path(pvBase,0,hNow);x.lineTo(X(hNow),Y(0));x.lineTo(X(0),Y(0));x.closePath();
  const gr=x.createLinearGradient(0,Tp,0,Tp+ph);gr.addColorStop(0,'rgba(251,191,36,.65)');gr.addColorStop(1,'rgba(251,191,36,.04)');x.fillStyle=gr;x.fill();
  x.strokeStyle=CC.pv;x.lineWidth=2;path(pvBase,0,hNow);x.stroke();
  x.strokeStyle=CC.ld;x.lineWidth=2;path(ldBase,0,hNow);x.stroke();
  // now
  x.strokeStyle='rgba(255,255,255,.55)';x.setLineDash([2,3]);x.beginPath();x.moveTo(X(hNow),Tp);x.lineTo(X(hNow),Tp+ph);x.stroke();x.setLineDash([]);
  x.fillStyle='#fff';x.beginPath();x.arc(X(hNow),Y(pvNow),3.5,0,7);x.fill();x.fillStyle='#22d3ee';x.beginPath();x.arc(X(hNow),Y(ldNow),3.5,0,7);x.fill();
  x.fillStyle=cssV('--txt')||'#e8f3ff';x.textAlign='center';x.fillText('ตอนนี้ '+hms(hNow).slice(0,5),clamp(X(hNow),60,w-50),Tp+9);
}

/* ---------- NETWORK ---------- */
const NF=[
 {id:1,n:'ชั้น 1',rooms:['โรงอาหาร โซนตะวันตก A','โรงอาหาร โซนตะวันตก B','โรงอาหาร โซนกลาง A','โรงอาหาร โซนกลาง B','โรงอาหาร โซนตะวันออก A','โรงอาหาร โซนตะวันออก B','ห้องครัว']},
 {id:2,n:'ชั้น 2',rooms:['ห้อง ผอ+ธุรการ+เกียรติยศ','ห้องเรียน ป.4–ป.5','ห้องเรียน ป.6–ม.1','กลุ่มบริหารงานทั่วไป','กลุ่มบริหารงานงบประมาณ','กลุ่มบุคคล/วิชาการ']},
 {id:3,n:'ชั้น 3',rooms:['ห้องเรียน ม.6–ม.5','ห้องเรียน ม.4–ม.3','ห้องเรียน ม.2','คู่ขนาน ม.4–ม.5','คู่ขนาน ม.6','ห้องสมุดดิจิทัล']},
 {id:4,n:'ชั้น 4',rooms:['ห้องเรียนฟิสิกส์','ห้องเรียนเคมี','ห้องเรียนชีวะ','PANTRY / รับรองแขก','ห้องประชุม','ระเบียงทางเดิน']}
];
const APS=[];NF.forEach(f=>f.rooms.forEach((r,i)=>{const code=f.id+'F';APS.push({f:f.id,name:`AP-${code}-`+String(i+1).padStart(2,'0'),loc:r,c:f.id===1?(r.includes('ครัว')?RI(10,18):RI(20,40)):RI(8,28),mb:R(8,60),off:false})}));
const hi=APS.find(a=>a.loc==='โรงอาหาร โซนกลาง A');hi.c=48;
const apOff=APS.find(a=>a.loc==='ห้องสมุดดิจิทัล');apOff.off=true;apOff.c=0;
if(APS.length!==25)console.warn('AP count',APS.length);
let netFloor=1;const NH=Array.from({length:60},(_,i)=>({d:430+60*Math.sin(i/6)+R(-25,25),u:75+10*Math.sin(i/5)+R(-8,8)}));
const EXTRA_DEV=42;
function netTick(){
  const last=NH[NH.length-1];let d=clamp(last.d+R(-45,45)+(430-last.d)*.08,260,720),u=clamp(last.u+R(-10,10)+(80-last.u)*.1,30,170);
  if(Math.random()<.06)d=clamp(d+R(60,150),260,820);
  NH.push({d,u});NH.shift();
  APS.forEach(a=>{if(a.off){a.c=0;a.mb=0;return}a.c=clamp(a.c+RI(-2,2),a===hi?40:5,a===hi?55:(a.f===1&&a.loc.includes('โรงอาหาร')?42:30));a.mb=clamp(a.mb*(1+R(-.25,.25)),3,95)});
  const tot=APS.reduce((s,a)=>s+a.c,0)+EXTRA_DEV+RI(-2,2);const on=APS.filter(a=>!a.off).length;
  $('#nDn').innerHTML=fmt(d,0)+'<em>Mbps</em>';$('#nUp').innerHTML=fmt(u,0)+'<em>Mbps</em>';$('#nDev').textContent=fmt(tot);
  $('#nAp').innerHTML=on+'/'+APS.length+'<em>ออนไลน์</em>';
  drawNet();renderAps();
}
function drawNet(){
  const {x,w,h}=hiDPI($('#cNet'));const L=44,Rr=8,Tp=6,B=16,pw=w-L-Rr,ph=h-Tp-B,YM=800;
  const X=i=>L+i/(NH.length-1)*pw,Y=v=>Tp+ph-v/YM*ph;
  const CC=chartCols();x.font='10.5px "Noto Sans Thai",sans-serif';x.fillStyle=CC.label;x.strokeStyle=CC.grid;x.lineWidth=1;
  for(let v=0;v<=YM;v+=200){x.beginPath();x.moveTo(L,Y(v));x.lineTo(w-Rr,Y(v));x.stroke();x.textAlign='right';x.fillText(v,L-5,Y(v)+3)}
  x.textAlign='left';x.fillText('3 นาทีล่าสุด',L,h-3);x.textAlign='right';x.fillText('ตอนนี้',w-Rr,h-3);
  const line=(k,col,fill)=>{x.beginPath();NH.forEach((p,i)=>i?x.lineTo(X(i),Y(p[k])):x.moveTo(X(i),Y(p[k])));x.strokeStyle=col;x.lineWidth=2;x.stroke();if(fill){x.lineTo(X(NH.length-1),Y(0));x.lineTo(X(0),Y(0));x.closePath();x.fillStyle=fill;x.fill()}};
  line('d',CC.dn,CC.dn+'22');line('u',CC.up,CC.up+'22');
}
function renderNetFloors(){
  $('#netFloors').innerHTML=NF.map(f=>{const c=APS.filter(a=>a.f===f.id).reduce((s,a)=>s+a.c,0);return `<button class="chip ${f.id===netFloor?'on':''}" data-f="${f.id}">${f.n}<i class="num">${c}</i></button>`}).join('');
  $$('#netFloors .chip').forEach(b=>b.onclick=()=>{netFloor=+b.dataset.f;renderNetFloors();renderAps()});
}
function renderAps(){
  const list=APS.filter(a=>a.f===netFloor);
  $('#apList').innerHTML=list.map(a=>{const st=a.off?['off','ออฟไลน์']:a.c>40?['hi','โหลดสูง']:['ok','ปกติ'];const pc=clamp(a.c/50*100,0,100);
   return `<div class="ap"><div><b>${a.name}</b><small>${a.loc}</small></div><div class="bar"><i style="width:${pc}%;${a.c>40?'background:linear-gradient(90deg,#f59e0b,#fbbf24)':''}${a.off?'background:#3a0a18':''}"></i></div><div class="num"><b>${a.c}</b> <small style="display:inline">เครื่อง</small></div><div class="num">${a.off?'—':fmt(a.mb,0)+' Mbps'}</div><div class="st ${st[0]}">${st[1]}</div></div>`}).join('');
  const m=[62,21,12,5].map((v,i)=>v+(i<2?RI(-1,1):0));$('#netMix').innerHTML=`📱 มือถือ ${m[0]}% · 💻 โน้ตบุ๊ก ${m[1]}% · 📋 แท็บเล็ต ${m[2]}% · อื่นๆ ${m[3]}%`;
  $$('#netFloors .chip i').forEach((e,i)=>e.textContent=APS.filter(a=>a.f===NF[i].id).reduce((s,a)=>s+a.c,0));
}

/* ---------- CCTV ---------- */
const CAMS=[
 {id:'C01',n:'โรงอาหาร 960 ที่นั่ง (ผนังด้านกริด 1)',z:'f1',kind:'180',img:'canteen',zoom:1.2,cx:0.15,cy:0.5,role:'canteen180',area:863.7},
 {id:'C02',n:'โรงอาหาร 960 ที่นั่ง',z:'f1',kind:'360',img:'canteen',zoom:1.05,cx:0.28,cy:0.55,roomKey:'canteen',keep:0.85,role:'canteen',zdef:'canteen4',area:863.7},
 {id:'C03',n:'ห้องครัว',z:'f1',kind:'360',img:'canteen',zoom:1.85,cx:0.72,cy:0.22,keep:0.12,role:'kitchen',area:78.8},
 {id:'C04',n:'โรงอาหาร 960 ที่นั่ง',z:'f1',kind:'360',img:'canteen',zoom:1.35,cx:0.42,cy:0.62,roomKey:'canteen',keep:0.85,role:'canteen',zdef:'canteen4',area:863.7},
 {id:'C05',n:'โรงอาหาร 960 ที่นั่ง',z:'f1',kind:'180',img:'canteen',zoom:1.3,cx:0.85,cy:0.55,flip:1,role:'canteen180',area:863.7},
 {id:'C06',n:'โรงอาหาร 960 ที่นั่ง',z:'f1',kind:'360',img:'canteen',zoom:1.25,cx:0.58,cy:0.48,roomKey:'canteen',keep:0.85,role:'canteen',zdef:'canteen4',area:863.7},
 {id:'C07',n:'ทางเดินภายในอาคาร (ด้านหลังโรงอาหาร)',z:'f1',kind:'180',img:'corridor',zoom:1.2,cx:0.4,cy:0.55,role:'corr180',area:314.6},
 {id:'C08',n:'ห้องเก็บของ / โถงบันไดด้านซ้าย',z:'f1',kind:'360',img:'corridor',zoom:1.5,cx:0.35,cy:0.55,keep:0.08,role:'store',area:47.7},
 {id:'C09',n:'โรงอาหาร 960 ที่นั่ง',z:'f1',kind:'180',img:'canteen',zoom:1.15,cx:0.5,cy:0.7,role:'canteen180',area:863.7},
 {id:'C10',n:'โรงอาหาร 960 ที่นั่ง',z:'f1',kind:'180',img:'canteen',zoom:1.4,cx:0.35,cy:0.4,role:'canteen180',area:863.7},
 {id:'C11',n:'โรงอาหาร 960 ที่นั่ง',z:'f1',kind:'180',img:'canteen',zoom:1.25,cx:0.65,cy:0.35,flip:1,role:'canteen180',area:863.7},
 {id:'C12',n:'ทางเดินภายในอาคาร (ด้านหลังโรงอาหาร)',z:'f1',kind:'180',img:'corridor',zoom:1.3499999999999999,cx:0.55,cy:0.55,flip:1,off:1,role:'corr180',area:314.6},
 {id:'C13',n:'โรงอาหาร 960 ที่นั่ง',z:'f1',kind:'180',img:'canteen',zoom:1.1,cx:0.5,cy:0.5,role:'canteen180',area:863.7},
 {id:'C14',n:'โรงอาหาร 960 ที่นั่ง',z:'f1',kind:'180',img:'canteen',zoom:1.5,cx:0.2,cy:0.65,role:'canteen180',area:863.7},
 {id:'C15',n:'โรงอาหาร 960 ที่นั่ง',z:'f1',kind:'360',img:'canteen',zoom:1.15,cx:0.7,cy:0.58,flip:1,roomKey:'canteen',keep:0.85,role:'canteen',zdef:'canteen4',area:863.7},
 {id:'C16',n:'โรงอาหาร 960 ที่นั่ง',z:'f1',kind:'360',img:'canteen',zoom:1.55,cx:0.22,cy:0.7,roomKey:'canteen',keep:0.85,role:'canteen',zdef:'canteen4',area:863.7},
 {id:'C17',n:'โรงอาหาร 960 ที่นั่ง',z:'f1',kind:'360',img:'canteen',zoom:1.45,cx:0.8,cy:0.4,flip:1,roomKey:'canteen',keep:0.85,role:'canteen',zdef:'canteen4',area:863.7},
 {id:'C18',n:'โรงอาหาร 960 ที่นั่ง (ผนังด้านกริด 20)',z:'f1',kind:'180',img:'canteen',zoom:1.35,cx:0.8,cy:0.45,role:'canteen180',area:863.7},
 {id:'C19',n:'ห้อง ผอ+ธุรการ+เกียรติยศ',z:'f2',kind:'360',img:'library',zoom:1.25,cx:0.62,cy:0.55,keep:0.9,role:'office',area:73.5},
 {id:'C20',n:'ห้องเรียน ป.4',z:'f2',kind:'360',fe:1,keep:0.92,role:'class',area:63.0},
 {id:'C21',n:'ห้องเรียน ป.5',z:'f2',kind:'360',fe:2,keep:0.92,role:'class',area:63.0},
 {id:'C22',n:'ระเบียงทางเดิน',z:'f2',kind:'180',img:'corridor',zoom:1.5,cx:0.4,cy:0.55,role:'corr180',area:270.0},
 {id:'C23',n:'ห้องเรียน ป.6',z:'f2',kind:'360',fe:3,keep:0.92,role:'class',area:63.0},
 {id:'C24',n:'ห้องเรียน ม.1',z:'f2',kind:'360',fe:4,keep:0.92,role:'class',area:63.0},
 {id:'C25',n:'ห้องกลุ่มบริหารงานบริหารงานทั่วไป',z:'f2',kind:'360',img:'entrance',zoom:1.2,cx:0.5,cy:0.5,keep:1,role:'office',area:63.0},
 {id:'C26',n:'ห้องกลุ่มบริหารงานงบประมาณ',z:'f2',kind:'360',img:'library',zoom:1.3099999999999998,cx:0.45,cy:0.5,flip:1,keep:0.49999999999999994,role:'office',area:63.0},
 {id:'C27',n:'ระเบียงทางเดิน',z:'f2',kind:'180',img:'corridor',zoom:1.2,cx:0.55,cy:0.55,flip:1,role:'corr180',area:270.0},
 {id:'C28',n:'ห้องกลุ่มบริหารงานบุคคล',z:'f2',kind:'360',img:'entrance',zoom:1.2,cx:0.5,cy:0.5,flip:1,keep:1,role:'office',area:63.0},
 {id:'C29',n:'ห้องกลุ่มบริหารงานวิชาการ',z:'f2',kind:'360',img:'library',zoom:1.47,cx:0.45,cy:0.5,flip:1,keep:0.29999999999999993,role:'office',area:73.5},
 {id:'C30',n:'ห้องเรียน ม.6',z:'f3',kind:'360',fe:5,keep:0.92,role:'class',area:73.5},
 {id:'C31',n:'ห้องเรียน ม.5',z:'f3',kind:'360',fe:6,keep:0.92,role:'class',area:63.0},
 {id:'C32',n:'ห้องเรียน ม.4',z:'f3',kind:'360',fe:7,keep:0.92,role:'class',area:63.0},
 {id:'C33',n:'ระเบียงทางเดิน',z:'f3',kind:'180',img:'corridor',zoom:1.3499999999999999,cx:0.4,cy:0.55,role:'corr180',area:270.0},
 {id:'C34',n:'ห้องเรียน ม.3',z:'f3',kind:'360',fe:1,keep:0.92,role:'class',area:63.0},
 {id:'C35',n:'ห้องเรียน ม.2',z:'f3',kind:'360',fe:2,keep:0.92,role:'class',area:63.0},
 {id:'C36',n:'ห้องเรียนคู่ขนาน ม.4',z:'f3',kind:'360',fe:3,keep:0.92,role:'class',area:63.0},
 {id:'C37',n:'ห้องเรียนคู่ขนาน ม.5',z:'f3',kind:'360',fe:4,keep:0.92,role:'class',area:63.0},
 {id:'C38',n:'ระเบียงทางเดิน',z:'f3',kind:'180',img:'corridor',zoom:1.5,cx:0.55,cy:0.55,flip:1,role:'corr180',area:270.0},
 {id:'C39',n:'ห้องเรียนคู่ขนาน ม.6',z:'f3',kind:'360',fe:5,keep:0.92,role:'class',area:63.0},
 {id:'C40',n:'ห้องสมุดดิจิทัล',z:'f3',kind:'360',img:'library',keep:1,role:'lib',zdef:'lib',area:73.5},
 {id:'C41',n:'ห้องเรียนฟิสิกส์',z:'f4',kind:'360',fe:6,keep:0.92,role:'class',area:73.5},
 {id:'C42',n:'ห้องเรียนเคมี',z:'f4',kind:'360',fe:7,keep:1.0,role:'class',area:94.5},
 {id:'C43',n:'ระเบียงทางเดิน',z:'f4',kind:'180',img:'corridor',zoom:1.2,cx:0.4,cy:0.55,off:1,role:'corr180',area:270.0},
 {id:'C44',n:'ห้องเรียน ชีวะ',z:'f4',kind:'360',fe:1,keep:1.0,role:'class',area:94.5},
 {id:'C45',n:'ระเบียงทางเดิน',z:'f4',kind:'180',img:'corridor',zoom:1.3499999999999999,cx:0.55,cy:0.55,flip:1,role:'corr180',area:270.0},
 {id:'C46',n:'PANTRY',z:'f4',kind:'360',img:'entrance',zoom:1.6,cx:0.35,cy:0.45,keep:0.5,role:'pantry',area:30.1},
 {id:'C47',n:'ระเบียงทางเดิน',z:'f4',kind:'360',img:'corridor',zoom:1.1,cx:0.5,cy:0.55,keep:0.2,role:'corr360',area:270.0},
 {id:'C48',n:'ห้องรับรองแขก',z:'f4',kind:'360',img:'entrance',zoom:1.3,cx:0.55,cy:0.5,flip:1,keep:1,role:'guest',area:65.8},
 {id:'C49',n:'ห้องประชุม',z:'f4',kind:'360',img:'library',zoom:1.05,cx:0.5,cy:0.55,keep:1,role:'meet',zdef:'lib',area:166.6}
];
const FIRE_ROOMS={2:[{name:'ห้อง ผอ+ธุรการ+เกียรติยศ',short:'ผอ+ธุรการ+เกียรติยศ',x:5.50,w:10.50},{name:'ห้องเรียน ป.4',short:'ป.4',x:14.69,w:9.00},{name:'ห้องเรียน ป.5',short:'ป.5',x:23.69,w:9.00},{name:'ห้องเรียน ป.6',short:'ป.6',x:32.69,w:9.00},{name:'ห้องเรียน ม.1',short:'ม.1',x:41.69,w:9.00},{name:'ห้องกลุ่มบริหารงานบริหารงานทั่วไป',short:'บริหารทั่วไป',x:56.69,w:9.00},{name:'ห้องกลุ่มบริหารงานงบประมาณ',short:'งบประมาณ',x:65.69,w:9.00},{name:'ห้องกลุ่มบริหารงานบุคคล',short:'งานบุคคล',x:74.69,w:9.00},{name:'ห้องกลุ่มบริหารงานวิชาการ',short:'งานวิชาการ',x:84.85,w:10.50}],3:[{name:'ห้องเรียน ม.6',short:'ม.6',x:5.19,w:10.50},{name:'ห้องเรียน ม.5',short:'ม.5',x:14.75,w:9.00},{name:'ห้องเรียน ม.4',short:'ม.4',x:23.75,w:9.00},{name:'ห้องเรียน ม.3',short:'ม.3',x:32.75,w:9.00},{name:'ห้องเรียน ม.2',short:'ม.2',x:41.75,w:9.00},{name:'ห้องเรียนคู่ขนาน ม.4',short:'คู่ขนาน ม.4',x:56.75,w:9.00},{name:'ห้องเรียนคู่ขนาน ม.5',short:'คู่ขนาน ม.5',x:65.75,w:9.00},{name:'ห้องเรียนคู่ขนาน ม.6',short:'คู่ขนาน ม.6',x:74.75,w:9.00},{name:'ห้องสมุดดิจิทัล',short:'สมุดดิจิทัล',x:84.25,w:10.50}],4:[{name:'ห้องเรียนฟิสิกส์',short:'ฟิสิกส์',x:5.19,w:10.50},{name:'ห้องเรียนเคมี',short:'เคมี',x:21.59,w:13.50},{name:'ห้องเรียน ชีวะ',short:'ชีวะ',x:39.53,w:13.50},{name:'PANTRY',short:'PANTRY',x:54.26,w:4.30},{name:'ห้องรับรองแขก',short:'รับรองแขก',x:61.50,w:9.40},{name:'ห้องประชุม',short:'ห้องประชุม',x:77.32,w:23.80}]};

const ZONES=[{id:'all',n:'ทั้งหมด'},{id:'f1',n:'ชั้น 1 · โรงอาหาร'},{id:'f2',n:'ชั้น 2'},{id:'f3',n:'ชั้น 3'},{id:'f4',n:'ชั้น 4'}];
const hid={}; // img -> Set of hidden person indices
const detFor=def=>{const base=window.DET[def.img]||[];return base.map(b=>def.flip?[b[0],+(1-b[1]-b[3]).toFixed(3),b[2],b[3],b[4],b[5]]:b)};
const FEZ=[['A',.219,0,.5,.5],['B',.5,0,.781,.5],['C',.219,.5,.5,1],['D',.5,.5,.781,1]];
const ZPACK={canteen4:[['A',0,0,.5,.5],['B',.5,0,1,.5],['C',0,.5,.5,1],['D',.5,.5,1,1]],lib:[['ชั้นหนังสือ',0,0,.48,1],['โต๊ะอ่านหนังสือ',.48,0,1,1]]};
const THR0=(c)=>{
  if(c.id==='C34')return {min:5,max:24,zmax:6};
  if(c.role==='class')return {min:5,max:32,zmax:12};
  if(c.role==='canteen')return {min:0,max:120,zmax:50};
  if(c.role==='lib'||c.role==='meet')return {min:0,max:40,zmax:20};
  if(c.role==='office'||c.role==='guest')return {min:0,max:15,zmax:8};
  if(c.role==='kitchen'||c.role==='corr360')return {min:0,max:16,zmax:10};
  if(c.role==='pantry'||c.role==='store')return {min:0,max:8,zmax:6};
  return {min:0,max:30,zmax:15};
};
let THR={};try{THR=JSON.parse(localStorage.getItem('sd-thr-v2')||'{}')}catch(e){}
const thrOf=c=>Object.assign(THR0(c),THR[c.id]||{});
const hasPC=c=>c.kind==='360';
function zonesOf(c){if(!hasPC(c))return null;if(c.fe)return FEZ;return ZPACK[c.zdef]||null}
const keepOK=(c,i)=>!c.keep||c.keep>=1||(((i+1)*2654435761+(parseInt(c.id.slice(1),10))*40503)>>>0)%100<c.keep*100;
function computeGeo(c){
  if(c.fe){c.mode=c.mode||'fish';c.img='fe'+c.fe+'_'+c.mode;c.zoom=1;c.cx=.5;c.cy=.5}
  c.zoom=c.zoom||1;c.cx=c.cx||.5;c.cy=c.cy||.5;const hz=.5/c.zoom;c.cx=clamp(c.cx,hz,1-hz);c.cy=clamp(c.cy,hz,1-hz);
  const x0=c.cx-hz,y0=c.cy-hz;c.geo=[];
  detFor(c).forEach((b,i)=>{const [t,x,y,w,h,s]=b;const X1=(x-x0)*c.zoom,Y1=(y-y0)*c.zoom,X2=X1+w*c.zoom,Y2=Y1+h*c.zoom;
    const cx1=clamp(X1,0,1),cy1=clamp(Y1,0,1),cx2=clamp(X2,0,1),cy2=clamp(Y2,0,1);const a=(cx2-cx1)*(cy2-cy1),A=(X2-X1)*(Y2-Y1);
    if(A>0&&a/A>.6&&keepOK(c,i))c.geo.push({i,t,x:cx1,y:cy1,w:cx2-cx1,h:cy2-cy1,s});});
  c.key=c.img+(c.flip?'_f':'');hid[c.key]=hid[c.key]||new Set();
  if(c.fe){c.cntKey='fe'+c.fe+'_fish';hid[c.cntKey]=hid[c.cntKey]||new Set();if(!c.fishGeo){c.fishGeo=(window.DET[c.cntKey]||[]).map((b,i)=>i).filter(i=>keepOK(c,i))}}
}
CAMS.forEach(computeGeo);
const camCount=c=>c.off?0:c.fe?c.fishGeo.filter(i=>!hid[c.cntKey].has(i)).length:c.geo.filter(b=>b.t==='p'&&!hid[c.key].has(b.i)).length;
function zoneCounts(c){const zs=zonesOf(c);if(!zs||c.off)return null;
  const src=c.fe?(window.DET[c.cntKey]||[]).map((b,i)=>({t:b[0],x:b[1],y:b[2],w:b[3],h:b[4],i})).filter(b=>keepOK(c,b.i)&&!hid[c.cntKey].has(b.i)):c.geo.filter(b=>!hid[c.key].has(b.i));
  return zs.slice(0,4).map(z=>src.filter(b=>b.t==='p'&&b.x+b.w/2>=z[1]&&b.x+b.w/2<z[3]&&b.y+b.h/2>=z[2]&&b.y+b.h/2<z[4]).length)}
function roomSt(c){const n=camCount(c),t=thrOf(c);return {n,t,st:n>t.max?'hi':n<t.min?'lo':'ok'}}
const camVeh=c=>c.off?0:c.geo.filter(b=>b.t==='v').length;
let zone=QS.get('zone')||'all',featId=QS.get('cam')||'C34',page=0,pausedUntil=0,featView=null,thumbViews=[];
const camById=id=>CAMS.find(c=>c.id===id);
function shortName(c){
  if(c.roomKey==='canteen')return 'โรงอาหาร · '+c.id;
  if(c.n.includes('ผนังด้านกริด'))return 'โรงอาหาร ผนังกริด · '+c.id;
  if(c.n.startsWith('โรงอาหาร'))return 'โรงอาหาร · '+c.id;
  if(c.n.includes('ทางเดินภายใน'))return 'ทางเดินหลังโรงอาหาร';
  if(c.n==='ห้องกลุ่มบริหารงานบริหารงานทั่วไป')return 'กลุ่มบริหารงานทั่วไป';
  if(c.n.startsWith('ห้องกลุ่มบริหารงาน'))return 'กลุ่ม'+c.n.replace('ห้องกลุ่มบริหารงาน','');
  return c.n;
}

function thumbOf(c){const t=Object.assign({},c,{mode:'fish'});computeGeo(t);return t}
function buildCam(el,c,small,W,H){
  if(small&&c.fe&&c.mode!=='fish')c=thumbOf(c);el._key=c.key;
  el.className='cam'+(small?' small':'');el.style.width=W+'px';el.style.height=H+'px';el.innerHTML='';el._boxes=[];
  const mk=(cls,html)=>{const d=document.createElement('div');d.className=cls;if(html!=null)d.innerHTML=html;el.appendChild(d);return d};
  if(c.off){mk('nosig','<div><b>NO SIGNAL</b><span>ขาดการเชื่อมต่อ · '+c.id+'</span></div>');}
  else{
    const im=document.createElement('img');im.className='src';im.src='assets/'+c.key+'.jpg?v=2';im.alt=c.n;
    im.style.width=(c.zoom*100)+'%';im.style.height=(c.zoom*100)+'%';im.style.left=(-(c.cx-.5/c.zoom)*c.zoom*100)+'%';im.style.top=(-(c.cy-.5/c.zoom)*c.zoom*100)+'%';el.appendChild(im);
    if(hasPC(c))c.geo.forEach(b=>{const d=document.createElement('div');d.className='bx '+b.t;d.style.cssText=`left:${b.x*100}%;top:${b.y*100}%;width:${b.w*100}%;height:${b.h*100}%`;
      if(!small&&!(c.fe&&c.mode==='fish'))d.innerHTML='<span>'+(b.t==='p'?'คน':'ยานพาหนะ')+' '+Math.round(b.s*100)+'%</span>';el.appendChild(d);el._boxes.push([d,b])});
    mk('grain');mk('scan');mk('vig');
  }
  const f=small?'font-size:9px':'font-size:13px';
  el._zones=[];
  if(hasPC(c)&&!small&&!c.off&&zonesOf(c)&&(!c.fe||c.mode==='fish')&&zonesOf(c).length>1)zonesOf(c).slice(0,4).forEach(z=>{const d=mk('zone','<b></b>');if(z[2]>=.5)d.classList.add('lo');d.style.cssText=`left:${z[1]*100}%;top:${z[2]*100}%;width:${(z[3]-z[1])*100}%;height:${(z[4]-z[2])*100}%`;d._n=z[0];el._zones.push(d)});
  if(hasPC(c)&&!small&&!c.off){el._warn=mk('warn');el._warn.style.display='none'}
  mk('ov tl','<span class="rec" '+(c.off?'style="background:#777;animation:none"':'')+'></span><b style="'+f+'">'+c.id+'</b>'+(small?(c.kind==='360'?' 360°':' 180°'):' · '+c.n+(c.fe?' · 360° Fisheye':c.kind==='360'?' · 360°':' · 180°'))).style.cssText+=f;
  if(!c.off){const t=mk('ov bl ts');t.style.cssText+=small?'font-size:8.5px':'font-size:13px';t.textContent=dateISO()+' '+hms(simH());}
  const cnt=mk('cnt');cnt.dataset.c='1';if(c.off||!hasPC(c))cnt.style.display='none';
  el._cam=c;updCam(el);
}
function updCam(el){
  const c=el._cam;if(!c||c.off)return;const small=el.classList.contains('small');
  el._boxes.forEach(([d,b])=>{const h=b.t==='p'&&hid[el._key].has(b.i);d.style.opacity=h?0:1;if(!small&&!h)d.style.transform=`translate(${R(-2.5,2.5).toFixed(1)}px,${R(-1.5,1.5).toFixed(1)}px)`});
  const n=camCount(c),v=camVeh(c);const cn=el.querySelector('.cnt');cn.innerHTML='👤 '+n+(v?' · 🚗 '+v:'');
  const rs=roomSt(c);cn.classList.toggle('bad',rs.st==='hi');el.classList.toggle('thrbad',rs.st==='hi'&&!small);
  if(el._warn){el._warn.style.display=rs.st==='hi'?'':'none';el._warn.textContent='⚠ จำนวนคนเกินเกณฑ์สูงสุด '+rs.n+' / '+rs.t.max+' คน'}
  if(el._zones&&el._zones.length){const zc=zoneCounts(c)||[];el._zones.forEach((d,i)=>{const x=zc[i]>thrOf(c).zmax;d.classList.toggle('x',x);d.firstChild.textContent=(d._n.length<3?'โซน ':'')+d._n+' · '+zc[i]+' / '+thrOf(c).zmax})}
  if(!small){let br=el.querySelector('.br');if(!br){br=document.createElement('div');br.className='ov br';el.appendChild(br)}br.style.fontSize='12px';br.textContent='AI: นับคน '+n+(v?' / ยานพาหนะ '+v:'')+' · '+c.n}
}
const zoneCams=()=>zone==='all'?CAMS:CAMS.filter(c=>c.z===zone);
page=Math.max(0,Math.floor(Math.max(0,zoneCams().findIndex(c=>c.id===featId))/4));
function renderZones(){
  $('#zones').innerHTML=ZONES.map(z=>{const l=z.id==='all'?CAMS:CAMS.filter(c=>c.z===z.id);const p=l.filter(c=>!c.off).reduce((s,c)=>s+camCount(c),0);return `<button class="chip ${z.id===zone?'on':''}" data-z="${z.id}">${z.n}</button>`}).join('');
  $$('#zones .chip').forEach(b=>b.onclick=()=>{zone=b.dataset.z;page=0;const l=zoneCams();if(!l.find(c=>c.id===featId))featId=(l.find(c=>!c.off)||l[0]).id;pausedUntil=Date.now()+40000;renderZones();renderThumbs();renderFeat()});
}
function renderFeat(){const c=camById(featId);const el=$('#feat');buildCam(el,c,false,716,402);featView=el;renderEdit();
  if(c.fe&&!c.off){const m=document.createElement('div');m.className='modes';m.innerHTML=[['fish','⭕ Fisheye'],['pano','↔ Panorama'],['quad','▦ 4-split']].map(([k,t])=>`<button class="${c.mode===k?'on':''}" data-m="${k}">${t}</button>`).join('');
    m.querySelectorAll('button').forEach(b=>b.onclick=e=>{e.stopPropagation();c.mode=b.dataset.m;computeGeo(c);pausedUntil=Date.now()+40000;renderFeat()});el.appendChild(m)}
thumbViews.forEach(t=>t.el.parentElement.classList.toggle('sel',t.cam.id===featId))}
function renderThumbs(){
  const l=zoneCams();const per=4;const pages=Math.ceil(l.length/per);page=clamp(page,0,pages-1);const sl=l.slice(page*per,page*per+per);
  const th=$('#thumbs');th.innerHTML='';thumbViews=[];
  sl.forEach(c=>{const w=document.createElement('div');w.className='thumb'+(c.id===featId?' sel':'');const cm=document.createElement('div');w.appendChild(cm);
    const cap=document.createElement('div');cap.className='cap';cap.innerHTML=`<span title="${c.n} · ${c.id}">${shortName(c)}</span><span class="${c.off?'off':''}">${c.off?'● ออฟไลน์':'● ออนไลน์'}</span>`;w.appendChild(cap);
    buildCam(cm,c,true,169,95);w.onclick=()=>{featId=c.id;pausedUntil=Date.now()+40000;renderFeat()};th.appendChild(w);thumbViews.push({el:cm,cam:c})});
  if(pages>1){const p=document.createElement('div');p.style.cssText='grid-column:1/-1;text-align:right;font-size:11px;color:var(--dim)';p.textContent='หน้า '+(page+1)+'/'+pages+' (สลับอัตโนมัติ)';th.appendChild(p)}
}
function patrol(){
  if(Date.now()<pausedUntil||alarm)return;const l=zoneCams().filter(c=>!c.off);if(!l.length)return;
  const i=l.findIndex(c=>c.id===featId);const nx=l[(i+1)%l.length];featId=nx.id;
  if(zone==='all'){const idx=zoneCams().findIndex(c=>c.id===featId);const np=Math.floor(idx/4);if(np!==page){page=np;renderThumbs()}}
  renderFeat();
}
function prof(h){return sstep(6.4,8,h)*(1-sstep(15.7,16.9,h))*(1+.1*Math.exp(-Math.pow((h-12.2)/.8,2)))+.02}
function renderHero(indoor){
  const rooms=CAMS.filter(c=>!c.off&&!c.dup&&hasPC(c)).map(c=>({c,r:roomSt(c)}));
  const bad=rooms.filter(x=>x.r.st==='hi').length+rooms.filter(x=>x.r.st==='lo').length;
  $('#cAl').innerHTML=bad+'<em>ห้อง</em>';$('#cAl').className='num '+(bad?'c-rd':'c-gr');$('#cAlK').style.borderColor=bad?'#9f1239':'';
  const pa=$('#pcAl');pa.className='pcal'+(bad?' bad':'');pa.textContent=bad?'⚠ '+bad+' ห้องเกินเกณฑ์':'✓ ทุกห้องอยู่ในเกณฑ์';
  let list=rooms.slice();if(zone!=='all')list=list.filter(x=>x.c.z===zone);
  list.sort((p,q)=>(q.r.st!=='ok')-(p.r.st!=='ok')||q.r.n-p.r.n);
  const hdr='<div class="pr hd"><span>ห้อง / พื้นที่</span><span>จำนวนรายโซน (สูงสุด 4)</span><span>รวม</span><span>เกณฑ์</span><span style="text-align:center">สถานะ</span></div>';
  $('#pcList').innerHTML=hdr+list.slice(0,9).map(({c,r})=>{const zs=zonesOf(c),zc=zoneCounts(c);const zh=zs&&zs.length>1?zs.slice(0,4).map((z,i)=>`<i class="num ${zc[i]>thrOf(c).zmax?'x':''}">${(z[0].length<3?z[0]:'•')} ${zc[i]}</i>`).join(''):'<i class="z">—</i>';
    const stt=r.st==='hi'?['hi','เกินเกณฑ์']:r.st==='lo'?['lo','ต่ำกว่าเกณฑ์']:['ok','ปกติ'];
    return `<div class="pr ${r.st==='hi'?'bad':''} ${c.id===featId?'sel':''}" data-c="${c.id}"><span title="${c.n} · ${c.id}">${shortName(c)}</span><span class="zc">${zh}</span><b class="num" style="text-align:right">${r.n}</b><span class="num" style="color:var(--dim)">${r.t.min}–${r.t.max}</span><span class="s ${stt[0]}">${stt[1]}</span></div>`}).join('')+(list.length>9?`<div style="font-size:11px;color:var(--dim);padding:1px 4px">+ อีก ${list.length-9} ห้อง (เลือกโซนเพื่อดูทั้งหมด)</div>`:'');
  $$('#pcList .pr[data-c]').forEach(e=>e.onclick=()=>{const c=camById(e.dataset.c);if(zone!=='all'&&c.z!==zone)zone=c.z;featId=c.id;pausedUntil=Date.now()+40000;page=0;renderZones();renderThumbs();renderFeat()});
  drawTrend(indoor);
}
function drawTrend(indoor){
  const hN=simH();const {x,w,h}=hiDPI($('#cTrend'));const L=30,Rr=6,Tp=8,B=16,pw=w-L-Rr,ph=h-Tp-B;const X=t=>L+(t-6)/12*pw;
  const K=prof(hN)>.3?indoor/prof(hN):300;const Y=v=>Tp+ph-v/(Math.ceil(K*1.25/50)*50)*ph;const YM=Math.ceil(K*1.25/50)*50;
  const CC=chartCols();x.font='10px "Noto Sans Thai",sans-serif';x.fillStyle=CC.label;x.strokeStyle=CC.grid;x.lineWidth=1;
  for(let v=0;v<=YM;v+=YM/2){x.beginPath();x.moveTo(L,Y(v));x.lineTo(w-Rr,Y(v));x.stroke();x.textAlign='right';x.fillText(Math.round(v),L-4,Y(v)+3)}
  x.textAlign='center';for(let t=6;t<=18;t+=3)x.fillText(pad(t)+':00',X(t),h-3);
  const f=t=>K*prof(t)*(1+.02*Math.sin(t*9));
  const path=(a0,b0)=>{x.beginPath();for(let t=a0;t<=b0+1e-9;t+=.1){t===a0?x.moveTo(X(t),Y(f(t))):x.lineTo(X(t),Y(f(t)))}};
  const hn=clamp(hN,6,18);x.setLineDash([3,3]);x.strokeStyle='rgba(56,232,198,.4)';x.lineWidth=1.5;path(hn,18);x.stroke();x.setLineDash([]);
  path(6,hn);x.lineTo(X(hn),Y(0));x.lineTo(X(6),Y(0));x.closePath();const g=x.createLinearGradient(0,Tp,0,Tp+ph);g.addColorStop(0,'rgba(56,232,198,.5)');g.addColorStop(1,'rgba(56,232,198,.03)');x.fillStyle=g;x.fill();
  x.strokeStyle=CC.tr;x.lineWidth=2;path(6,hn);x.stroke();
  x.fillStyle='#fff';x.beginPath();x.arc(X(hn),Y(indoor),3.5,0,7);x.fill();
  let pk=0,pt=6;for(let t=6;t<=hn;t+=.1){if(f(t)>pk){pk=f(t);pt=t}}
  $('#pcPeak').textContent='สูงสุด '+Math.round(Math.max(pk,indoor))+' คน @'+hms(pt).slice(0,5);
}
function renderEdit(){const c=camById(featId);const t=thrOf(c);const el=$('#pcEdit');
  if(c.off||!hasPC(c)){el.innerHTML='';return}
  el.innerHTML=`<div class="thr" style="margin-top:4px;border-top:1px solid #1b3d42;padding-top:5px;font-size:12px"><div style="color:var(--dim);margin-bottom:3px">⚙ ตั้งเกณฑ์จำนวนคน · <b style="color:#dbe7f7">${c.n}</b></div>
   <span style="color:#7aa7ff">ต่ำสุด</span> <input id="thMin" type="number" min="0" value="${t.min}"> &nbsp; <span style="color:#ff8da3">สูงสุด</span> <input id="thMax" type="number" min="1" value="${t.max}"> <span style="color:var(--dim);font-size:11px"> คน</span></div>`;
  const sv=()=>{THR[c.id]={min:+$('#thMin').value||0,max:+$('#thMax').value||1};try{localStorage.setItem('sd-thr-v2',JSON.stringify(THR))}catch(e){}cctvTick()};
  $('#thMin').oninput=sv;$('#thMax').oninput=sv}
function cctvTick(){
  Object.keys(hid).forEach(k=>{const n=(window.DET[k.replace(/_f$/,'')]||[]).filter(b=>b[0]==='p').length;if(n<4)return;
    if(Math.random()<.55){const idx=RI(0,(window.DET[k.replace(/_f$/,'')]||[]).length-1);const b=(window.DET[k.replace(/_f$/,'')]||[])[idx];if(!b||b[0]!=='p')return;
      if(hid[k].has(idx))hid[k].delete(idx);else if(hid[k].size<Math.max(1,Math.round(n*.07)))hid[k].add(idx)}});
  if(featView)updCam(featView);thumbViews.forEach(t=>updCam(t.el));
  const on=CAMS.filter(c=>!c.off).length;$('#cOn').innerHTML=on+'<em style="font-size:14px;color:var(--dim)"> /'+CAMS.length+'</em>';$('#cOff').textContent=CAMS.length-on;
  const zs=[['f1','ชั้น 1 · โรงอาหาร'],['f2','ชั้น 2'],['f3','ชั้น 3'],['f4','ชั้น 4']];
  const union=arr=>{if(!arr.length)return 0;const s=arr.reduce((a,b)=>a+b,0),m=Math.max(...arr);return Math.round(m+(s-m)*.35)};
  const cnt=z=>{const by={};CAMS.filter(c=>c.z===z&&hasPC(c)&&!c.off).forEach(c=>{(by[c.roomKey||c.id]=by[c.roomKey||c.id]||[]).push(camCount(c))});return Object.values(by).reduce((s,arr)=>s+union(arr),0)};
  const rows=zs.map(([z,n])=>[z,n,cnt(z)]);const indoor=rows.reduce((s,r)=>s+r[2],0);
  window.__floorCount=Object.fromEntries(rows.map(r=>[r[0],r[2]]));
  $('#cTot').innerHTML=indoor+'<em>คน</em>';
  window.__indoor=indoor;renderHero(indoor);
  renderZones();
}

/* ---------- FIRE ---------- */
function fireText(x,y,w,h,short,hot){
  const fs=w<36?8:w<55?9:w<90?10:11;
  let lines;
  if(short.includes('+'))lines=short.split('+').map((t,i,a)=>i<a.length-1?t+'+':t);
  else if(short.length*(fs*0.6)>w-8 && short.includes(' ')){const p=short.split(/[ \/]/),mid=Math.ceil(p.length/2);lines=[p.slice(0,mid).join(' '),p.slice(mid).join(' ')].filter(Boolean)}
  else lines=[short];
  const fill=hot?'#ffd1da':(cssV('--plan-label')||'#9db4d6');
  return lines.map((t,i)=>`<text x="${(x+w/2).toFixed(1)}" y="${y+14+i*(fs+3)}" font-size="${fs}" text-anchor="middle" fill="${fill}" font-weight="${hot?700:400}">${t}</text>`).join('');
}
function layoutFire(f){
  const rooms=[];
  const add=(full,short,x,y,w,h)=>rooms.push({name:full,short,x,y,w,h,cx:x+w/2,cy:y+h/2});
  if(f===1){
    add('ห้องครัว','ห้องครัว',16,16,92,118);
    add('โรงอาหาร 960 ที่นั่ง','โรงอาหาร 960 ที่นั่ง',114,16,370,118);
    add('ห้องเก็บของ / โถงบันไดด้านซ้าย','เก็บของ / โถงบันได',16,140,92,48);
    add('ทางเดินภายในอาคาร (ด้านหลังโรงอาหาร)','ทางเดินด้านหลังโรงอาหาร',114,140,370,48);
  }else{
    const list=FIRE_ROOMS[f],X0=16,X1=484,Y=16,H=132,span=92;
    list.forEach(r=>{
      const w=Math.max(22,r.w/span*(X1-X0)),x=X0+Math.max(0,r.x-r.w/2)/span*(X1-X0);
      add(r.name,r.short,x,Y,w,H);
    });
  }
  return rooms;
}
const DEV=[];
for(const f of [1,2,3,4]){let n=1;const rooms=layoutFire(f);
  rooms.forEach(r=>DEV.push({id:`SD-${f}-${pad(n++)}`,f,t:'smoke',x:r.cx,y:r.y+r.h*0.72,room:r.name,st:'ok',z:`Z${f}-R`,_r:r}));
  const cy=f===1?210:190;
  [120,250,380].forEach(x=>DEV.push({id:`HD-${f}-${pad(n++)}`,f,t:'heat',x,y:cy,room:f===1?'ทางเดินด้านหลังโรงอาหาร':'ระเบียงทางเดิน',st:'ok',z:`Z${f}-C`}));
  [50,450].forEach(x=>DEV.push({id:`MCP-${f}-${pad(n++)}`,f,t:'mcp',x,y:cy,room:f===1?'ทางเดิน (ปุ่มกด)':'ระเบียงทางเดิน (ปุ่มกด)',st:'ok',z:`Z${f}-C`}));
}
{const d=DEV.find(d=>d.room==='ห้องสมุดดิจิทัล'&&d.t==='smoke');if(d){d.st='fault';d.msg='ไม่ตอบสนอง'}}
{const d=DEV.find(d=>d.f===4&&d.t==='mcp'&&d.x===450);if(d){d.st='fault';d.msg='สื่อสารขัดข้อง'}}
let fireFloor=2,alarm=null,beepT=null,actx=null;
function renderFireFloors(){
  $('#fFloors').innerHTML=[1,2,3,4].map(f=>{const al=DEV.some(d=>d.f===f&&d.st==='alarm'),ft=DEV.some(d=>d.f===f&&d.st==='fault');return `<button class="chip ${f===fireFloor?'on':''}" data-f="${f}">ชั้น ${f}${al?' <b style="color:#ff5c7a">●</b>':ft?' <b style="color:#fbbf24">●</b>':''}</button>`}).join('');
  $$('#fFloors .chip').forEach(b=>b.onclick=()=>{fireFloor=+b.dataset.f;renderFire()});
}
function icon(d){
  const col=d.st==='alarm'?'#ff3b5c':d.st==='fault'?'#fbbf24':'#34d399';let s='';
  if(d.st==='alarm'){s+=`<circle class="pulseR" cx="${d.x}" cy="${d.y}" r="9" fill="none" stroke="#ff3b5c" stroke-width="2.5"/><circle class="pulseR" style="animation-delay:.3s" cx="${d.x}" cy="${d.y}" r="9" fill="none" stroke="#ff3b5c" stroke-width="2"/>`}
  if(d.st==='fault')s+=`<path d="M${d.x},${d.y-9} L${d.x+9},${d.y+7} L${d.x-9},${d.y+7} Z" fill="#3a2d05" stroke="${col}" stroke-width="2"/><text x="${d.x}" y="${d.y+5}" font-size="9" font-weight="700" text-anchor="middle" fill="${col}">!</text>`;
  else if(d.t==='smoke')s+=`<circle cx="${d.x}" cy="${d.y}" r="${d.st==='alarm'?8:5.5}" fill="${d.st==='alarm'?'#ff3b5c':'#0b2a22'}" stroke="${col}" stroke-width="2" ${d.st==='alarm'?'class="flash"':''}/>`;
  else if(d.t==='heat')s+=`<rect x="${d.x-5}" y="${d.y-5}" width="10" height="10" transform="rotate(45 ${d.x} ${d.y})" fill="#0b2a22" stroke="${col}" stroke-width="2"/>`;
  else s+=`<rect x="${d.x-6}" y="${d.y-6}" width="12" height="12" rx="2" fill="${d.st==='alarm'?'#ff3b5c':'#0b2a22'}" stroke="${col}" stroke-width="2"/>`;
  return s;
}
function planCols(){return {bg:cssV('--plan-bg')||'#0a1527',room:cssV('--plan-room')||'#0e1d36',rl:cssV('--plan-room-line')||'#2a4472',corr:cssV('--plan-corr')||'#0b1a30',cl:cssV('--plan-corr-line')||'#1d3358',lab:cssV('--plan-label')||'#9db4d6',mut:cssV('--plan-muted')||'#566d92'}}
function renderFire(){
  const f=fireFloor,PC=planCols();let s=`<rect x="6" y="6" width="488" height="250" rx="8" fill="${PC.bg}" stroke="${PC.cl}" stroke-width="1.5"/>`;
  const alRoom=alarm&&alarm.f===f?alarm.room:null;
  const rooms=layoutFire(f);
  rooms.forEach(r=>{const hot=r.name===alRoom;
    s+=`<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="4" fill="${hot?'#5a0f26':PC.room}" stroke="${hot?'#ff3b5c':PC.rl}" stroke-width="${hot?2.5:1}" ${hot?'class="flash"':''}/>`+fireText(r.x,r.y,r.w,r.h,r.short,hot);});
  if(f!==1){s+=`<rect x="16" y="156" width="468" height="62" fill="${PC.corr}" stroke="${PC.cl}" stroke-dasharray="3 3"/><text x="250" y="174" font-size="10" fill="${PC.mut}" text-anchor="middle">ระเบียงทางเดิน</text>`;
    s+=`<rect x="16" y="164" width="36" height="46" fill="${PC.corr}" stroke="${PC.rl}"/><text x="34" y="192" font-size="9" fill="${PC.mut}" text-anchor="middle">บันได</text><rect x="448" y="164" width="36" height="46" fill="${PC.corr}" stroke="${PC.rl}"/><text x="466" y="192" font-size="9" fill="${PC.mut}" text-anchor="middle">บันได</text>`;}
  else{s+=`<rect x="16" y="196" width="36" height="40" fill="${PC.corr}" stroke="${PC.rl}"/><text x="34" y="220" font-size="9" fill="${PC.mut}" text-anchor="middle">บันได</text><rect x="448" y="196" width="36" height="40" fill="${PC.corr}" stroke="${PC.rl}"/><text x="466" y="220" font-size="9" fill="${PC.mut}" text-anchor="middle">บันได</text>`;}
  DEV.filter(d=>d.f===f).forEach(d=>{s+=`<g><title>${d.id} · ${d.room}</title>${icon(d)}</g>`});
  const sub=f===1?'โรงอาหาร / ครัว':'';
  $('#plan').innerHTML=s+`<text x="14" y="252" font-size="10" fill="${PC.mut}">โรงเรียนเทศบาล 1 บ้านท่าตะเภา · ชั้น ${f}${sub?' · '+sub:''}</text>`;
  const a=DEV.filter(d=>d.st==='alarm').length,ft=DEV.filter(d=>d.st==='fault').length;
  $('#fOk').textContent=DEV.length-a-ft;$('#fFt').textContent=ft;$('#fAl').textContent=a;
  const fd=DEV.filter(d=>d.f===f),fa=fd.filter(d=>d.st==='alarm'),ff=fd.filter(d=>d.st==='fault');
  $('#fInfo').innerHTML=fa.length?`<b style="color:#ff8da3">🚨 แจ้งเหตุ: ${fa.map(d=>d.id+' · '+d.room).join(', ')}</b>`:`ชั้น ${f}: ${fd.length} อุปกรณ์ · <span class="c-gr">ปกติ ${fd.length-ff.length}</span>`+(ff.length?` · <span class="c-am">ขัดข้อง ${ff.length}: ${ff.map(d=>d.id+' ('+d.room+' – '+d.msg+')').join(', ')}</span>`:'');
  renderFireFloors();
}
function beep(){try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();let k=0;beepT=setInterval(()=>{const o=actx.createOscillator(),g=actx.createGain();o.frequency.value=k++%2?660:880;o.type='square';g.gain.value=.04;o.connect(g);g.connect(actx.destination);o.start();o.stop(actx.currentTime+.25)},600)}catch(e){}}
function setAlarm(on){
  const btn=$('#fBtn');
  if(on){
    const d=DEV.find(d=>d.f===4&&d.room==='ห้องเรียนเคมี'&&d.t==='smoke');d.st='alarm';
    const ppl=(window.__floorCount&&window.__floorCount.f4)||0;
    alarm={f:4,room:'ห้องเรียนเคมี',dev:d,t:hms(simH())};fireFloor=4;
    $('#alarmFx').classList.add('on');$('#banner').classList.add('on');
    $('#bnT').textContent='แจ้งเหตุเพลิงไหม้ — ชั้น 4 · ห้องเรียนเคมี';
    $('#bnS').textContent=`อุปกรณ์ ${d.id} (โซน ${d.z}) ตรวจพบควัน เวลา ${alarm.t} น. · AI นับคนบริเวณชั้น 4 ≈ ${ppl} คน · ให้ รปภ./ทีมดับเพลิงไปที่ห้องดังกล่าว`;
    $('#bnA').textContent='จำลองเหตุ (DEMO) — ไม่มีเหตุจริง';
    btn.textContent='✅ ยกเลิกการจำลอง / รีเซ็ต';btn.classList.add('reset');
    zone='f4';page=0;featId='C42';renderZones();renderThumbs();renderFeat();
    if(featView){featView.querySelectorAll('.bx.p').forEach(b=>b.classList.add('alert'))}
    if(!QS.get('alarm'))beep();
    setFireMode('facp');
  }else{
    DEV.forEach(d=>{if(d.st==='alarm')d.st='ok'});alarm=null;clearInterval(beepT);
    $('#alarmFx').classList.remove('on');$('#banner').classList.remove('on');
    btn.textContent='🚨 จำลองเหตุเพลิงไหม้';btn.classList.remove('reset');
  }
  renderFire();renderFacp();health();
}
let fireMode=QS.get('fire')==='facp'?'facp':'plan';
function renderFacp(){
  const on=!!alarm;
  const img=$('#facpImg'); if(img) img.src=on?'assets/facp_alarm.jpg':'assets/facp_normal.jpg';
  const st=$('#facpSt'); if(st){st.textContent=on?'FIRE ALARM · ชั้น 4 ห้องเรียนเคมี':'SYSTEM NORMAL';st.style.color=on?'#ff8da3':'#7dffb2'}
  $$('#facpView .ts').forEach(e=>e.textContent=dateISO()+' '+hms(simH()));
}
function setFireMode(m){
  fireMode=m;
  $('#plan').classList.toggle('hidden',m==='facp');
  $('#facpView').classList.toggle('on',m==='facp');
  $('#fFloors').style.opacity=m==='facp'?'.45':'1';
  $$('#fireView button').forEach(b=>b.classList.toggle('on',b.dataset.v===m));
  renderFacp();
}
$$('#fireView button').forEach(b=>b.onclick=()=>setFireMode(b.dataset.v));
$('#fBtn').onclick=()=>setAlarm(!alarm);


/* ---------- ACCESS ---------- */
const DOORS=[{n:'ประตูหน้า (รปภ.)',cam:{img:'gate',zoom:1.5,cx:.45,cy:.62,id:'DC-01'},w:3},{n:'ประตูโรงอาหาร',cam:{img:'canteen',zoom:1.2,cx:.2,cy:.5,id:'DC-02'},w:4},{n:'ห้อง ผอ+ธุรการ',cam:{img:'entrance',id:'DC-03'},w:2},{n:'ระเบียงชั้น 2',cam:{img:'corridor',flip:1,id:'DC-04'},w:2},{n:'ห้องประชุม',cam:{img:'library',zoom:1.2,id:'DC-05'},w:1},{n:'ประตูหลัง',cam:{img:'gate',flip:1,id:'DC-06'},w:1}];
DOORS.forEach(d=>{const c=d.cam;c.n=d.n;c.z='acc';c.zoom=c.zoom||1;c.cx=c.cx||.5;c.cy=c.cy||.5;const hz=.5/c.zoom;c.cx=clamp(c.cx,hz,1-hz);c.cy=clamp(c.cy,hz,1-hz);c.key=c.img+(c.flip?'_f':'');
  const x0=c.cx-hz,y0=c.cy-hz;c.geo=[];detFor(c).forEach((b,i)=>{const [t,x,y,w,h,s]=b;if(t!=='p')return;const X1=(x-x0)*c.zoom,Y1=(y-y0)*c.zoom,X2=X1+w*c.zoom,Y2=Y1+h*c.zoom;const cx1=clamp(X1,0,1),cy1=clamp(Y1,0,1),cx2=clamp(X2,0,1),cy2=clamp(Y2,0,1);if((cx2-cx1)*(cy2-cy1)/((X2-X1)*(Y2-Y1))>.6)c.geo.push({i,t,x:cx1,y:cy1,w:cx2-cx1,h:cy2-cy1,s})});
  hid[c.key]=hid[c.key]||new Set()});
const FN=['สมชาย','สุดา','วิชัย','มาลี','ปรีชา','นภา','อนันต์','กัลยา','ธนากร','ศิริพร','ประเสริฐ','พิมพ์ใจ','ชัยวัฒน์','รัตนา','อรุณ','วรรณา'],LN=['ใจดี','รักษ์ไทย','มั่นคง','สุขสวัสดิ์','แก้วมณี','ทองคำ','บุญมา','เจริญผล'];
const ROLES=[['นักเรียน',60,'ด.ช./ด.ญ.'],['ครู',16,'ครู'],['ผู้ปกครอง',8,'คุณ'],['เจ้าหน้าที่/แม่บ้าน',6,'คุณ'],['ผู้มาติดต่อ',6,'ผู้มาติดต่อ'],['รปภ.',4,'คุณ']];
const wpick=(a,k)=>{let t=a.reduce((s,x)=>s+x[k],0),r=Math.random()*t;for(const x of a){r-=x[k];if(r<=0)return x}return a[0]};
const mask=()=>pick(FN).slice(0,2)+'***  '+pick(LN)[0]+'***';
let AIN=0,AOUT=0,EV=[];
function genEv(h){const d=wpick(DOORS,'w'),r=wpick(ROLES,1);const dirIn=Math.random()<(h<9?.82:h>15?.2:.5);const deny=Math.random()<.06;
  return {t:hms(h),door:d,role:r[0],name:(r[2]==='ผู้มาติดต่อ'?'ผู้มาติดต่อ':r[2])+' '+mask(),dir:deny?'deny':dirIn?'in':'out',note:deny?'บัตรไม่มีสิทธิ์':''}}
function seed(){const h=simH();AIN=Math.round(40+940*sstep(6.3,8.6,h));AOUT=Math.round(h<11?18:30+(h-11)*28);EV=[];for(let i=0;i<9;i++)EV.push(genEv(h-i*.0045));}
function renderAcc(){
  $('#aIn').textContent=fmt(AIN);$('#aOut').textContent=fmt(AOUT);$('#aNow').textContent=fmt(AIN-AOUT);
  const e=EV[0],c=e.door.cam;const el=$('#accCam');buildCam(el,c,true,214,120);
  const co=el.querySelector('.cnt');if(co)co.style.fontSize='12px';
  const col=e.dir==='deny'?'#ff7a93':e.dir==='in'?'#6ee7b7':'#93b4ff';
  $('#lastEv').innerHTML=`<label>เหตุการณ์ล่าสุด · <span class="num">${e.t}</span></label><b style="font-size:16px;white-space:normal;line-height:1.3;color:${col}">${e.dir==='deny'?'⛔ ปฏิเสธ':e.dir==='in'?'⬇ เข้า':'⬆ ออก'}</b><div style="font-size:13px;margin-top:2px">${e.name}</div><small style="margin-top:3px">${e.role} · ${e.door.n}${e.note?' · '+e.note:''}</small><small style="color:#6f84a6">ภาพจากกล้อง ${c.id} (ตัวอย่าง)</small>`;
  $('#log').innerHTML=EV.slice(0,7).map((e,i)=>`<div class="logrow ${i===0&&window.__newEv?'new':''}"><span class="num">${e.t}</span><span>${e.name}<span class="r">${e.role}</span></span><span>${e.door.n}</span><span class="dir ${e.dir}">${e.dir==='in'?'เข้า':e.dir==='out'?'ออก':'ปฏิเสธ'}</span></div>`).join('');
}
function accTick(){
  const n=Math.random()<.75?1:2;window.__newEv=false;
  for(let i=0;i<n;i++){const e=genEv(simH());EV.unshift(e);EV.length=Math.min(EV.length,12);if(e.dir==='in')AIN++;else if(e.dir==='out')AOUT++;window.__newEv=true}
  if(Math.random()<.5){AIN+=RI(0,2)}renderAcc();
}

/* ---------- health + weather ---------- */
function health(){
  const off=CAMS.filter(c=>c.off).length,ft=DEV.filter(d=>d.st==='fault').length,apo=APS.filter(a=>a.off).length,fa=DEV.some(d=>d.st==='alarm');
  const items=off+ft+apo+CAMS.filter(c=>!c.off&&!c.dup&&hasPC(c)&&roomSt(c).st==='hi').length;const H=$('#health');H.className=fa?'alarm':'';
  const sub=[['solar',0],['cctv',off?1:0],['net',apo?1:0],['fire',fa?2:ft?1:0],['acc',0]];
  $('#hSubs').innerHTML=sub.map(s=>`<i title="${s[0]}" style="background:${s[1]===2?'#f43f5e':s[1]===1?'#fbbf24':'#34d399'}"></i>`).join('');
  $('#hT').textContent=fa?'แจ้งเหตุเพลิงไหม้!':'ระบบโดยรวม: ปกติ '+(100-items*1.2).toFixed(0)+'%';
  $('#hS').textContent=fa?'ตรวจสอบตำแหน่งที่แจ้งเหตุ':items+' รายการรอตรวจสอบ';
}
function wxTick(){const t=31.5+1.2*Math.sin(Date.now()/60000)+R(-.1,.1);$('#wxT').textContent=t.toFixed(1)+'°C';$('#wxS').textContent='มีเมฆบางส่วน · ชื้น '+RI(63,68)+'%';const p=RI(20,25);const e=$('#wxP');e.textContent=p;e.className='num c-gr'}

/* ---------- boot ---------- */
if(QS.get('mode')){const mm=QS.get('mode');CAMS.forEach(c=>{if(c.fe){c.mode=mm;computeGeo(c)}})}
/* ---------- themes + solar 3D view ---------- */
const THEMES=[
  {id:'control',n:'ห้องควบคุม',s:'Control room มืด',c:'#0b1424'},
  {id:'corporate',n:'สำนักงาน',s:'สว่าง สุภาพ',c:'#e8eef4'},
  {id:'glass',n:'กระจกไล่สี',s:'Glassmorphism',c:'#5a3cb8'},
  {id:'school',n:'พาสเทลโรงเรียน',s:'อบอุ่น สดใส',c:'#ffd56a'},
  {id:'neon',n:'นีออน',s:'คอนทราสต์สูง',c:'#3cff9a'}
];
function applyTheme(id, persist){
  if(!THEMES.some(t=>t.id===id))id='control';
  document.documentElement.dataset.theme=id;
  if(persist!==false){try{localStorage.setItem('sd-theme',id)}catch(e){}}
  $$('#themeMenu button').forEach(b=>b.classList.toggle('on',b.dataset.theme===id));
  const cur=THEMES.find(t=>t.id===id);
  const tb=$('#themeBtn'); if(tb) tb.textContent='🎨 '+cur.n;
  if(window.Solar3D) Solar3D.applyTheme();
  if(window.__booted){solarTick();netTick();if(window.__indoor!=null)drawTrend(window.__indoor);renderFire();health();}
}
(function buildThemeMenu(){
  const m=$('#themeMenu'); if(!m)return;
  m.innerHTML=THEMES.map(t=>`<button type="button" data-theme="${t.id}"><i style="background:${t.c}"></i><span>${t.n}<small style="display:block;font-weight:400;color:var(--dim)">${t.s}</small></span></button>`).join('');
  m.querySelectorAll('button').forEach(b=>b.onclick=()=>{applyTheme(b.dataset.theme,true);$('#themeWrap').classList.remove('open')});
  $('#themeBtn').onclick=e=>{e.stopPropagation();$('#themeWrap').classList.toggle('open')};
  document.addEventListener('click',()=>$('#themeWrap').classList.remove('open'));
})();
const theme0=QS.get('theme')||(typeof localStorage!=='undefined'&&localStorage.getItem('sd-theme'))||'control';
applyTheme(theme0, !!QS.get('theme'));

let solarMode=QS.get('solar')==='3d'?'3d':'chart';
function setSolarMode(m){
  solarMode=m;
  $('#cSolar').classList.toggle('hidden',m==='3d');
  $('#solarLeg').classList.toggle('hidden',m==='3d');
  $$('#solarView button').forEach(b=>b.classList.toggle('on',b.dataset.v===m));
  if(m==='3d'){const go=()=>{Solar3D.show();if(window.__solarH!=null)Solar3D.setTime(window.__solarH)};if(window.Solar3D)go();else window.addEventListener('solar3d-ready',go,{once:true})}
  else if(window.Solar3D) Solar3D.hide();
}
$$('#solarView button').forEach(b=>b.onclick=()=>setSolarMode(b.dataset.v));

function fsEl(){return document.fullscreenElement||document.webkitFullscreenElement}
function enterFs(el){const n=el||document.documentElement;const fn=n.requestFullscreen||n.webkitRequestFullscreen;if(fn)return fn.call(n)}
function exitFs(){const fn=document.exitFullscreen||document.webkitExitFullscreen;if(fn)return fn.call(document)}
function syncFsBtn(){
  const on=!!fsEl();
  const b=$('#fsBtn');
  if(b){b.textContent=on?'⛶ ออกจากเต็มจอ':'⛶ เต็มจอ';b.classList.toggle('on',on);b.title=on?'ออกจากเต็มจอ (F)':'เต็มจอ (F)'}
  const miniOn=el=>el&&(fsEl()===el);
  const a=$('#featFs'),s=$('#solarFs');
  if(a){a.textContent=miniOn($('#feat'))?'✕':'⛶';a.title=miniOn($('#feat'))?'ออกจากเต็มจอ':'เต็มจอกล้อง (เฉพาะภาพนี้)'}
  if(s){s.textContent=miniOn($('#solar3d'))?'✕':'⛶';s.title=miniOn($('#solar3d'))?'ออกจากเต็มจอ':'เต็มจอโมเดล 3D (เฉพาะแผงนี้)'}
}
function toggleFs(el){
  const cur=fsEl();
  if(cur){if(el&&cur!==el){exitFs()?.then?.(()=>enterFs(el))||enterFs(el);return}return exitFs()}
  return enterFs(el||document.documentElement);
}
$('#fsBtn').onclick=()=>toggleFs();
$('#featFs')&&($('#featFs').onclick=e=>{e.stopPropagation();toggleFs($('#feat'))});
$('#solarFs')&&($('#solarFs').onclick=e=>{e.stopPropagation();toggleFs($('#solar3d'))});
document.addEventListener('fullscreenchange',()=>{syncFsBtn();fit();if(window.Solar3D){Solar3D.applyTheme();}});
document.addEventListener('webkitfullscreenchange',()=>{syncFsBtn();fit();if(window.Solar3D)Solar3D.applyTheme();});
document.addEventListener('keydown',e=>{
  if(e.key!=='f'&&e.key!=='F')return;
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.target&&e.target.closest&&e.target.closest('input,textarea,select,[contenteditable]'))return;
  e.preventDefault();toggleFs();
});
syncFsBtn();


seed();renderNetFloors();renderAps();solarTick();netTick();cctvTick();renderThumbs();renderFeat();renderFire();renderAcc();health();wxTick();clock();
setFireMode(fireMode);
setSolarMode(solarMode);
window.__booted=true;

if(QS.get('alarm'))setAlarm(true);
if(QS.get('dbg'))setTimeout(()=>{const t=$$('.panel').map(p=>p.id+':'+p.scrollHeight+'/'+p.clientHeight).join(' ')+' top:'+$('#top').scrollWidth+'/'+$('#top').clientWidth+' zones:'+$('#zones').scrollWidth+'/'+$('#zones').clientWidth;document.body.insertAdjacentHTML('beforeend','<pre id=dbgout>'+t+'</pre>')},500);
setInterval(()=>{solarTick();netTick();cctvTick();wxTick();health()},3000);
setInterval(accTick,3500);
setInterval(patrol,9000);
})();
