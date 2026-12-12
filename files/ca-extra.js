/* YO CHINA: CA Excel ke liye Purchases / Vendor payments / Kharcha ki extra sheets.
   admin.html aur owner.html ka Excel button isse use karta hai.
   Agar purchases ya nayi tables nahi milti to chupchaap skip ho jata hai. */
window.caExtra=async function(db,inR,salesSub){
 const r2=n=>Math.round((+n||0)*100)/100,sum=(a,f)=>r2(a.reduce((s,x)=>s+f(x),0));
 const fd=d=>String(d||'').split('-').reverse().join('/'),by=k=>(a,b)=>String(a[k]).localeCompare(String(b[k]));
 const vk=s=>String(s||'').trim().toLowerCase().replace(/\s+/g,' ');
 const get=async t=>{try{const r=await db.from(t).select('*').limit(5000);return r.error?null:r.data}catch(e){return null}};
 const [P,Y,E,VD]=await Promise.all([get('purchases'),get('vendor_payments'),get('kharcha'),get('vendors')]);
 const GST={};(VD||[]).forEach(v=>{GST[vk(v.name)]=v.gst_no||''});
 const S=[],sheets=[];
 if(!P&&!Y&&!E)return{summary:S,sheets};
 const PL=(P||[]).filter(x=>inR(x.purchase_date)).sort(by('purchase_date')),
  YL=(Y||[]).filter(x=>inR(x.paid_on)).sort(by('paid_on')),
  EL=(E||[]).filter(x=>inR(x.exp_date)).sort(by('exp_date'));
 const tp=sum(PL,x=>+x.amount),ty=sum(YL,x=>+x.amount),te=sum(EL,x=>+x.amount);
 S.push([],['Purchase aur Kharcha (is period ka)'],['Total Purchase',tp],['Vendors ko diya',ty],['Total Kharcha',te],['Sales Subtotal - Purchase - Kharcha (approx)',r2(salesSub-tp-te)]);
 const H={},add=(n,v)=>{const name=String(n||'Other').trim()||'Other',k=name.toLowerCase();(H[k]=H[k]||{n:name,v:0}).v=r2(H[k].v+v)};
 PL.forEach(x=>add(x.item,+x.amount));EL.forEach(x=>add(x.head,+x.amount));
 S.push([],['Kis cheez mein kitna gaya','Amount']);
 Object.values(H).sort((a,b)=>b.v-a.v).forEach(h=>S.push([h.n,h.v]));
 if(P)sheets.push(['Purchases',[['Date','Kis se','Vendor GST No','Invoice No','Kya','HSN','Packing','Kitna','Amount'],...PL.map(x=>[fd(x.purchase_date),x.supplier||'',GST[vk(x.supplier)]||'',x.invoice_no||'',x.item||'',x.hsn_code||'',x.pack_size?x.pack_size+' x '+x.pack_count:'',x.quantity||'',+x.amount])]]);
 if(Y)sheets.push(['Vendor Payments',[['Date','Vendor','Amount','Mode','Reference'],...YL.map(x=>[fd(x.paid_on),x.vendor||'',+x.amount,x.mode||'',x.note||''])]]);
 if(P){const V={},put=(x,f)=>{const nm=x.supplier||x.vendor,k=vk(nm);if(!k)return;const v=V[k]=V[k]||{n:String(nm).trim(),p:0,y:0};v[f]+=+x.amount};
  P.forEach(x=>put(x,'p'));(Y||[]).forEach(x=>put(x,'y'));
  sheets.push(['Vendor Baaki',[['Vendor','Total Purchase','Total Diya','Baaki (abhi tak)'],...Object.values(V).sort((a,b)=>a.n.localeCompare(b.n)).map(v=>[v.n,r2(v.p),r2(v.y),r2(v.p-v.y)])]])}
 if(E)sheets.push(['Kharcha',[['Date','Kis cheez par','Detail','Amount','Mode','Note'],...EL.map(x=>[fd(x.exp_date),x.head||'',x.item||'',+x.amount,x.mode||'',x.notes||''])]]);
 return{summary:S,sheets};
};

/* ===== Report format chunna (Excel / PDF / Dono) + PDF banana: admin.html aur owner.html dono use karte hain ===== */
window.caLoad=function(u){return new Promise((ok,no)=>{if(document.querySelector('script[src="'+u+'"]'))return ok();const s=document.createElement('script');s.src=u;const _h={'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js':'sha384-JcnsjUPPylna1s1fvi1u12X5qjY5OL56iySh75FdtrwhO/SWXgMjoVqcKyIIWOLk','https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js':'sha384-fCAW/rDWORTbQXSiB7mOg0QtQ5c+r0f544y6XoKjuVva0nMBlCpNUjiFeG5iMdS3'}[u];if(_h){s.integrity=_h;s.crossOrigin='anonymous'}s.onload=ok;s.onerror=()=>no(new Error('PDF library load nahi hui, internet check karein'));document.head.append(s)})};
window.caAskFormat=function(){return new Promise(res=>{
 const o=document.createElement('div');o.style.cssText='position:fixed;inset:0;background:#0008;z-index:9999;display:grid;place-items:center;padding:20px';
 const b=document.createElement('div');b.style.cssText='background:#fff;color:#211d1b;border-radius:16px;padding:22px;max-width:360px;width:100%;font-family:system-ui,sans-serif;box-shadow:0 20px 60px #0005';
 b.innerHTML='<h3 style="margin:0 0 4px;font:500 22px Georgia">Report kaise chahiye?</h3><p style="margin:0 0 14px;font-size:12px;color:#77716c">Ek chunein.</p>';
 const mk=(t,v,primary)=>{const x=document.createElement('button');x.textContent=t;x.style.cssText='display:block;width:100%;margin:8px 0 0;padding:12px;border:0;border-radius:10px;font:inherit;font-weight:700;font-size:13px;cursor:pointer;'+(primary?'background:#8b1e24;color:#fff':'background:#f2ece5;color:#211d1b');x.onclick=()=>{o.remove();res(v)};b.append(x)};
 mk('📊 Sirf Excel','excel');mk('📄 Sirf PDF','pdf');mk('📊 + 📄 Dono (Excel aur PDF)','both',true);mk('Cancel',null);
 o.onclick=e=>{if(e.target===o){o.remove();res(null)}};
 o.append(b);document.body.append(o)})};
window.caPdf=async function(o){
 await caLoad('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
 await caLoad('https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js');
 const doc=new window.jspdf.jsPDF({orientation:'landscape',unit:'pt',format:'a4'});
 const W=doc.internal.pageSize.getWidth(),RED=[139,30,36];
 const cl=v=>String(v??'').replace(/₹/g,'Rs.').replace(/[^\x20-\xFF]/g,'');
 const cell=v=>typeof v==='number'?{content:String(v),styles:{halign:'right'}}:cl(v);
 let first=true;
 const title=(t,sub)=>{if(!first)doc.addPage();first=false;doc.setFont('helvetica','bold');doc.setFontSize(15);doc.setTextColor(139,30,36);doc.text(cl(t),30,38);if(sub){doc.setFont('helvetica','normal');doc.setFontSize(9);doc.setTextColor(110,100,95);doc.text(cl(sub),30,53)}doc.setTextColor(33,29,27);return sub?66:52};
 const tbl=(head,body,y,fs)=>doc.autoTable({startY:y,head:head?[head.map(cl)]:undefined,body,theme:'grid',margin:{left:30,right:30,bottom:34},styles:{fontSize:fs||8,cellPadding:3,lineColor:[230,224,216],lineWidth:.4,textColor:[33,29,27],overflow:'linebreak'},headStyles:{fillColor:RED,textColor:255,fontStyle:'bold'},alternateRowStyles:{fillColor:[250,247,243]}});
 const gen=new Date().toLocaleString('en-GB');
 /* Summary */
 let y=title('YO CHINA - Report','Period: '+cl(o.period)+'   |   Generated: '+gen);
 const nc=Math.max(...o.S.map(r=>r.length),1),SB=[];
 o.S.forEach(r=>{if(!r.length)return;
  const isTitle=r.length===1,isHead=r.length>1&&r.every(c=>typeof c==='string')&&r[0]!=='Period';
  const row=Array.from({length:nc},(_,i)=>i<r.length?cell(r[i]):'');
  const st=isTitle?{fontStyle:'bold',fontSize:10,textColor:RED,fillColor:[246,240,233]}:isHead?{fontStyle:'bold',fillColor:[239,229,216]}:null;
  if(st)row.forEach((c,i)=>{row[i]=typeof c==='string'?{content:c,styles:st,colSpan:isTitle&&i===0?nc:1}:{content:c.content,styles:{...c.styles,...st}}});
  SB.push(isTitle?[row[0]]:row)});
 tbl(null,SB,y,9);
 /* Orders */
 if(o.rows&&o.rows.length){
  const y2=title('Orders','Period: '+cl(o.period)+'  (Order ID ke shuru ke 8 akshar; poora ID Excel mein hai)');
  const short=o.rows[0][0]==='Order ID';
  tbl(o.rows[0],o.rows.slice(1).map(r=>r.map((c,i)=>short&&i===0?String(c).slice(0,8):cell(c))),y2,7)}
 /* Purchases / Vendor Payments / Vendor Baaki / Kharcha */
 (o.sheets||[]).forEach(([n,a])=>{const y3=title(n,'Period: '+cl(o.period));tbl(a[0],a.slice(1).map(r=>r.map(cell)),y3,8)});
 const n=doc.getNumberOfPages();for(let i=1;i<=n;i++){doc.setPage(i);doc.setFontSize(8);doc.setTextColor(130,120,115);doc.text('YO CHINA  |  Page '+i+' / '+n,W-30,doc.internal.pageSize.getHeight()-16,{align:'right'})}
 doc.save(o.file)};
