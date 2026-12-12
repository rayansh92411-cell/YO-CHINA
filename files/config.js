const SB=supabase.createClient('https://ljvaokidwqzimwpfzuid.supabase.co','sb_publishable_AAOXo4GDNsSxsFPwAqA7ig_qH6Mye8A');
const $=s=>document.querySelector(s);
const idSafe=s=>String(s??'').replace(/[^A-Za-z0-9_-]/g,'');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const st=document.createElement('style');st.textContent=`*{box-sizing:border-box}[hidden]{display:none!important}body{margin:0;font:15px system-ui,sans-serif;background:#0f0f12;color:#eee}header{background:#991b1b;padding:12px 16px;display:flex;justify-content:space-between;align-items:center;position:sticky;top:0;color:#fbbf24}main,#login{max-width:900px;margin:auto;padding:14px}.card{background:#1c1c21;border:1px solid #3a2f1a;border-radius:12px;padding:14px;margin:10px 0}input,select,textarea{width:100%;padding:10px;margin:5px 0;border-radius:8px;border:1px solid #444;background:#111;color:#eee}button{background:#d97706;color:#fff;border:0;border-radius:8px;padding:9px 14px;font-weight:700;cursor:pointer;margin:2px}button.alt{background:#444}button.bad{background:#b91c1c}.row{display:flex;justify-content:space-between;gap:10px;align-items:center;padding:10px 0;border-bottom:1px solid #2a2a30}.big{position:fixed;bottom:10px;left:10px;right:10px;padding:14px;font-size:16px}.modal{position:fixed;inset:0;background:#000a;overflow:auto;padding:14px}.dot{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px}.v{background:#16a34a}.n{background:#dc2626}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px}small{color:#999}`;document.head.append(st);{const m=document.createElement('meta');m.name='robots';m.content='noindex,nofollow';document.head.append(m);const r=document.createElement('meta');r.name='referrer';r.content='no-referrer';document.head.append(r)}
const safeCell=v=>{if(typeof v==='number')return Number.isFinite(v)?v:'';const s=String(v??'').replace(/[\r\n]+/g,' ');return/^[\s\u00A0]*[=+\-@\t\r]/.test(s)?"'"+s:s};
const safeAoa=aoa=>aoa.map(row=>row.map(safeCell));
const logout=async()=>{await SB.auth.signOut();location.reload()};
async function staffPage(roles,start){
 const L=$('#login'),A=$('#app');
 L.innerHTML=`<form id=lf class=card><h2>Staff Login</h2><input id=le type=email placeholder=Email required autocomplete=username><input id=lp type=password placeholder=Password required minlength=6 autocomplete=current-password><button>Login</button><button type=button id=ls class=alt>Sign up</button><p id=lm></p></form>`;
 let started=false,fails=0,lockUntil=0,lastSignup=0;
 async function check(){
  const{data:{session}}=await SB.auth.getSession();
  if(!session){L.hidden=false;A.hidden=true;return}
  const email=String(session.user.email||'').trim().toLowerCase();
  const{data}=await SB.from('staff').select('*').eq('email',email).eq('active',true).maybeSingle();
  if(!data||!roles.includes(data.role)){$('#lm').textContent='Is page ka access aapke paas nahi hai.';await SB.auth.signOut();L.hidden=false;A.hidden=true;return}
  L.hidden=true;A.hidden=false;if(!started){started=true;start(data)}}
 SB.auth.onAuthStateChange((ev)=>{if(ev==='SIGNED_OUT'){L.hidden=false;A.hidden=true;started=false}else if(ev==='TOKEN_REFRESHED')check()});
 $('#lf').onsubmit=async e=>{
  e.preventDefault();
  if(Date.now()<lockUntil){$('#lm').textContent=`Zyada galat koshish. ${Math.ceil((lockUntil-Date.now())/1000)}s baad try karein.`;return}
  const email=$('#le').value.trim().toLowerCase(),pw=$('#lp').value;
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){$('#lm').textContent='Sahi email dalein.';return}
  const{error}=await SB.auth.signInWithPassword({email,password:pw});
  if(error){fails++;if(fails>=5){lockUntil=Date.now()+30000;fails=0}$('#lm').textContent=error.message}
  else{fails=0;check()}};
 $('#ls').onclick=async()=>{
  if(Date.now()-lastSignup<15000){$('#lm').textContent='Thodi der baad dubara try karein.';return}
  const email=$('#le').value.trim().toLowerCase(),pw=$('#lp').value;
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){$('#lm').textContent='Sahi email dalein.';return}
  if(pw.length<10||!/[A-Za-z]/.test(pw)||!/[\d\W]/.test(pw)){$('#lm').textContent='Sign up ke liye kam se kam 10 akshar, letter aur number/symbol rakhein.';return}
  lastSignup=Date.now();
  const{error}=await SB.auth.signUp({email,password:pw});
  $('#lm').textContent=error?error.message:'Account ban gaya. Mail confirm karna ho to karke Login karein.'};
 check()}

async function csvReport(){
 const{data,error}=await SB.rpc('orders_report',{p_limit:5000});
 if(error)return alert(error.message);
 const q=v=>'"'+String(safeCell(v)).replace(/"/g,'""')+'"';
 const rows=[['Order ID','Date/Time','Table','Customer Name','Mobile','WhatsApp Ijazat','Amount','Payment','Status'],
  ...(data||[]).map(o=>[o.id,new Date(o.created_at).toLocaleString(),o.table_number,o.customer_name,o.whatsapp,o.consent?'Haan':'Nahi',o.amount,o.payment_method,o.status])];
 const a=document.createElement('a');
 const url=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(q).join(',')).join('\n')],{type:'text/csv;charset=utf-8'}));
 a.href=url;a.download='orders-report.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}

/* ===== Excel report for CA (Admin + Owner dashboards) ===== */
function loadXLSX(){return window.XLSX?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';s.integrity='sha384-vtjasyidUo0kW94K5MXDXntzOJpQgBKXmE7e2Ga4LG0skTTLeBi97eFAXsqewJjw';s.crossOrigin='anonymous';s.onload=ok;s.onerror=()=>no(new Error('Excel library load nahi hui, internet check karein'));document.head.append(s)})}
async function excelReport(){
 try{
  const m=(prompt('Kaunsa mahina? (jaise 2026-12). Sab orders ke liye khali chhodein','')??null);
  if(m===null)return;
  const mm=m.trim();
  if(mm&&!/^\d{4}-\d{2}$/.test(mm))return alert('Format galat hai. Aise likhein: 2026-12');
  const[r]=await Promise.all([SB.rpc('orders_report',{p_limit:5000}),loadXLSX()]);
  if(r.error)return alert(r.error.message);
  const r2=n=>Math.round(n*100)/100;
  const p2=n=>String(n).padStart(2,'0');
  const list=(r.data||[]).map(o=>{const d=new Date(o.created_at),a=+o.amount||0,g=Math.round(a*2.5)/100;
   return{key:d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate()),ym:d.getFullYear()+'-'+p2(d.getMonth()+1),d,o,a,g,t:r2(a+g*2)}})
   .filter(x=>!mm||x.ym===mm).sort((a,b)=>a.d-b.d);
  const head=['Order ID','Date','Time','Table','Customer Name','Mobile','WhatsApp Ijazat','Payment','Status','Subtotal','SGST 2.5%','CGST 2.5%','Total (with GST)'];
  const rows=[head,...list.map(x=>[x.o.id,x.d.toLocaleDateString('en-GB'),x.d.toLocaleTimeString('en-GB'),x.o.table_number,x.o.customer_name||'',String(x.o.whatsapp??''),x.o.consent?'Haan':'Nahi',x.o.payment_method,x.o.status,x.a,x.g,x.g,x.t])];
  const done=list.filter(x=>x.o.status==='served');
  const sum=(arr,f)=>r2(arr.reduce((s,x)=>s+f(x),0));
  const S=[['YO CHINA - Sales Summary (sirf Completed/served orders)'],['Period',mm||'Sab orders'],[],
   ['Orders',done.length],['Subtotal',sum(done,x=>x.a)],['SGST 2.5%',sum(done,x=>x.g)],['CGST 2.5%',sum(done,x=>x.g)],['Total (with GST)',sum(done,x=>x.t)],[],
   ['Payment Method','Orders','Subtotal','SGST','CGST','Total']];
  const pm={};done.forEach(x=>{const k=x.o.payment_method||'-';(pm[k]=pm[k]||[]).push(x)});
  Object.keys(pm).forEach(k=>S.push([k,pm[k].length,sum(pm[k],x=>x.a),sum(pm[k],x=>x.g),sum(pm[k],x=>x.g),sum(pm[k],x=>x.t)]));
  S.push([],['Date','Orders','Subtotal','SGST','CGST','Total']);
  const dy={};done.forEach(x=>{(dy[x.key]=dy[x.key]||[]).push(x)});
  Object.keys(dy).sort().forEach(k=>S.push([k.split('-').reverse().join('/'),dy[k].length,sum(dy[k],x=>x.a),sum(dy[k],x=>x.g),sum(dy[k],x=>x.g),sum(dy[k],x=>x.t)]));
  const wb=XLSX.utils.book_new();
  const w1=XLSX.utils.aoa_to_sheet(safeAoa(S));w1['!cols']=[{wch:30},{wch:14},{wch:14},{wch:12},{wch:12},{wch:16}];
  const w2=XLSX.utils.aoa_to_sheet(safeAoa(rows));w2['!cols']=[{wch:10},{wch:12},{wch:10},{wch:7},{wch:20},{wch:14},{wch:10},{wch:12},{wch:11},{wch:11},{wch:11},{wch:11},{wch:15}];
  XLSX.utils.book_append_sheet(wb,w1,'Summary');XLSX.utils.book_append_sheet(wb,w2,'Orders');
  XLSX.writeFile(wb,'yo-china-report-'+(mm||'all')+'.xlsx');
 }catch(e){alert(e.message)}}
/* Admin / Owner header mein "Excel" button apne aap lag jata hai */
document.addEventListener('DOMContentLoaded',()=>{
 if(!/admin|owner/i.test(location.pathname))return;
 const h=document.querySelector('header');if(!h)return;
 const b=document.createElement('button');b.textContent='📊 Excel (CA)';b.onclick=excelReport;
 const t=h.lastElementChild;(t&&t.tagName==='SPAN'?t:h).prepend(b)});
