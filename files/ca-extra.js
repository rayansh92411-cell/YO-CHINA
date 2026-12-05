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
