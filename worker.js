import qrcode from 'qrcode-generator';
const J=(d,s=200)=>Response.json(d,{status:s});
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
const rnd=(n=16)=>hex(crypto.getRandomValues(new Uint8Array(n)));
async function hash(p,salt){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(p),'PBKDF2',false,['deriveBits']);
return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode(salt),iterations:100000},k,256));}
const norm=s=>String(s||'').replace(/นางสาว|น\.ส\.|นาย|นาง|\s/g,'').toLowerCase();
const EXP=18e5,MON={'มค':0,'กพ':1,'มีค':2,'เมย':3,'พค':4,'มิย':5,'กค':6,'สค':7,'กย':8,'ตค':9,'พย':10,'ธค':11};
function slipTime(t){const m=t.replace(/\./g,'').replace(/[ \t]+/g,' ').match(/(\d{1,2}) ?(มค|กพ|มีค|เมย|พค|มิย|กค|สค|กย|ตค|พย|ธค) ?(\d{2,4})[^\d]{0,5}(\d{1,2}):(\d{2})/);
 if(!m)return null;let y=+m[3];y=(y<100?y+2500:y)-543;return Date.UTC(y,MON[m[2]],+m[1],+m[4]-7,+m[5]);}
const check=(t,s,pay,created)=>{
 const nums=(t.replace(/,/g,'').match(/\d+\.\d{2}/g)||[]),ts=slipTime(t);
 const r={name:!!norm(s.first)&&!!norm(s.last)&&norm(t).includes(norm(s.first)+norm(s.last).slice(0,1)),amount:nums.includes(pay),
  time:ts!==null&&ts>=created-6e4&&ts<=created+EXP+6e4&&ts<=Date.now()+12e4};
 r.ok=r.name&&r.amount&&r.time;return r;};
const pp=(id,amt)=>{const f=(t,v)=>t+String(v.length).padStart(2,'0')+v;
 let s=f('00','01')+f('01','12')+f('29',f('00','A000000677010111')+(id.length===10?f('01','0066'+id.slice(1)):f('02',id)))+f('53','764')+f('54',amt)+f('58','TH')+'6304',c=0xffff;
 for(const ch of s){c^=ch.charCodeAt(0)<<8;for(let i=0;i<8;i++)c=(c&0x8000?(c<<1)^0x1021:c<<1)&0xffff}
 return s+c.toString(16).toUpperCase().padStart(4,'0');};
const gif=t=>{const q=qrcode(0,'M');q.addData(t);q.make();return q.createDataURL(8,4);};
const view=o=>({id:o.id,status:o.status==='waiting'&&o.created+EXP<Date.now()?'expired':o.status,amount:o.amount,pay_amount:o.pay||o.amount,ref:o.memo,checks:o.checks?JSON.parse(o.checks):null,expires_at:new Date(o.created+EXP).toISOString()});
export default{async fetch(req,env){
const url=new URL(req.url),p=url.pathname,m=req.method,db=env.DB;
const q=(s,...a)=>db.prepare(s).bind(...a);
try{
if(p==='/'){const S=JSON.parse((await q('SELECT v FROM settings WHERE id=1').first())?.v||'{}');
 const e=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
 const img=/^https:/.test(S.ogImage)?S.ogImage:url.origin+'/banner.png';
 const og=`<meta property="og:title" content="${e(S.ogTitle||'JAGUAR SHOP')}"><meta property="og:description" content="${e(S.ogDesc||'ระบบรับเงินและคัดสลิปสำหรับร้านค้า')}"><meta property="og:image" content="${e(img)}"><meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#1e90ff">`;
 const h=await (await env.ASSETS.fetch(req)).text();
 return new Response(h.replace('<!--og-->',()=>og),{headers:{'content-type':'text/html;charset=utf-8'}});}
const b=m==='POST'?await req.json():{};
if(p==='/api/settings')return J(JSON.parse((await q('SELECT v FROM settings WHERE id=1').first())?.v||'{}'));
if(p.startsWith('/api/admin/')){
 if(!env.ADMIN_KEY||req.headers.get('x-admin')!==encodeURIComponent(env.ADMIN_KEY))return J({error:'รหัสแอดมินไม่ถูกต้อง'},401);
 if(p==='/api/admin/settings')await q('INSERT OR REPLACE INTO settings VALUES(1,?)',JSON.stringify(b)).run();
 if(p==='/api/admin/ban')await q('UPDATE users SET banned=1-banned WHERE id=?',b.id).run();
 return J({users:(await q('SELECT id,u,banned FROM users').all()).results});
}
if(p==='/api/register'||p==='/api/login'){
 const u=String(b.u||'').trim(),pw=String(b.p||'');
 if(!/^\w{3,20}$/.test(u)||pw.length<8)return J({error:'ชื่อผู้ใช้ 3-20 ตัว (อังกฤษ/เลข) รหัสผ่าน 8 ตัวขึ้นไป'},400);
 if(p==='/api/register'){const s=rnd();
  try{await q('INSERT INTO users(u,pw,salt) VALUES(?,?,?)',u,await hash(pw,s),s).run();}catch{return J({error:'ชื่อนี้ถูกใช้แล้ว'},400);}}
 const r=await q('SELECT * FROM users WHERE u=?',u).first();
 if(!r||r.banned||r.pw!==await hash(pw,r.salt))return J({error:'เข้าสู่ระบบไม่ได้'},401);
 const t=rnd(32);await q('INSERT INTO sessions VALUES(?,?,?)',t,r.id,Date.now()+6048e5).run();
 return J({token:t});
}
const newOrder=async(u,a,opt={})=>{a=Number(a);if(!(a>=1&&a<=1e6))return J({error:'จำนวนเงินไม่ถูกต้อง'},400);
 const s=JSON.parse(u.shop||'null');if(!s||!s.bank)return J({error:'ร้านยังไม่ได้เปิดรับธนาคาร'},400);
 let pay=a.toFixed(2);
 if(opt.unique){for(let n=0;n<30;n++){const c=(a+(1+Math.floor(Math.random()*99))/100).toFixed(2);
  if(!await q("SELECT 1 FROM orders WHERE uid=? AND pay=? AND status='waiting' AND created>?",u.id,c,Date.now()-EXP).first()){pay=c;break}}}
 const id=rnd(12),now=Date.now(),qr=pp(s.pp,pay);
 await q('INSERT INTO orders(id,uid,amount,created,pay,memo) VALUES(?,?,?,?,?,?)',id,u.id,a.toFixed(2),now,pay,String(opt.ref||'').slice(0,100)).run();
 const img=gif(qr);
 return J({id,status:'waiting',amount:a.toFixed(2),pay_amount:pay,ref:opt.ref||'',expires_at:new Date(now+EXP).toISOString(),qr_payload:qr,qr_image:img,qr_image_url:url.origin+'/api/qr/'+id+'.gif',pay_url:url.origin+'/#pay-'+id});};
const submit=async(o,shop,b)=>{
 if(o.status!=='waiting')return J({error:'รายการนี้ส่งหลักฐานแล้ว'},400);
 if(o.created+EXP<Date.now())return J({error:'รายการหมดอายุ กรุณาสร้างใหม่'},400);
 let ref,status='review',checks=null;
 if(b.envelope){
  const c=String(b.envelope).match(/^https:\/\/gift\.truemoney\.com\/campaign\/?\?v=(\w+)$/);
  if(!shop.wallet||!c)return J({error:'ลิงก์ซองไม่ถูกต้อง'},400);ref='env:'+c[1];b.slip=b.envelope;
 }else{
  if(!shop.bank||!b.qr||String(b.slip||'').length>7e5)return J({error:'ข้อมูลสลิปไม่ถูกต้อง หรืออ่าน QR ไม่ได้'},400);
  ref=String(b.qr);checks=check(String(b.text||''),shop,o.pay||o.amount,o.created);if(checks.ok)status='match';
 }
 try{await q("UPDATE orders SET status=?,ref=?,slip=?,checks=? WHERE id=? AND status='waiting'",status,ref,b.slip||'',checks&&JSON.stringify(checks),o.id).run();}
 catch{return J({error:'สลิปหรือซองนี้ถูกใช้แล้ว'},409);}
 return J({id:o.id,status,checks});};
let x;
if(x=p.match(/^\/api\/shop\/(\w+)$/)){
 const s=await q('SELECT id,shop FROM users WHERE slug=? AND banned=0',x[1]).first();
 if(!s)return J({error:'ไม่พบร้าน'},404);
 return m==='POST'?newOrder(s,b.amount):J({shop:JSON.parse(s.shop)});
}
if(x=p.match(/^\/api\/pay\/(\w+)$/)){
 const o=await q('SELECT o.*,u.shop FROM orders o JOIN users u ON u.id=o.uid WHERE o.id=? AND u.banned=0',x[1]).first();
 if(!o)return J({error:'ไม่พบรายการ'},404);
 const shop=JSON.parse(o.shop);
 if(m!=='POST')return J({amount:o.pay||o.amount,status:view(o).status,shop,qr:shop.bank?pp(shop.pp,o.pay||o.amount):''});
 return submit(o,shop,b);
}
if(x=p.match(/^\/api\/qr\/(\w+)\.gif$/)){const o=await q('SELECT o.pay,o.amount,u.shop FROM orders o JOIN users u ON u.id=o.uid WHERE o.id=?',x[1]).first();
 if(!o)return J({error:'ไม่พบ'},404);
 return new Response(Uint8Array.from(atob(gif(pp(JSON.parse(o.shop).pp,o.pay||o.amount)).split(',')[1]),c=>c.charCodeAt(0)),{headers:{'content-type':'image/gif','cache-control':'public,max-age=3600'}});}
const key=req.headers.get('x-api-key');
if(key){
 const s=await q('SELECT id,shop FROM users WHERE apikey=? AND banned=0',key).first();
 if(!s)return J({error:'API Key ไม่ถูกต้อง'},401);
 if(p==='/api/v1/orders'&&m==='POST')return newOrder(s,b.amount,{ref:b.ref,unique:b.unique});
 if(x=p.match(/^\/api\/v1\/orders\/(\w+)(\/slip)?$/)){
  const o=await q('SELECT * FROM orders WHERE id=? AND uid=?',x[1],s.id).first();
  if(!o)return J({error:'ไม่พบรายการ'},404);
  return x[2]&&m==='POST'?submit(o,JSON.parse(s.shop),b):J(view(o));}
}
const me=await q('SELECT u.* FROM sessions s JOIN users u ON u.id=s.uid WHERE s.t=? AND s.exp>? AND u.banned=0',req.headers.get('authorization')||'',Date.now()).first();
if(!me)return J({error:'กรุณาเข้าสู่ระบบ'},401);
if(p==='/api/me/shop'){
 if(!b.name||!b.first||!b.last||!/^(\d{10}|\d{13})$/.test(b.pp)||!(b.bank||b.wallet)||String(b.logo||'').length>2e5)return J({error:'กรอกข้อมูลให้ครบ (พร้อมเพย์ 10 หรือ 13 หลัก)'},400);
 me.shop=JSON.stringify(b);me.slug||=rnd(6);me.apikey||='jg_'+rnd(24);
 await q('UPDATE users SET shop=?,slug=?,apikey=? WHERE id=?',me.shop,me.slug,me.apikey,me.id).run();
}
if(p==='/api/me/decide')await q("UPDATE orders SET status=? WHERE id=? AND uid=? AND status IN('match','review')",b.ok?'paid':'rejected',b.id,me.id).run();
const orders=(await q("SELECT id,COALESCE(pay,amount) AS amount,status,slip,memo FROM orders WHERE uid=? AND status!='waiting' ORDER BY created DESC LIMIT 30",me.id).all()).results;
return J({shop:JSON.parse(me.shop||'null'),slug:me.slug,apikey:me.apikey,orders});
}catch(e){console.error(e);return J({error:'ระบบขัดข้อง'},500);}
}};
