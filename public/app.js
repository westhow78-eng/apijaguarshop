const $=s=>document.querySelector(s),m=$('#m');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const safe=u=>/^https:\/\//.test(u)?esc(u):'';
const TH={waiting:'รอชำระ',expired:'หมดอายุ',match:'ข้อมูลตรง รอร้านยืนยัน',review:'รอร้านตรวจเอง',paid:'ร้านยืนยันแล้ว',rejected:'ร้านปฏิเสธ'};
let S={},adm='';
async function api(p,body){const r=await fetch('/api/'+p,{method:body?'POST':'GET',headers:{authorization:localStorage.t||'','x-admin':encodeURIComponent(adm)},body:body&&JSON.stringify(body)});
const d=await r.json().catch(()=>{const t='เซิร์ฟเวอร์ยังไม่ทำงาน ต้องติดตั้งบน Cloudflare ตาม README';alert(t);throw t});if(!r.ok){alert(d.error);throw d}return d}
for(let n=0;n<30;n++){const e=document.createElement('i'),z=3+Math.random()*9;e.style.cssText=`left:${Math.random()*99}%;width:${z}px;height:${z}px;opacity:${.15+Math.random()*.5};animation-duration:${6+Math.random()*10}s;animation-delay:-${Math.random()*16}s`;document.body.append(e)}
function img(file,max){return new Promise((ok,no)=>{const i=new Image;i.onload=()=>{const k=Math.min(1,max/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*k;c.height=i.height*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);ok(c)};i.onerror=no;i.src=URL.createObjectURL(file)})}
function promptpay(id,amt){const f=(t,v)=>t+String(v.length).padStart(2,'0')+v;
const acc=id.length===10?f('01','0066'+id.slice(1)):f('02',id);
let s=f('00','01')+f('01','12')+f('29',f('00','A000000677010111')+acc)+f('53','764')+f('54',amt)+f('58','TH')+'6304',c=0xffff;
for(const ch of s){c^=ch.charCodeAt(0)<<8;for(let i=0;i<8;i++)c=(c&0x8000?(c<<1)^0x1021:c<<1)&0xffff}
return s+c.toString(16).toUpperCase().padStart(4,'0')}
const logo=s=>s.logo?`<img src="${esc(s.logo)}" width="90" alt="">`:'';
async function route(){
const h=location.hash.slice(1);
if(h==='admin')return admin();
if(h.startsWith('shop-')){const {shop}=await api('shop/'+h.slice(5));
 m.innerHTML=`${logo(shop)}<h1>${esc(shop.name)}</h1><input id="a" type="number" placeholder="จำนวนเงิน (บาท)"><button id="go">สร้างรายการชำระเงิน</button>`;
 $('#go').onclick=async()=>location.hash='pay-'+(await api('shop/'+h.slice(5),{amount:$('#a').value})).id;return}
if(h.startsWith('pay-'))return pay(h.slice(4));
if(h==='dash'||(!h&&!localStorage.t))return localStorage.t?dash():auth();
m.innerHTML=`<div class="hero"><img class="av" src="logo.webp" width="170" height="170" alt=""><h1 class="d3">${esc(S.brand||'JAGUAR SHOP')}</h1><h2>${esc(S.title||'API รับเงินและตรวจสลิปสำหรับร้านของคุณ')}</h2><p>${esc(S.text||'สร้าง QR ตามยอด ตรวจชื่อ ยอด วันที่ เวลา และกันสลิปซ้ำ')}</p><a class="btn" href="#dash">${esc(S.cta||'เริ่มสร้างหน้าร้าน')}</a></div>
<div class="bento"><div class="box" data-z="0"><b>🏪</b>ตั้งค่าร้าน<br>ชื่อร้าน บัญชีรับเงิน ธนาคารหรือวอเล็ท</div><div class="box" data-z="1"><b>🔑</b>API Key<br>ใช้ได้ทั้งเว็บและบอท Discord</div><div class="box" data-z="2"><b>🧾</b>ตรวจสลิป<br>ชื่อ ยอด วันที่ เวลา และสลิปซ้ำ</div></div>`
+(S.buttons||[]).map(b=>`<a class="btn" href="${safe(b.url)}">${esc(b.label)}</a>`).join('')
+(S.banners||[]).map(b=>`<a href="${safe(b.url)}"><img src="${safe(b.image)}" alt=""></a>`).join('');
m.querySelectorAll('[data-z]').forEach(b=>b.onclick=()=>{tab=+b.dataset.z;location.hash='dash'})}
let tab=0;const DOC=`1) สร้างรายการ + QR\nPOST URL/api/v1/orders\n{"amount":100,"ref":"รหัสของคุณ","unique":true}\n-> id, pay_amount, qr_image (data URL), qr_image_url, qr_payload\n\n2) ส่งผลอ่านสลิป (บอทอ่านสลิปเอง ส่ง QR+ข้อความ)\nPOST URL/api/v1/orders/ID/slip\n{"qr":"ข้อความจาก QR บนสลิป","text":"ข้อความ OCR"}\n-> status, checks{name,amount,time}\n\n3) เช็คสถานะ\nGET URL/api/v1/orders/ID\n\nstatus: waiting match review paid rejected expired\nmatch = ชื่อ ยอด เวลา ตรงทั้งหมด แต่ยังไม่ยืนยันว่าเงินเข้า`;
function auth(){m.innerHTML='<h1>สมัครสมาชิก / เข้าสู่ระบบ</h1><p>สมัครแล้วตั้งค่าร้าน เพื่อรับ API Key</p><input id="u" placeholder="ชื่อผู้ใช้"><input id="p" type="password" placeholder="รหัสผ่าน 8 ตัวขึ้นไป"><button id="register">สมัครสมาชิก</button><button class="ghost" id="login">เข้าสู่ระบบ</button>';
for(const k of ['login','register'])$('#'+k).onclick=async()=>{localStorage.t=(await api(k,{u:$('#u').value,p:$('#p').value})).token;dash()}}
async function dash(){
let d;try{d=await api('me')}catch{localStorage.removeItem('t');return auth()}
const s=d.shop||{};
const sw=(id,t,on)=>`<label class="sw">${t}<input id="${id}" type="checkbox" role="switch" ${on?'checked':''}></label>`;
const nx='<button data-go="1">ถัดไป ›</button>',bk='<button class="ghost" data-go="-1">‹ ย้อนกลับ</button>';
m.innerHTML=`<div class="tabs">${['ตั้งค่าร้าน','API','สลิป'].map((t,n)=>`<button data-tab="${n}">${t}</button>`).join('')}</div>
<section data-t="0"><div class="box"><div class="steps"><span></span><span></span><span></span></div>
<div data-s="0"><h2>1. หน้าร้าน</h2>${logo(s)}<input id="name" placeholder="ชื่อร้าน" value="${esc(s.name)}">รูปโปรไฟล์ร้าน<input id="lg" type="file" accept="image/*">${nx}</div>
<div data-s="1"><h2>2. บัญชีรับเงิน</h2><input id="pp" placeholder="เลขพร้อมเพย์" value="${esc(s.pp)}"><input id="first" placeholder="ชื่อ" value="${esc(s.first)}"><input id="last" placeholder="นามสกุล" value="${esc(s.last)}">${bk}${nx}</div>
<div data-s="2"><h2>3. ช่องทางรับเงิน</h2>${sw('bank','🏦 ธนาคาร',s.bank)}${sw('wallet','👛 วอเล็ท (ซองอั่งเปา)',s.wallet)}${bk}<button id="save">${d.shop?'บันทึก':'สร้างหน้าร้าน'}</button></div></div></section>
<section data-t="1"><div class="box">`+(d.slug?`ลิงก์ร้าน<br><a href="#shop-${d.slug}">${location.origin}/#shop-${d.slug}</a><p>API Key<br><code>${d.apikey}</code></p></p>ส่ง header <code>x-api-key</code> จากเซิร์ฟเวอร์หรือบอทของคุณ ห้ามใส่ในหน้าเว็บที่ลูกค้าเปิดดูได้<pre>${esc(DOC.replace(/URL/g,location.origin))}</pre>`:'ตั้งค่าร้านให้เสร็จก่อน จึงจะได้ลิงก์และคีย์')+`</div></section>
<section data-t="2"><p>ดูว่าเงินเข้าจริงก่อนกดยืนยัน</p>`
+(d.orders.map(o=>`<div class="box">${o.amount} บาท: ${TH[o.status]}${o.memo?' | '+esc(o.memo):''}<br>${o.slip&&o.slip.startsWith('data:')?`<img src="${esc(o.slip)}" width="200">`:`<a href="${safe(o.slip)}" target="_blank" rel="noopener">เปิดซองอั่งเปา</a>`}<br>${['match','review'].includes(o.status)?`<button data-id="${o.id}" data-ok="1">ยืนยัน</button><button class="ghost" data-id="${o.id}">ปฏิเสธ</button>`:''}</div>`).join('')||'<div class="box">ยังไม่มีสลิป</div>')+'</section><button class="ghost" id="out">ออกจากระบบ</button>';
let step=0;const show=()=>{m.querySelectorAll('[data-t]').forEach(e=>e.hidden=+e.dataset.t!==tab);m.querySelectorAll('[data-tab]').forEach(e=>e.className=+e.dataset.tab===tab?'':'ghost');m.querySelectorAll('[data-s]').forEach(e=>e.hidden=+e.dataset.s!==step);m.querySelectorAll('.steps span').forEach((e,n)=>e.className=n<=step?'on':'')};
m.querySelectorAll('[data-tab]').forEach(e=>e.onclick=()=>{tab=+e.dataset.tab;show()});m.querySelectorAll('[data-go]').forEach(e=>e.onclick=()=>{step+=+e.dataset.go;show()});show();
$('#save').onclick=async()=>{const f=$('#lg').files[0];const v={logo:f?(await img(f,256)).toDataURL('image/jpeg',.8):s.logo};
for(const k of ['name','pp','first','last'])v[k]=$('#'+k).value.trim();v.bank=$('#bank').checked;v.wallet=$('#wallet').checked;await api('me/shop',v);tab=1;dash()};
$('#out').onclick=()=>{localStorage.removeItem('t');auth()};
m.querySelectorAll('[data-id]').forEach(b=>b.onclick=async()=>{await api('me/decide',{id:b.dataset.id,ok:!!b.dataset.ok});dash()})}
async function pay(id){
const d=await api('pay/'+id),s=d.shop;
m.innerHTML=`${logo(s)}<h2>${esc(s.name)}: ${d.amount} บาท</h2><p>สถานะ: ${TH[d.status]}</p>`;
if(d.status!=='waiting')return;
if(s.bank){m.insertAdjacentHTML('beforeend',`<div id="qr"></div><p>ผู้รับ: ${esc(s.first)} ${esc(s.last)}</p>อัปโหลดสลิป<input id="f" type="file" accept="image/*"><p id="w"></p>`);
 new QRCode($('#qr'),{text:d.qr,width:220,height:220});
 $('#f').onchange=async()=>{$('#w').textContent='กำลังอ่านสลิป รอสักครู่';const c=await img($('#f').files[0],1400),px=c.getContext('2d').getImageData(0,0,c.width,c.height);
  const qr=jsQR(px.data,c.width,c.height);if(!qr)return $('#w').textContent='อ่าน QR บนสลิปไม่ได้ ลองรูปที่ชัดกว่านี้';
  const {data}=await Tesseract.recognize(c,'tha+eng');await api('pay/'+id,{qr:qr.data,text:data.text,slip:c.toDataURL('image/jpeg',.6)});pay(id)}}
if(s.wallet){m.insertAdjacentHTML('beforeend','<div class="box">หรือจ่ายด้วยซองอั่งเปา TrueMoney<input id="e" placeholder="https://gift.truemoney.com/campaign/?v=..."><button id="se">ส่งซอง</button></div>');
 $('#se').onclick=async()=>{await api('pay/'+id,{envelope:$('#e').value.trim()});pay(id)}}}
function admin(){
m.innerHTML='<h2>หลังบ้านแอดมิน</h2><input id="k" type="password" placeholder="รหัสแอดมิน"><button id="in">เข้าหลังบ้าน</button>';
$('#in').onclick=async()=>{adm=$('#k').value;const {users}=await api('admin/users');
const F={brand:'ชื่อเว็บ',title:'หัวข้อหน้าหลัก',text:'ข้อความ',cta:'ข้อความปุ่มเริ่ม',discord:'ลิงก์ Discord (https://)',color:'สีหลัก เช่น #1e90ff',ogTitle:'หัวข้อตอนวางลิงก์',ogDesc:'คำอธิบายตอนวางลิงก์',ogImage:'ลิงก์รูปแบนเนอร์ตอนวางลิงก์ (https://)'};
const L=(a,k)=>(a||[]).map(x=>x[k]+' | '+x.url).join('\n');
m.innerHTML='<h2>แก้หน้าเว็บ</h2>'+Object.entries(F).map(([k,l])=>`<label>${l}</label><input id="${k}" value="${esc(S[k])}">`).join('')
+`ปุ่ม (บรรทัดละ: ชื่อปุ่ม | ลิงก์)<textarea id="bt">${esc(L(S.buttons,'label'))}</textarea>แบนเนอร์ (บรรทัดละ: ลิงก์รูป | ลิงก์ปลายทาง)<textarea id="bn">${esc(L(S.banners,'image'))}</textarea><button id="sv">บันทึก</button><h2>สมาชิก</h2>`
+users.map(u=>`<div class="box">${esc(u.u)} <button data-u="${u.id}">${u.banned?'ปลดแบน':'แบน'}</button></div>`).join('');
$('#sv').onclick=async()=>{const rows=(i,k)=>$('#'+i).value.split('\n').filter(x=>x.trim()).map(x=>{const [a,u]=x.split('|');return{[k]:a.trim(),url:(u||'').trim()}});
const v={buttons:rows('bt','label'),banners:rows('bn','image')};for(const k in F)v[k]=$('#'+k).value;await api('admin/settings',v);S=v;skin();alert('บันทึกแล้ว')};
m.querySelectorAll('[data-u]').forEach(b=>b.onclick=async()=>{await api('admin/ban',{id:+b.dataset.u});b.textContent='อัปเดตแล้ว'})}}
function skin(){$('#brand').textContent=S.brand||'JAGUAR SHOP';if(/^#[0-9a-f]{6}$/i.test(S.color))document.documentElement.style.setProperty('--c',S.color);const a=$('#dc');a.hidden=!/^https:\/\//.test(S.discord);if(!a.hidden)a.href=S.discord}
addEventListener('hashchange',route);
api('settings').catch(()=>({})).then(s=>{S=s;skin();route()});
