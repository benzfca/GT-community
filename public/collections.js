// One log per clip, even when a clip belongs to several playlists.
let selectedList='',unheardOnly=false,shelfView='owned'
function prepareCollections(data){
 if(data.playlists===undefined){
  const groups=new Map()
  for(const x of data.items){
   if(x.type!=='listen'||!x.cat)continue
   if(!groups.has(x.cat))groups.set(x.cat,{id:x.id,title:x.cat,clips:[]})
   groups.get(x.cat).clips.push(x.id)
  }
  data.playlists=Array.from(groups.values())
 }
 const ids=new Set(),clips=new Set(data.items.filter(x=>x.type==='listen').map(x=>x.id))
 if(!Array.isArray(data.playlists))throw Error('Invalid playlists')
 for(const p of data.playlists){
  if(!p||typeof p.id!=='string'||!/^[a-f0-9-]{36}$/.test(p.id)||ids.has(p.id)||
   typeof p.title!=='string'||!p.title.trim()||!Array.isArray(p.clips))throw Error('Invalid playlist')
  ids.add(p.id)
  p.clips=Array.from(new Set(p.clips.filter(id=>clips.has(id))))
 }
 return data
}
function listeningList(){return db.playlists.find(p=>p.id===selectedList)}
function listClips(p){
 const byId=new Map(db.items.filter(x=>x.type==='listen').map(x=>[x.id,x]))
 return p.clips.map(id=>byId.get(id)).filter(Boolean)
}
function listProgress(p){
 const clips=listClips(p),total=clips.length,done=clips.filter(c=>c.log.length>0).length
 const percent=done===total&&total?100:total?Math.min(99,Math.round(100*done/total)):0
 return {total,done,left:total-done,percent}
}
function listCard(p,selected){
 const {total,done,left,percent}=listProgress(p)
 const content=`<span class="listHeading"><b>${esc(p.title)}</b><strong>${percent}%</strong></span>
  ${bar(done,total||1)}<small>${total?'ฟังแล้ว '+done+' จาก '+total+' เรื่อง · เหลือ '+left+' เรื่อง':'ยังไม่มีคลิป'}</small>`
 if(!selected)return `<button class="listCard" onclick="openList('${p.id}')">${content}</button>`
 return `<section class="listCard currentList">${content}
  <div class="row"><button class="text" onclick="editList('${p.id}')">จัดการลิสต์</button>
  <button class="toggleLeft" aria-pressed="${unheardOnly}" onclick="unheardOnly=!unheardOnly;render()">เฉพาะที่ยังไม่ฟัง</button></div></section>`
}
function openList(id){
 selectedList=id;unheardOnly=false;render();window.scrollTo(0,0)
}
function listHeader(){
 const p=listeningList()
 if(p)return `<button class="text listBack" onclick="openList('')">${icon('listen')}ลิสต์ทั้งหมด</button>${listCard(p,true)}`
 return `<div class="row listTools"><h2>ลิสต์ของฉัน</h2><button class="softBtn" onclick="editList()">${icon('plus')}สร้างลิสต์</button></div>
 ${db.playlists.length?`<div class="listCards">${db.playlists.map(p=>listCard(p,false)).join('')}</div>`:
 '<p class="muted">จัดคลิปเป็นลิสต์ เช่น การเงิน หรือการบริหารเวลา แล้วดูว่าฟังจบไปกี่เรื่อง</p>'}
 <h3 class="allClips">คลิปทั้งหมด</h3>`
}
function editList(id){
 const p=db.playlists.find(x=>x.id===id)
 const clips=db.items.filter(x=>x.type==='listen')
 show(p?'จัดการลิสต์':'สร้างลิสต์',`<form class="journal" novalidate>
  ${field('title','ชื่อลิสต์',p?.title,'placeholder="เช่น การเงิน" maxlength="120"')}
  ${clips.length?`<fieldset class="pickClips"><legend>เลือกคลิปเข้าลิสต์</legend>
   ${clips.map(x=>`<label class="line"><input type="checkbox" name="clips" value="${x.id}" ${p?.clips.includes(x.id)?'checked':''}><span>${esc(x.title)}<small>${x.log.length?'ฟังจบแล้ว':'ยังไม่ได้ฟัง'}</small></span></label>`).join('')}</fieldset>`:'<small class="hint">สร้างลิสต์ไว้ก่อน แล้วค่อยเพิ่มคลิปได้</small>'}
  <div class="commit"><div role="alert" class="danger"></div><button class="primary" type="submit">บันทึกลิสต์</button></div>
 </form>${p?`<button class="wide danger" type="button" data-playlist data-remove="${p.id}">ลบเฉพาะลิสต์</button>`:''}`)
 const form=modal.querySelector('form')
 form.onsubmit=e=>{
  e.preventDefault()
  if(busy)return
  const values=new FormData(form),title=values.get('title').trim()
  if(!title||duplicateList(title,id)){
   form.querySelector('[role=alert]').textContent=title?'มีลิสต์ชื่อนี้แล้ว':'กรุณาใส่ชื่อลิสต์'
   form.elements.namedItem('title').focus()
   return
  }
  const picked=values.getAll('clips')
  const next=p||{id:uid(),clips:[]}
  next.title=title
  next.clips=[...next.clips.filter(x=>picked.includes(x)),...picked.filter(x=>!next.clips.includes(x))]
  if(!p)db.playlists.unshift(next)
  selectedList=next.id;unheardOnly=false
  save('บันทึกลิสต์แล้ว')
 }
}
function duplicateList(title,id){
 return db.playlists.some(p=>p.id!==id&&p.title.toLowerCase()===title.toLowerCase())
}
function clipLists(x,isNew){
 const current=tab==='listen'?selectedList:''
 return `<fieldset class="pickClips"><legend>ลิสต์การฟัง</legend>
 ${db.playlists.map(p=>`<label class="line"><input type="checkbox" name="lists" value="${p.id}" ${(isNew?p.id===current:p.clips.includes(x.id))?'checked':''}>${esc(p.title)}</label>`).join('')}
 ${field('newList','สร้างลิสต์ใหม่ (ถ้ามี)','','maxlength="120" placeholder="พิมพ์ชื่อลิสต์"')}</fieldset>`
}
function updateMembership(x,form,v){
 const picked=form.getAll('lists'),title=v.newList.trim()
 if(title){
  const p={id:uid(),title,clips:[]}
  db.playlists.unshift(p);picked.push(p.id)
 }
 for(const p of db.playlists){
  if(picked.includes(p.id)){
   if(!p.clips.includes(x.id))p.clips.push(x.id)
  }else p.clips=p.clips.filter(id=>id!==x.id)
 }
 if(tab==='listen'){
  if(selectedList&&!picked.includes(selectedList))selectedList=''
  if(!selectedList&&title)selectedList=db.playlists[0].id
  unheardOnly=false
 }
 delete v.lists;delete v.newList
}
const shelves={owned:'มีแล้ว',reading:'กำลังอ่าน',finished:'อ่านจบแล้ว',wish:'อยากซื้อ'}
function bookState(x){
 if(x.shelf==='wish'&&!x.page)return 'wish'
 if(x.total&&x.page>=x.total||x.shelf==='finished'&&!x.total)return 'finished'
 return x.page||x.shelf==='reading'?'reading':'owned'
}
function inShelf(x,key){return key==='owned'?bookState(x)!=='wish':bookState(x)===key}
function shelfHeader(){
 const books=db.items.filter(x=>x.type==='read')
 return `<div class="shelfTabs">${Object.keys(shelves).map(k=>`<button aria-pressed="${shelfView===k}" onclick="shelfView='${k}';render()">${k==='owned'?'ชั้นหนังสือ':shelves[k]} <b>${books.filter(x=>inShelf(x,k)).length}</b></button>`).join('')}</div>`
}
function shelfField(x,id){
 const selected=id?bookState(x):tab==='read'&&['reading','wish'].includes(shelfView)?shelfView:'owned'
 return `<label>สถานะหนังสือ<select name="shelf">${Object.entries(shelves).map(([k,label])=>`<option value="${k}" ${selected===k?'selected':''}>${k==='owned'?'อยู่บนชั้น · ยังไม่ได้เริ่ม':label}</option>`).join('')}</select></label>`
}
function wireBook(form){
 const get=k=>form.elements.namedItem(k)
 const update=()=>{
  const state=get('shelf').value
  get('due').parentElement.hidden=state==='wish'||state==='finished'
  get('page').parentElement.hidden=state==='wish'
  if(state==='finished'&&pageNumber(get('total').value)>0)get('page').value=get('total').value
 }
 get('shelf').onchange=update
 get('total').addEventListener('input',update)
 get('page').addEventListener('input',()=>{
  const n=pageNumber(get('page').value)
  if(n>0)get('shelf').value=n===pageNumber(get('total').value)?'finished':'reading'
  else if(get('shelf').value==='finished')get('shelf').value='reading'
  update()
 })
 update()
}
function moveBook(id,shelf){
 const x=find(id)
 if(!x||x.type!=='read'||busy)return
 x.shelf=shelf;touch(x)
 shelfView=shelf
 save(shelf==='reading'?'เริ่มอ่านแล้ว':'เพิ่มเข้าชั้นหนังสือแล้ว')
}
function bookInfo(x){
 const state=bookState(x),rem=x.total-x.page,days=Math.round((Date.parse(x.due)-Date.parse(day()))/86400000)+1
 if(state==='wish')return x.total?`<p>${x.total} หน้า</p>`:''
 if(!x.total)return x.page?`<p>อ่านถึงหน้า ${x.page}</p>`:''
 return `<p>${x.page} / ${x.total} หน้า · ${Math.floor(100*x.page/x.total)}%</p>${bar(x.page,x.total)}
  ${rem&&x.due?`<small>${days>0?'อ่านวันละ '+Math.ceil(rem/days)+' หน้า เพื่อจบภายใน '+esc(x.due):'เลยกำหนดแล้ว เหลือ '+rem+' หน้า'}</small>`:''}`
}
function bookActions(x){
 const state=bookState(x)
 if(state==='wish')return `<button onclick="moveBook('${x.id}','owned')">ซื้อแล้ว · เข้าชั้น</button>`
 if(state==='finished')return ''
 return (state==='owned'?`<button onclick="moveBook('${x.id}','reading')">เริ่มอ่าน</button>`:'')+
  `<button onclick="edit('read','${x.id}',true)">อัปเดตหน้า</button>`
}
function collectionItems(){
 if(tab==='listen'&&listeningList())return listClips(listeningList()).filter(x=>!unheardOnly||!x.log.length)
 return db.items.filter(x=>x.type===tab&&(tab!=='read'||inShelf(x,shelfView)))
}
function emptyMessage(filtered){
 if(filtered)return 'ไม่พบรายการ'
 if(tab==='listen'&&listeningList()){
  if(!listClips(listeningList()).length)return 'ลิสต์นี้ยังว่าง กดเพิ่มคลิป หรือเลือกคลิปเดิมจากจัดการลิสต์'
  if(unheardOnly)return 'ฟังครบทุกเรื่องในลิสต์นี้แล้ว'
 }
 if(tab==='read')return {wish:'ยังไม่มีเล่มที่อยากซื้อ',reading:'เลือกเริ่มอ่านจากชั้นหนังสือได้เลย',finished:'เล่มที่อ่านจบจะอยู่ที่นี่',owned:'เพิ่มหนังสือที่มีอยู่ หรือเลือกอยากซื้อเพื่อเก็บไว้ก่อน'}[shelfView]
 return 'ยังไม่มีรายการ กดปุ่มเพิ่มด้านบนเพื่อเริ่มต้น'
}
function noteText(x,metadata=false){
 return [x.autoTitle?'':x.title,x.body,metadata&&x.event?'Event · '+x.event:'',metadata&&x.cat?'หมวดหมู่ · '+x.cat:''].filter(Boolean).join('\n\n')
}
function shareNote(x){
 const preview=document.createElement('dialog')
 preview.className='sharePreview'
 preview.setAttribute('aria-label','แชร์โน้ต')
 preview.innerHTML=`<div class="row"><h2>แชร์โน้ต</h2><button aria-label="ปิดตัวอย่าง">${icon('close')}</button></div>
  <p class="muted">แชร์เฉพาะข้อความด้านล่าง ผู้รับไม่ต้องมีบัญชี GT</p>
  <textarea readonly aria-label="ตัวอย่างข้อความ"></textarea>
  ${x.cat||x.event?'<label class="line"><input type="checkbox">แนบ Event และหมวดหมู่ที่ระบุไว้</label>':''}
  <p role="status"></p>
  ${navigator.share?'<button class="primary wide" data-share>เลือกแอปที่จะแชร์</button>':''}
  <button class="wide ${navigator.share?'softBtn':'primary'}" data-copy>คัดลอกข้อความ</button>
  <small>ส่งให้เพื่อนทาง LINE หรือแอปอื่นได้</small>`
 const box=preview.querySelector('textarea'),check=preview.querySelector('input'),status=preview.querySelector('[role=status]')
 const update=()=>{box.value=noteText(x,check?.checked);status.textContent=''}
 update()
 if(check)check.onchange=update
 preview.querySelector('button').onclick=()=>preview.close()
 preview.onclose=()=>preview.remove()
 const share=preview.querySelector('[data-share]')
 if(share)share.onclick=async()=>{
  try{await navigator.share({text:box.value});preview.close()}
  catch(e){if(e.name!=='AbortError')status.textContent='เปิดเมนูแชร์ไม่ได้ ลองคัดลอกข้อความแทนได้ครับ'}
 }
 preview.querySelector('[data-copy]').onclick=async()=>{
  try{await navigator.clipboard.writeText(box.value);status.textContent='คัดลอกแล้ว วางในแชตที่ต้องการได้เลย'}
  catch{box.focus();box.select();box.setSelectionRange(0,box.value.length);status.textContent='เลือกข้อความไว้ให้แล้ว กดคัดลอกบนอุปกรณ์ได้เลย'}
 }
 document.body.append(preview);preview.showModal()
}
