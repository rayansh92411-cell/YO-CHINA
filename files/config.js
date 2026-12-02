const SB=supabase.createClient('https://ljvaokidwqzimwpfzuid.supabase.co','sb_publishable_AAOXo4GDNsSxsFPwAqA7ig_qH6Mye8A');
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const st=document.createElement('style');st.textContent=`*{box-sizing:border-box}[hidden]{display:none!important}body{margin:0;font:15px system-ui,sans-serif;background:#0f0f12;color:#eee}header{background:#991b1b;padding:12px 16px;display:flex;justify-content:space-between;align-items:center;position:sticky;top:0;color:#fbbf24}main,#login{max-width:900px;margin:auto;padding:14px}.card{background:#1c1c21;border:1px solid #3a2f1a;border-radius:12px;padding:14px;margin:10px 0}input,select,textarea{width:100%;padding:10px;margin:5px 0;border-radius:8px;border:1px solid #444;background:#111;color:#eee}button{background:#d97706;color:#fff;border:0;border-radius:8px;padding:9px 14px;font-weight:700;cursor:pointer;margin:2px}button.alt{background:#444}button.bad{background:#b91c1c}.row{display:flex;justify-content:space-between;gap:10px;align-items:center;padding:10px 0;border-bottom:1px solid #2a2a30}.big{position:fixed;bottom:10px;left:10px;right:10px;padding:14px;font-size:16px}.modal{position:fixed;inset:0;background:#000a;overflow:auto;padding:14px}.dot{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px}.v{background:#16a34a}.n{background:#dc2626}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px}small{color:#999}`;document.head.append(st);
const logout=async()=>{await SB.auth.signOut();location.reload()};
async function staffPage(roles,start){
 const L=$('#login'),A=$('#app');
 L.innerHTML=`<form id=lf class=card><h2>Staff Login</h2><input id=le type=email placeholder=Email required><input id=lp type=password placeholder=Password required minlength=6><button>Login</button><button type=button id=ls class=alt>Sign up</button><p id=lm></p></form>`;
 async function check(){
  const{data:{session}}=await SB.auth.getSession();if(!session)return;
  const{data}=await SB.from('staff').select('*').eq('email',session.user.email).eq('active',true).maybeSingle();
  if(!data||!roles.includes(data.role)){$('#lm').textContent='Is page ka access aapke paas nahi hai.';await SB.auth.signOut();return}
  L.hidden=true;A.hidden=false;start(data)}
 $('#lf').onsubmit=async e=>{e.preventDefault();const{error}=await SB.auth.signInWithPassword({email:$('#le').value.trim(),password:$('#lp').value});if(error)$('#lm').textContent=error.message;else check()};
 $('#ls').onclick=async()=>{const{error}=await SB.auth.signUp({email:$('#le').value.trim(),password:$('#lp').value});$('#lm').textContent=error?error.message:'Account ban gaya. Mail confirm karna ho to karke Login karein.'};
 check()}

async function csvReport(){
 const{data,error}=await SB.rpc('orders_report',{p_limit:5000});
 if(error)return alert(error.message);
 const q=v=>{v=String(v??'');if(/^[=+\-@]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'};
 const rows=[['Order ID','Date/Time','Table','Customer Name','Mobile','WhatsApp Ijazat','Amount','Payment','Status'],
  ...(data||[]).map(o=>[o.id,new Date(o.created_at).toLocaleString(),o.table_number,o.customer_name,o.whatsapp,o.consent?'Haan':'Nahi',o.amount,o.payment_method,o.status])];
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(q).join(',')).join('\n')],{type:'text/csv;charset=utf-8'}));
 a.download='orders-report.csv';a.click()}