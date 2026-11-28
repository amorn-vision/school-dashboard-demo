import re
h=open('index.html',encoding='utf8').read();a=open('app.js',encoding='utf8').read()
def rh(x,y):
    global h
    assert x in h,x
    h=h.replace(x,y,1)
def ra(x,y):
    global a
    assert x in a,x
    a=a.replace(x,y,1)
# ---- HTML
i=h.index('<div class="kpis" style="grid-template-columns:1.25fr');j=h.index('</section>',i)
h=h[:i]+'''<div class="kpis" style="grid-template-columns:1.5fr .8fr .8fr 1.3fr;margin-bottom:6px">
    <div class="k" style="border-color:#145d3a"><label>คนในอาคารตอนนี้ · AI นับจากกล้อง</label><b class="num c-gr" id="cTot" style="font-size:25px">0<em>คน</em></b></div>
    <div class="k"><label>กล้องออนไลน์</label><b class="num" id="cOn" style="font-size:25px">0</b></div>
    <div class="k"><label>กล้องออฟไลน์</label><b class="num c-rd" id="cOff" style="font-size:25px">0</b></div>
    <div class="k" id="cAlK"><label>แจ้งเตือนเกณฑ์จำนวนคน</label><b class="num" id="cAl" style="font-size:25px">0<em>ห้อง</em></b></div>
   </div>
   <div class="chips" id="zones" style="margin-bottom:6px;flex-wrap:nowrap"></div>
   <div id="feat" style="height:402px;border-radius:8px"></div>
   <div class="thumbs" id="thumbs" style="margin-top:6px"></div>
   <div class="hero">
    <div class="hh"><span>👥 People Counting in Area <small>นับคนตามพื้นที่ · สูงสุด 4 โซนต่อกล้อง · ตั้งเกณฑ์ min / max ได้</small></span><span id="pcAl" class="pcal"></span></div>
    <div class="hb">
     <div id="pcList"></div>
     <div class="side">
      <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--dim)"><span>แนวโน้มจำนวนคนในอาคารวันนี้</span><span id="pcPeak"></span></div>
      <canvas id="cTrend" width="520" height="190" style="height:95px"></canvas>
      <div id="pcEdit"></div>
     </div>
    </div>
   </div>
  </div>
 '''+h[j:]
rh("</style>",'''.hero{margin-top:6px;border:1px solid #1f5a52;border-radius:10px;background:linear-gradient(180deg,rgba(16,64,58,.28),rgba(8,16,30,.6))}
.hero .hh{display:flex;justify-content:space-between;align-items:center;padding:4px 10px;border-bottom:1px solid #1b3d42;font-weight:700;font-size:14.5px;color:#a7f3d0}
.hero .hh small{font-weight:400;font-size:11.5px;color:var(--dim);margin-left:6px}
.pcal{font-size:12px;padding:1px 9px;border-radius:999px;background:#0b2a22;color:#6ee7b7;border:1px solid #14543f;font-weight:600}
.pcal.bad{background:#3a0a18;color:#fda4b5;border-color:#9f1239;animation:fl 1s steps(2) infinite}
.hero .hb{display:grid;grid-template-columns:416px 1fr;gap:10px;padding:6px 10px}
.pr{display:grid;grid-template-columns:128px 118px 34px 56px 72px;gap:5px;align-items:center;font-size:12px;padding:1px 4px;border-radius:6px;cursor:pointer;line-height:1.25;white-space:nowrap}
.pr.hd{color:var(--dim);font-size:11px;cursor:default}
.pr:not(.hd):hover{background:rgba(255,255,255,.05)}
.pr.sel{outline:1px solid var(--cy)}
.pr.bad{background:rgba(244,63,94,.16);outline:1px solid #b4234a}
.pr .zc{display:flex;gap:3px}.pr .zc i{font-style:normal;font-size:10.5px;padding:0 4px;border-radius:4px;background:#0a1a2c;border:1px solid #1f3454;min-width:28px;text-align:center}
.pr .zc i.x{background:#4a0f20;border-color:#e11d48;color:#ffd1da}
.pr .zc i.z{opacity:.35}
.pr .s{font-size:11px;font-weight:600;border-radius:999px;text-align:center;padding:0 4px}
.pr .s.ok{background:#0b2a22;color:#6ee7b7}.pr .s.hi{background:#c0153a;color:#fff;animation:fl 1s steps(2) infinite}.pr .s.lo{background:#1b2a50;color:#9db8ff}
.thr input{width:48px;background:#08111f;border:1px solid #2a4472;color:#e7f0ff;border-radius:6px;font:600 12px 'Noto Sans Thai',sans-serif;padding:1px 4px;text-align:center}
.zone{position:absolute;border:2px dashed #38e8c6;background:rgba(56,232,198,.06);pointer-events:none;transition:background .3s}
.zone b{position:absolute;left:3px;top:2px;font:700 11.5px 'Noto Sans Thai',sans-serif;color:#021;background:#38e8c6;padding:0 5px;border-radius:3px}
.zone.x{border-color:#ff3b5c;background:rgba(255,59,92,.14)}.zone.x b{background:#ff3b5c;color:#fff}
.cam.thrbad{box-shadow:0 0 0 2px #ff3b5c,0 0 18px rgba(255,59,92,.6)}
.cam .warn{position:absolute;left:50%;top:30px;transform:translateX(-50%);background:rgba(190,18,60,.92);color:#fff;font:700 14px 'Noto Sans Thai',sans-serif;padding:3px 14px;border-radius:8px;border:1px solid #ffb3c1;animation:fl 1s steps(2) infinite;white-space:nowrap}
.cam .cnt.bad{border-color:#ff3b5c;color:#ffd1da;background:rgba(190,18,60,.8)}
</style>''')
rh('ห้องเรียน = กล้อง Fisheye 360° · ตรวจจับคนด้วย YOLOv8','ห้องเรียน = กล้อง Fisheye 360° · AI นับคนในพื้นที่')
# ---- JS
# thresholds + zones
ra("function computeGeo(c){",'''const FEZ=[['A',.219,0,.5,.5],['B',.5,0,.781,.5],['C',.219,.5,.5,1],['D',.5,.5,.781,1]];
const ZDEF={'CAM-102':[['ชั้นหนังสือ',0,0,.5,1],['โต๊ะอ่านหนังสือ',.5,0,1,1]],'CAM-501':[['A',0,0,.5,.5],['B',.5,0,1,.5],['C',0,.5,.5,1],['D',.5,.5,1,1]],'CAM-502':[['ฝั่งซ้าย',0,0,.5,1],['ฝั่งขวา',.5,0,1,1]],'CAM-101':[['ทางเดิน',0,0,1,1]],'CAM-103':[['หน้าประตู',0,0,1,1]],'CAM-601':[['ประตู',.3,.3,.75,.9],['ถนน',0,.4,.3,1]]};
const THR0=(c)=>c.fe?(c.id==='CAM-301'?{min:5,max:24,zmax:6}:{min:5,max:32,zmax:12}):c.id==='CAM-102'?{min:2,max:40,zmax:20}:c.id==='CAM-501'?{min:0,max:150,zmax:70}:c.id.match(/^CAM-(101|203|303|403)$/)?{min:0,max:12,zmax:12}:{min:0,max:30,zmax:30};
let THR={};try{THR=JSON.parse(localStorage.getItem('sd-thr-v1')||'{}')}catch(e){}
const thrOf=c=>Object.assign(THR0(c),THR[c.id]||{});
const hasPC=c=>c.z!=='out'||c.id==='CAM-601';
function zonesOf(c){return c.fe?FEZ:(ZDEF[c.id]||null)}
function computeGeo(c){''')
ra("const camVeh=","""function zoneCounts(c){const zs=zonesOf(c);if(!zs||c.off)return null;
  const src=c.fe?(window.DET[c.cntKey]||[]).map((b,i)=>({t:b[0],x:b[1],y:b[2],w:b[3],h:b[4],i})).filter(b=>!hid[c.cntKey].has(b.i)):c.geo.filter(b=>!hid[c.key].has(b.i));
  return zs.slice(0,4).map(z=>src.filter(b=>b.t==='p'&&b.x+b.w/2>=z[1]&&b.x+b.w/2<z[3]&&b.y+b.h/2>=z[2]&&b.y+b.h/2<z[4]).length)}
function roomSt(c){const n=camCount(c),t=thrOf(c);return {n,t,st:n>t.max?'hi':n<t.min?'lo':'ok'}}
const camVeh=""")
# zone overlay in buildCam
ra("  mk('ov tl'","""  el._zones=[];
  if(!small&&!c.off&&zonesOf(c)&&(!c.fe||c.mode==='fish')&&zonesOf(c).length>1)zonesOf(c).slice(0,4).forEach(z=>{const d=mk('zone','<b></b>');d.style.cssText=`left:${z[1]*100}%;top:${z[2]*100}%;width:${(z[3]-z[1])*100}%;height:${(z[4]-z[2])*100}%`;d._n=z[0];el._zones.push(d)});
  if(!small&&!c.off){el._warn=mk('warn');el._warn.style.display='none'}
  mk('ov tl'""")
# updCam additions
ra("  const n=camCount(c),v=camVeh(c);el.querySelector('.cnt').innerHTML='👤 '+n+(v?' · 🚗 '+v:'');",
"""  const n=camCount(c),v=camVeh(c);const cn=el.querySelector('.cnt');cn.innerHTML='👤 '+n+(v?' · 🚗 '+v:'');
  const rs=roomSt(c);cn.classList.toggle('bad',rs.st==='hi');el.classList.toggle('thrbad',rs.st==='hi'&&!small);
  if(el._warn){el._warn.style.display=rs.st==='hi'?'':'none';el._warn.textContent='⚠ จำนวนคนเกินเกณฑ์สูงสุด '+rs.n+' / '+rs.t.max+' คน'}
  if(el._zones&&el._zones.length){const zc=zoneCounts(c)||[];el._zones.forEach((d,i)=>{const x=zc[i]>thrOf(c).zmax;d.classList.toggle('x',x);d.firstChild.textContent=(d._n.length<3?'โซน ':'')+d._n+' · '+zc[i]+' / '+thrOf(c).zmax})}""")
# thumbs per 4
ra("const per=8;","const per=4;")
ra("Math.floor(idx/8)","Math.floor(idx/4)")
# cctvTick replace tail
i=a.index("  $('#cTot').innerHTML=indoor");j=a.index("  renderZones();\n}",i)
a=a[:i]+"""  $('#cTot').innerHTML=indoor+'<em>คน</em>';
  window.__indoor=indoor;renderHero(indoor);
"""+a[j:]
# hero functions before cctvTick
ra("function cctvTick(){",r'''function prof(h){return sstep(6.4,8,h)*(1-sstep(15.7,16.9,h))*(1+.1*Math.exp(-Math.pow((h-12.2)/.8,2)))+.02}
function renderHero(indoor){
  const rooms=CAMS.filter(c=>!c.off&&!c.dup&&hasPC(c)).map(c=>({c,r:roomSt(c)}));
  const bad=rooms.filter(x=>x.r.st==='hi').length+rooms.filter(x=>x.r.st==='lo').length;
  $('#cAl').innerHTML=bad+'<em>ห้อง</em>';$('#cAl').className='num '+(bad?'c-rd':'c-gr');$('#cAlK').style.borderColor=bad?'#9f1239':'';
  const pa=$('#pcAl');pa.className='pcal'+(bad?' bad':'');pa.textContent=bad?'⚠ '+bad+' ห้องเกินเกณฑ์':'✓ ทุกห้องอยู่ในเกณฑ์';
  let list=rooms.slice();if(zone!=='all')list=list.filter(x=>x.c.z===zone);
  list.sort((p,q)=>(q.r.st!=='ok')-(p.r.st!=='ok')||q.r.n-p.r.n);
  const hdr='<div class="pr hd"><span>ห้อง / พื้นที่</span><span>จำนวนรายโซน (สูงสุด 4)</span><span>รวม</span><span>เกณฑ์</span><span style="text-align:center">สถานะ</span></div>';
  $('#pcList').innerHTML=hdr+list.slice(0,7).map(({c,r})=>{const zs=zonesOf(c),zc=zoneCounts(c);const zh=zs&&zs.length>1?zs.slice(0,4).map((z,i)=>`<i class="num ${zc[i]>thrOf(c).zmax?'x':''}">${(z[0].length<3?z[0]:'•')} ${zc[i]}</i>`).join(''):'<i class="z">—</i>';
    const stt=r.st==='hi'?['hi','เกินเกณฑ์']:r.st==='lo'?['lo','ต่ำกว่าเกณฑ์']:['ok','ปกติ'];
    return `<div class="pr ${r.st==='hi'?'bad':''} ${c.id===featId?'sel':''}" data-c="${c.id}"><span title="${c.n}">${c.n}</span><span class="zc">${zh}</span><b class="num" style="text-align:right">${r.n}</b><span class="num" style="color:var(--dim)">${r.t.min}–${r.t.max}</span><span class="s ${stt[0]}">${stt[1]}</span></div>`}).join('')+(list.length>7?`<div style="font-size:11px;color:var(--dim);padding:1px 4px">+ อีก ${list.length-7} ห้อง (เลือกโซนเพื่อดูทั้งหมด)</div>`:'');
  $$('#pcList .pr[data-c]').forEach(e=>e.onclick=()=>{const c=camById(e.dataset.c);if(zone!=='all'&&c.z!==zone)zone=c.z;featId=c.id;pausedUntil=Date.now()+40000;page=0;renderZones();renderThumbs();renderFeat()});
  drawTrend(indoor);
}
function drawTrend(indoor){
  const hN=simH();const {x,w,h}=hiDPI($('#cTrend'));const L=30,Rr=6,Tp=8,B=16,pw=w-L-Rr,ph=h-Tp-B;const X=t=>L+(t-6)/12*pw;
  const K=prof(hN)>.3?indoor/prof(hN):300;const Y=v=>Tp+ph-v/(Math.ceil(K*1.25/50)*50)*ph;const YM=Math.ceil(K*1.25/50)*50;
  x.font='10px "Noto Sans Thai",sans-serif';x.fillStyle='#6f84a6';x.strokeStyle='#17263e';x.lineWidth=1;
  for(let v=0;v<=YM;v+=YM/2){x.beginPath();x.moveTo(L,Y(v));x.lineTo(w-Rr,Y(v));x.stroke();x.textAlign='right';x.fillText(Math.round(v),L-4,Y(v)+3)}
  x.textAlign='center';for(let t=6;t<=18;t+=3)x.fillText(pad(t)+':00',X(t),h-3);
  const f=t=>K*prof(t)*(1+.02*Math.sin(t*9));
  const path=(a0,b0)=>{x.beginPath();for(let t=a0;t<=b0+1e-9;t+=.1){t===a0?x.moveTo(X(t),Y(f(t))):x.lineTo(X(t),Y(f(t)))}};
  const hn=clamp(hN,6,18);x.setLineDash([3,3]);x.strokeStyle='rgba(56,232,198,.4)';x.lineWidth=1.5;path(hn,18);x.stroke();x.setLineDash([]);
  path(6,hn);x.lineTo(X(hn),Y(0));x.lineTo(X(6),Y(0));x.closePath();const g=x.createLinearGradient(0,Tp,0,Tp+ph);g.addColorStop(0,'rgba(56,232,198,.5)');g.addColorStop(1,'rgba(56,232,198,.03)');x.fillStyle=g;x.fill();
  x.strokeStyle='#38e8c6';x.lineWidth=2;path(6,hn);x.stroke();
  x.fillStyle='#fff';x.beginPath();x.arc(X(hn),Y(indoor),3.5,0,7);x.fill();
  let pk=0,pt=6;for(let t=6;t<=hn;t+=.1){if(f(t)>pk){pk=f(t);pt=t}}
  $('#pcPeak').textContent='สูงสุด '+Math.round(Math.max(pk,indoor))+' คน @'+hms(pt).slice(0,5);
}
function renderEdit(){const c=camById(featId);const t=thrOf(c);const el=$('#pcEdit');
  if(c.off||!hasPC(c)){el.innerHTML='';return}
  el.innerHTML=`<div class="thr" style="margin-top:4px;border-top:1px solid #1b3d42;padding-top:5px;font-size:12px"><div style="color:var(--dim);margin-bottom:3px">⚙ ตั้งเกณฑ์จำนวนคน · <b style="color:#dbe7f7">${c.n}</b></div>
   <span style="color:#7aa7ff">ต่ำสุด</span> <input id="thMin" type="number" min="0" value="${t.min}"> &nbsp; <span style="color:#ff8da3">สูงสุด</span> <input id="thMax" type="number" min="1" value="${t.max}"> <span style="color:var(--dim);font-size:11px"> คน · แจ้งเตือนเมื่อเกิน/ต่ำกว่า</span></div>`;
  const sv=()=>{THR[c.id]={min:+$('#thMin').value||0,max:+$('#thMax').value||1};try{localStorage.setItem('sd-thr-v1',JSON.stringify(THR))}catch(e){}cctvTick()};
  $('#thMin').oninput=sv;$('#thMax').oninput=sv}
function cctvTick(){''')
# renderFeat: call renderEdit
ra("featView=el;\n  if(c.fe&&!c.off){","featView=el;renderEdit();\n  if(c.fe&&!c.off){")
# health: include threshold alerts
ra("const items=off+ft+apo;","const items=off+ft+apo+CAMS.filter(c=>!c.off&&!c.dup&&hasPC(c)&&roomSt(c).st==='hi').length;")
ra("let zone=QS.get('zone')||'all',featId=QS.get('cam')||'CAM-201'","let zone=QS.get('zone')||'all',featId=QS.get('cam')||'CAM-301'")
open('index.html','w',encoding='utf8').write(h);open('app.js','w',encoding='utf8').write(a)
