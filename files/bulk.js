/* Ek saath kai menu photos upload (admin.html ke db, menuItems, loadMenu use karta hai) */
(()=>{
const add=document.getElementById('addItemBtn');if(!add)return;
const mk=(tag,css,text)=>{const e=document.createElement(tag);if(css)e.style.cssText=css;if(text)e.textContent=text;return e};
const norm=s=>String(s||'').toLowerCase().replace(/\.[a-z0-9]+$/,'').replace(/[^a-z0-9]/g,'');
function guess(file){
 const f=norm(file);let m=menuItems.filter(i=>norm(i.name)===f);
 if(!m.length&&f.length>=5)m=menuItems.filter(i=>norm(i.name).includes(f));
 return m.length===1?String(m[0].id):'';
}
/* phone ki badi photo chhoti karke JPG banata hai */
async function shrink(file){
 const b=await createImageBitmap(file),k=Math.min(1,1000/Math.max(b.width,b.height));
 const c=document.createElement('canvas');c.width=Math.round(b.width*k);c.height=Math.round(b.height*k);
 const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(b,0,0,c.width,c.height);
 return new Promise((ok,no)=>c.toBlob(v=>v?ok(v):no(new Error('Photo convert nahi hui')),'image/jpeg',.85));
}
function open(){
 if(!menuItems.length)return alert('Pehle menu load hone dein.');
 const over=mk('div','position:fixed;inset:0;background:#2e1c12aa;z-index:999;overflow:auto;padding:14px');
 const box=mk('div','max-width:560px;margin:auto;background:#FFFCF7;border-radius:18px;padding:18px');
 const input=mk('input');input.type='file';input.accept='image/*';input.multiple=true;
 const list=mk('div'),msg=mk('p','font-size:13px');
 const go=mk('button','margin-right:8px','Upload all');go.className='btn';
 const close=mk('button','','Band karein');close.className='btn secondary';
 let rows=[],busy=false;
 input.onchange=()=>{
  list.textContent='';msg.textContent='';
  rows=[...input.files].map(file=>{
   const r=mk('div','display:flex;gap:10px;align-items:center;margin:8px 0');
   const img=mk('img','width:56px;height:56px;object-fit:cover;border-radius:10px');img.src=URL.createObjectURL(file);
   const col=mk('div','flex:1;min-width:0'),name=mk('div','font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap',file.name);
   const sel=mk('select','width:100%;padding:8px');sel.add(new Option('-- dish chunein (khali = skip) --',''));
   [...menuItems].sort((a,b)=>!!a.image-!!b.image||String(a.name).localeCompare(String(b.name)))
    .forEach(i=>sel.add(new Option(i.name+(i.image?' ✓ photo hai':''),i.id)));
   sel.value=guess(file.name);col.append(name,sel);r.append(img,col);list.append(r);
   return{file,sel,name};
  });
 };
 go.onclick=async()=>{
  const todo=rows.filter(r=>r.sel.value&&!r.sel.disabled);
  if(busy||!todo.length)return msg.textContent='Photo chunein aur dish select karein.';
  if(new Set(todo.map(r=>r.sel.value)).size<todo.length)return msg.textContent='Ek hi dish do photos par chuni hai, theek karein.';
  busy=true;go.disabled=close.disabled=input.disabled=true;let ok=0,fail=0;
  for(const r of todo){
   msg.textContent=`Upload ho raha hai ${ok+fail+1}/${todo.length}...`;
   try{
    const blob=await shrink(r.file),path=`menu/${Date.now()}-${randCode(8)}.jpg`,st=db.storage.from('menu-images');
    const up=await st.upload(path,blob,{upsert:false,contentType:'image/jpeg'});if(up.error)throw up.error;
    const res=await db.from('menu').update({image:st.getPublicUrl(path).data.publicUrl}).eq('id',r.sel.value).select('id');
    if(res.error)throw res.error;if(!res.data.length)throw new Error('Menu update ki permission nahi');
    ok++;r.sel.disabled=true;r.name.textContent='✅ '+r.file.name;
   }catch(e){fail++;r.name.textContent='❌ '+r.file.name+': '+e.message}
  }
  busy=false;go.disabled=close.disabled=input.disabled=false;
  msg.textContent=`${ok} photo lag gayi`+(fail?`, ${fail} fail`:'');await loadMenu();
 };
 close.onclick=()=>over.remove();
 box.append(mk('h2','margin-top:0','Bulk photo upload'),mk('p','font-size:13px','Ek saath sari photos chunein. File ka naam dish jaisa ho to dish apne aap select ho jayegi.'),input,list,msg,go,close);
 over.append(box);document.body.append(over);
}
const btn=mk('button','margin-left:auto;margin-right:8px','📷 Bulk photos');btn.type='button';btn.className='btn secondary';btn.onclick=open;add.before(btn);
})();
