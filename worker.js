const J=(d,s=200)=>Response.json(d,{status:s});
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
const rnd=(n=16)=>hex(crypto.getRandomValues(new Uint8Array(n)));
async function hash(p,salt){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(p),'PBKDF2',false,['deriveBits']);
return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode(salt),iterations:100000},k,256));}
const norm=s=>String(s||'').replace(/นางสาว|น\.ส\.|นาย|นาง|\s/g,'').toLowerCase();
const check=(t,s,amount)=>{
 const name=norm(s.first)+norm(s.last).slice(0,1);
 const nums=(t.replace(/,/g,'').match(/\d+\.\d{2}/g)||[]);
 return !!norm(s.first)&&!!norm(s.last)&&norm(t).includes(name)&&nums.includes(amount);
};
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
const newOrder=async(uid,a)=>{a=Number(a);if(!(a>=1&&a<=1e6))return J({error:'จำนวนเงินไม่ถูกต้อง'},400);
 const id=rnd(12);await q('INSERT INTO orders(id,uid,amount,created) VALUES(?,?,?,?)',id,uid,a.toFixed(2),Date.now()).run();
 return J({id,amount:a.toFixed(2),status:'waiting',pay_url:url.origin+'/#pay-'+id});};
let x;
if(x=p.match(/^\/api\/shop\/(\w+)$/)){
 const s=await q('SELECT id,shop FROM users WHERE slug=? AND banned=0',x[1]).first();
 if(!s)return J({error:'ไม่พบร้าน'},404);
 return m==='POST'?newOrder(s.id,b.amount):J({shop:JSON.parse(s.shop)});
}
if(x=p.match(/^\/api\/pay\/(\w+)$/)){
 const o=await q('SELECT o.*,u.shop FROM orders o JOIN users u ON u.id=o.uid WHERE o.id=? AND u.banned=0',x[1]).first();
 if(!o)return J({error:'ไม่พบรายการ'},404);
 const shop=JSON.parse(o.shop);
 if(m!=='POST')return J({amount:o.amount,status:o.status,shop});
 if(o.status!=='waiting')return J({error:'รายการนี้ส่งหลักฐานแล้ว'},400);
 let ref,status='review';
 if(b.envelope){
  const c=String(b.envelope).match(/^https:\/\/gift\.truemoney\.com\/campaign\/?\?v=(\w+)$/);
  if(!shop.wallet||!c)return J({error:'ลิงก์ซองไม่ถูกต้อง'},400);
  ref='env:'+c[1];b.slip=b.envelope;
 }else{
  if(!shop.bank||!b.qr||!String(b.slip).startsWith('data:image/jpeg')||b.slip.length>7e5)return J({error:'สลิปไม่ถูกต้อง หรืออ่าน QR ไม่ได้'},400);
  ref=String(b.qr);
  const t=String(b.text||'');
  if(check(t,shop,o.amount))status='match';
 }
 try{await q("UPDATE orders SET status=?,ref=?,slip=? WHERE id=? AND status='waiting'",status,ref,b.slip,o.id).run();}
 catch{return J({error:'สลิปหรือซองนี้ถูกใช้แล้ว'},409);}
 return J({status});
}
const key=req.headers.get('x-api-key');
if(key){
 const s=await q('SELECT id FROM users WHERE apikey=? AND banned=0',key).first();
 if(!s)return J({error:'API Key ไม่ถูกต้อง'},401);
 if(p==='/api/v1/orders'&&m==='POST')return newOrder(s.id,b.amount);
 if(x=p.match(/^\/api\/v1\/orders\/(\w+)$/))return J(await q('SELECT id,amount,status FROM orders WHERE id=? AND uid=?',x[1],s.id).first()||{error:'ไม่พบ'});
}
const me=await q('SELECT u.* FROM sessions s JOIN users u ON u.id=s.uid WHERE s.t=? AND s.exp>? AND u.banned=0',req.headers.get('authorization')||'',Date.now()).first();
if(!me)return J({error:'กรุณาเข้าสู่ระบบ'},401);
if(p==='/api/me/shop'){
 if(!b.name||!b.first||!b.last||!/^(\d{10}|\d{13})$/.test(b.pp)||!(b.bank||b.wallet)||String(b.logo||'').length>2e5)return J({error:'กรอกข้อมูลให้ครบ (พร้อมเพย์ 10 หรือ 13 หลัก)'},400);
 me.shop=JSON.stringify(b);me.slug||=rnd(6);me.apikey||='jg_'+rnd(24);
 await q('UPDATE users SET shop=?,slug=?,apikey=? WHERE id=?',me.shop,me.slug,me.apikey,me.id).run();
}
if(p==='/api/me/decide')await q("UPDATE orders SET status=? WHERE id=? AND uid=? AND status IN('match','review')",b.ok?'paid':'rejected',b.id,me.id).run();
const orders=(await q("SELECT id,amount,status,slip FROM orders WHERE uid=? AND status!='waiting' ORDER BY created DESC LIMIT 30",me.id).all()).results;
return J({shop:JSON.parse(me.shop||'null'),slug:me.slug,apikey:me.apikey,orders});
}catch(e){console.error(e);return J({error:'ระบบขัดข้อง'},500);}
}};
