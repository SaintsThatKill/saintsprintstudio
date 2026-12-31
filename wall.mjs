// Public catalog only. Do not feed this module owner records or orders.
export function eligible(records) {
 const seen=new Set();
 return records.filter(r=>{
   if(!r||r.group!=='Bags'||r.hidden||r.deleted||!r.thumb||!r.id||/^(lid-|bg:)/.test(r.id)||seen.has(r.id))return false;
   seen.add(r.id);return true
 })
}
function shuffle(a){
 for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a
}
export function rotateWall(host,{feed=new URL('__sps_wall',document.baseURI).href,columns=5,paint,fallback}={}){
 let catalog=new Map(),deck=[],busy=false,enabled=true,loaded=false;
 const slots=[],active=new Set(),broken=new Set();
 host.replaceChildren();
 for(let x=0;x<columns;x++){
   const column=document.createElement('div'),cells=[];
   for(let y=0;y<8;y++){
     const el=document.createElement('canvas');el.width=240;el.height=300;column.append(el);
     if(y<4){const cell={els:[el],key:0};slots.push(cell);cells.push(cell)}
     else cells[y-4].els.push(el)
   }
   host.append(column)
 }
 function next(){
   if(!deck.length)deck=shuffle([...catalog.keys()].filter(id=>!broken.has(id)));
   let i=deck.findIndex(id=>!active.has(id));
   if(i<0){deck=shuffle([...catalog.keys()].filter(id=>!broken.has(id)&&!active.has(id)));i=0}
   return deck.splice(i,1)[0]
 }
 async function fill(cell){
   const id=next();if(!id)return;
   const prior=cell.id,key=++cell.key,record=catalog.get(id);
   cell.id=id;active.add(id);active.delete(prior);
   try{
     const img=new Image();img.decoding='async';img.fetchPriority='low';img.src=record.thumb;
     await img.decode();
     if(cell.key!==key||!catalog.has(id))return;
     const temp=document.createElement('canvas');temp.width=240;temp.height=300;
     if(paint)await paint(temp,record,img);
     else{
       const ctx=temp.getContext('2d');ctx.beginPath();ctx.roundRect(3,3,234,294,14);ctx.clip();ctx.fillStyle='#f7f4f4';ctx.fillRect(0,0,240,300);ctx.drawImage(img,9,9,222,282)
     }
     if(cell.key!==key||!catalog.has(id))return;
     for(const el of cell.els){
       const ctx=el.getContext('2d');ctx.clearRect(0,0,240,300);ctx.drawImage(temp,0,0);
       el.dataset.design=id;
       if(prior&&!matchMedia('(prefers-reduced-motion: reduce)').matches)el.animate?.([{opacity:.25},{opacity:1}],{duration:650})
     }
   }catch{
     if(cell.key!==key)return;
     broken.add(id);active.delete(id);cell.id=null;
     if(broken.size<catalog.size)void fill(cell)
   }
 }
 function clear(cell){
   cell.key++;active.delete(cell.id);cell.id=null;
   for(const el of cell.els){el.getContext('2d').clearRect(0,0,240,300);delete el.dataset.design}
 }
 async function update(){
   if(busy||document.hidden)return;busy=true;
   const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),10000);
   try{
     const response=await fetch(feed,{cache:'no-store',signal:abort.signal});
     if(!response.ok&&!(response.status===404&&fallback))throw Error();
     const rows=eligible(response.ok?await response.json():fallback());
     const previous=catalog;catalog=new Map(rows.map(r=>[r.id,r]));broken.clear();
     const incoming=rows.filter(r=>!previous.has(r.id));
     const fresh=shuffle(incoming.map(r=>r.id));
     deck=[...fresh,...shuffle(rows.filter(r=>previous.has(r.id)).map(r=>r.id))];
     for(const cell of slots)if(cell.id&&(!catalog.has(cell.id)||catalog.get(cell.id).thumb!==previous.get(cell.id)?.thumb))clear(cell);
     const vacant=slots.filter(c=>!c.id);
     const replace=loaded?shuffle(slots.filter(c=>c.id)).slice(0,Math.max(0,fresh.length-vacant.length)):[];
     for(const cell of [...vacant,...replace])void fill(cell);
     loaded=true
   }catch{ /* Keep the last successful rotation during a transient outage. */ }
   finally{clearTimeout(timer);busy=false}
 }
 let cycle=[];
 function tick(){
   if(!enabled||document.hidden||document.activeElement?.matches('input,textarea,select'))return;
   if(!cycle.length)cycle=shuffle([...slots]);
   const slot=cycle.pop();
   if(active.size<catalog.size)void fill(slot);
   else if(slot.id&&active.size>1){
     const other=slots.find(s=>s!==slot&&s.id);
     if(!other)return;
     const a=slot.id,b=other.id;clear(slot);clear(other);deck=[b,a,...deck.filter(id=>id!==a&&id!==b)];void fill(slot);void fill(other)
   }
 }
 const observer=new IntersectionObserver(entries=>{enabled=entries[0].isIntersecting});
 observer.observe(host);
 const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('sps-public-wall'):null;
 if(channel)channel.onmessage=()=>update();
 document.addEventListener('visibilitychange',update);
 window.addEventListener('pageshow',update);window.addEventListener('sps-library-change',update);
 setInterval(()=>{if(enabled)update()},60000);
 setInterval(tick,4500);update();
 return {update,tick}
}
