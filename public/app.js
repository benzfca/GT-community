const $=s=>document.querySelector(s),modal=$('dialog'),main=$('main'),types=['note','listen','read'],labels={home:'วันนี้',note:'สมุดจด',feed:'ฟีด GT',listen:'ฟัง',read:'อ่าน',growth:'เติบโต'},units=['เรื่อง','ครั้ง','หน้า'],titles=['จดบันทึก','ฟังคลิป','อ่านหนังสือ'],key='better.v1'
const paths={share:'M12 15V3M7 8L12 3L17 8M5 12H3V21H21V12H19',feed:'M9 11A4 4 0 1 0 9 3A4 4 0 1 0 9 11M2 21V19Q2 14 9 14Q16 14 16 19V21M16 3Q22 7 16 11M18 14Q22 15 22 20',home:'M3 10L12 3L21 10V21H15V14H9V21H3Z',note:'M19 12V21H3V5H12M9 15L10 11L19 2L22 5L13 14Z',listen:'M3 16V12A9 9 0 0 1 21 12V16M3 13H7V21H5Q3 21 3 19ZM21 13H17V21H19Q21 21 21 19Z',read:'M12 6Q7 3 2 5V20Q7 18 12 21Q17 18 22 20V5Q17 3 12 6V21',plus:'M5 12H19M12 5V19',gear:'M3 6H8M12 6H21M3 18H13M17 18H21M8 4H12V8H8ZM13 16H17V20H13Z',date:'M3 5H21V21H3ZM3 10H21M7 3V7M17 3V7',close:'M6 6L18 18M18 6L6 18',leaf:'M4 21L15 10M6 19Q0 6 21 3Q23 23 6 19Z'}
const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>',badge=k=>'<span class="icon '+k+'">'+icon(k)+'</span>',esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),day=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-'),uid=()=>crypto.randomUUID(),find=id=>db.items.find(v=>v.id===id)
let db={items:[],goals:Array(16).fill(0)},tab='home',timer,me,roster=[],busy=false
$('#gear').innerHTML=icon('gear')
function toast(t){$('#toast').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('#toast').textContent='',2600)}

function go(k){
 if(k==='listen'){selectedList='';unheardOnly=false}
 if(k==='read')shelfView='owned'
 tab=k;render();window.scrollTo(0,0)}
function render(){
 if(me?.status!=='active')return;if(tab==='admin')return dashboard();
 navigation()
 if(tab==='feed')return feedPage()
 if(tab==='growth')return growth()
 if(tab==='home')return home()
 const groups=[...new Set(collectionItems().map(x=>x.cat).filter(Boolean))]
 const extra=tab==='listen'?listHeader():tab==='read'?shelfHeader():''
 main.innerHTML=libraryTabs()+`<div class="row section"><h1>${tab==='read'?'หนังสือของฉัน':labels[tab]}</h1><button class="primary" onclick="edit('${tab}')">${icon('plus')}${['เพิ่มโน้ต','เพิ่มคลิป','เพิ่มหนังสือ'][types.indexOf(tab)]}</button></div>${extra}<div class="collectionSearch"><input id="q" placeholder="${tab==='note'?'ค้นหาโน้ตหรือ Event':'ค้นหา'}" oninput="renderItems()"><select aria-label="หมวดหมู่" id="filter" onchange="renderItems()"><option value="">ทุกหมวด</option>${groups.map(c=>'<option>'+esc(c)+'</option>').join('')}</select></div><div id="list"></div>`;renderItems()
}
function count(k,p){return db.items.filter(x=>x.type===k).reduce((a,x)=>a+x.log.reduce((b,l)=>b+(l.d.startsWith(p)?l.n:0),0),0)}
const bar=(v,m)=>`<progress value="${Math.min(v,m)}" max="${m}"></progress>`
function renderItems(){
 const q=$('#q').value.toLowerCase(),f=$('#filter').value
 $('#list').innerHTML=collectionItems().filter(x=>(!f||x.cat===f)&&[x.title,x.cat,x.body,x.author,x.url,x.event].join(' ').toLowerCase().includes(q)).sort((a,b)=>Number(!!b.pin)-Number(!!a.pin)).map(x=>{
 let id=x.id,src=find(x.src)
 return `<article class="item ${tab}"><div class="row"><small>${x.pin?'★ ':''}${tab==='read'?shelves[bookState(x)]+(x.cat?' · '+esc(x.cat):''):esc(x.cat||labels[tab])}</small><button class="text" onclick="edit('${tab}','${id}')">แก้ไข</button></div><h2>${esc(x.title)}</h2>${x.event?`<span class="eventTag">${esc(x.event)}</span>`:''}<small>${esc(x.author||src?.title||x.updated)}</small><p class="body">${esc(x.autoTitle?x.body.slice(x.title.length).trimStart():x.body)}</p>
 ${tab==='read'?bookInfo(x):tab==='listen'?(x.log.length?'ฟังจบแล้ว · '+x.log.length+' ครั้ง':'ยังไม่ได้ฟัง'):''}
 <div class="actions">${x.url?`<a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${tab==='listen'?'เปิด YouTube':'เปิดลิงก์'}</a>`:''}${tab==='listen'?`<button onclick="listen('${id}')">${x.log.length?'ฟังซ้ำแล้ว':'ฟังจบแล้ว'}</button>${x.log.length?'<button onclick="undo(this)" data-id="'+id+'">ย้อนครั้งล่าสุด</button>':''}`:tab==='read'?bookActions(x):`<button onclick="shareNote(find('${id}'))">${icon('share')}แชร์โน้ต</button>`}${tab==='read'&&bookState(x)==='wish'?'':tab!=='note'?`<button onclick="edit('note','',false,'${id}')">จดบทเรียน</button>`: src?`<button onclick="edit('${src.type}','${src.id}')">ดูต้นทาง</button>`:''}</div>${db.items.filter(n=>n.src===id).map(n=>`<button class="text" onclick="edit('note','${n.id}')">${icon('note')}${esc(n.title)}</button>`).join('')}</article>`}).join('')||'<div class="empty">'+icon('leaf')+emptyMessage(q||f)+'</div>'
}
function show(title,html){modal.innerHTML=`<div class="row"><h2>${title}</h2><button aria-label="ปิด" onclick="modal.close()">${icon('close')}</button></div>`+html;if(!modal.open)modal.showModal();modal.scrollTop=0}
function choose(){show('เพิ่มรายการ',types.map((k,i)=>`<button class="choice" onclick="quick('${k}')">${badge(k)}${titles[i]}</button>`).join(''))}
function quick(k){let rows=db.items.filter(x=>x.type===k&&(k!=='read'||['reading','owned'].includes(bookState(x))));if(k==='note'||!rows.length)return edit(k)
show(titles[types.indexOf(k)],`<button class="choice" onclick="edit('${k}')">${icon('plus')}เพิ่ม${k==='read'?'หนังสือ':'คลิป'}</button>`+rows.map(x=>`<button class="choice" onclick="${k==='read'?"edit('read','"+x.id+"',true)":"modal.close();go('listen');$('#q').value=this.textContent.trim();renderItems()"}">${badge(k)}${esc(x.title)}</button>`).join(''))}
function listen(id){const x=find(id);x.log.push({d:day(),n:1});touch(x);save('บันทึกการฟังแล้ว')}
function undo(el){let x=find(el.dataset.id);x.log.pop();save('ย้อนการฟังแล้ว')}
function touch(x){x.updated=day();db.items=[x,...db.items.filter(y=>y.id!==x.id)]}
const field=(name,label,v='',attrs='')=>`<label>${label}<input name="${name}" value="${esc(v)}" ${attrs}></label>`
function form(title,contents,action,extra=''){show(title,'<form>'+contents+'<button class="primary">บันทึก</button></form>'+extra);modal.querySelector('form').onsubmit=e=>{e.preventDefault();action(Object.fromEntries(new FormData(e.target)))}}
function validUrl(url){try{return ['http:','https:'].includes(new URL(url).protocol)}catch{return false}}

function suggestions(key,label,value,placeholder){
 const options=[...new Set(db.items.map(x=>x[key]).filter(Boolean))]
 return field(key,label,value,`list="${key}List" placeholder="${placeholder}"`)+
  `<datalist id="${key}List">${options.map(c=>'<option value="'+esc(c)+'"></option>').join('')}</datalist>`
}
function pageNumber(raw){
 const value=raw.trim().replace(/[๐-๙]/g,c=>String(c.charCodeAt(0)-0x0e50))
 if(!value)return 0
 if(!/^([0-9]+|[0-9]{1,3}(,[0-9]{3})+)$/.test(value))return NaN
 const n=Number(value.replaceAll(',',''))
 return Number.isSafeInteger(n)?n:NaN
}
function edit(k,id='',progress=false,source=''){
 const x=find(id)||{id:uid(),type:k,log:[],cat:find(source)?.cat||'',src:source},book=k==='read',note=k==='note'
 const title=progress?'อัปเดตหน้าที่อ่าน':(id?'แก้ไข':'เพิ่ม')+({note:'โน้ต',listen:'คลิป',read:'หนังสือ'})[k]
 const page=()=>field('page','อ่านถึงหน้า',x.page||'','inputmode="numeric" placeholder="0"')
 let fields=''
 if(progress){
  fields='<p>'+esc(x.title)+' · ล่าสุดหน้า '+(x.page||0)+(x.total?' · ทั้งหมด '+x.total+' หน้า':'')+'</p>'+page()
 }else{
  if(note){
   fields=field('title','หัวข้อ',x.autoTitle?'':x.title,'placeholder="เว้นว่างเพื่อใช้บรรทัดแรก"')+
    `<label>เนื้อหาที่เรียนหรือไอเดีย<textarea name="body" placeholder="จดสิ่งที่ได้เรียนรู้หรือเพิ่งคิดออก…">${esc(x.body)}</textarea></label>`+
    suggestions('event','Event ที่เรียน (ถ้ามี)',x.event,'เช่น Business Talk หรือชื่อคอร์ส')
  }else if(book){
   fields='<small class="hint">ใส่แค่ชื่อหนังสือก็เก็บไว้ได้ ข้อมูลอื่นเพิ่มทีหลังได้</small>'+
    field('title','ชื่อหนังสือ',x.title,'aria-required="true" placeholder="ชื่อหนังสือที่อยากอ่าน"')+
    shelfField(x,id)+field('author','ผู้เขียน',x.author)+'<div class="pair">'+
    field('total','จำนวนหน้าทั้งหมด',x.total||'','inputmode="numeric" placeholder="ยังไม่ทราบ"')+page()+'</div>'+
    field('due','วันที่อยากอ่านจบ',x.due,'type="date"')
  }else{
   fields=field('title','ชื่อคลิป (เว้นว่างได้)',x.title)+field('url','ลิงก์ YouTube',x.url,'type="url" required')
  }
  fields+=suggestions('cat','หมวดหมู่',x.cat,'เลือกหรือพิมพ์หมวดใหม่')
  if(k==='listen')fields+=clipLists(x,!id)
  if(note)fields+=`<label class="line"><input type="checkbox" name="pin" ${x.pin?'checked':''}> ปักหมุด</label>`
 }
 show(title,`<form class="journal" novalidate>${fields}<div class="commit"><div class="danger" role="alert"></div><button type="submit" class="primary">บันทึก</button></div></form>`+
  (id&&!progress?`<button type="button" class="danger wide" data-remove="${esc(id)}">ลบรายการ</button>`:''))
 const editor=modal.querySelector('form'),error=editor.querySelector('[role=alert]')
 if(book&&!progress)wireBook(editor)
 if(note&&id){
  const share=document.createElement('button')
  share.type='button';share.className='softBtn wide'
  share.innerHTML=icon('share')+'แชร์โน้ต'
  share.onclick=()=>{
   const draft=Object.fromEntries(new FormData(editor))
   draft.title=draft.title.trim();draft.body=draft.body.trim()
   if(!draft.title&&!draft.body)return invalid('body','ใส่หัวข้อหรือเนื้อหาที่อยากแชร์')
   shareNote(draft)
  }
  editor.after(share)
 }
 function invalid(name,msg){
  const el=editor.elements.namedItem(name)
  el.setAttribute('aria-invalid','true')
  error.textContent=msg
  el.focus()
  el.scrollIntoView({block:'center'})
 }
 editor.oninput=e=>{e.target.removeAttribute('aria-invalid');error.textContent=''}
 editor.onsubmit=e=>{
  e.preventDefault()
  if(busy)return
  const formData=new FormData(editor),v=Object.fromEntries(formData)
  if(!progress){
   v.title=v.title.trim()
   v.cat=v.cat.trim()
   if(note){
    v.event=v.event.trim()
    v.body=v.body.trim()
    v.pin=!!v.pin
    if(!v.title&&!v.body)return invalid('body','ใส่หัวข้อหรือเนื้อหาที่อยากจดก่อนบันทึก')
    v.autoTitle=!v.title
    if(v.autoTitle)v.title=v.body.split('\n')[0].slice(0,80)
   }else if(book){
    if(!v.title)return invalid('title','กรุณาใส่ชื่อหนังสือ')
    v.author=v.author.trim()
   }else{
    v.url=v.url.trim()
    if(!validUrl(v.url)||!/(^|\.)(youtube\.com|youtu\.be)$/i.test(new URL(v.url).hostname))return invalid('url','กรุณาใส่ลิงก์ YouTube ที่ถูกต้อง')
    v.title=v.title||v.url
    if(v.newList.trim()&&duplicateList(v.newList.trim()))return invalid('newList','มีลิสต์นี้แล้ว เลือกจากรายการด้านบนได้เลย')
    updateMembership(x,formData,v)
   }
  }
  if(book){
   const total=progress?x.total:pageNumber(v.total)
   if(v.shelf==='wish'&&(x.page||pageNumber(v.page)))return invalid('shelf','หนังสือที่อ่านแล้วมีประวัติอยู่ กรุณาเลือกสถานะอื่น หรือเพิ่มเล่มใหม่ในรายการอยากซื้อ')
   if(!progress&&(!Number.isFinite(total)||(!total&&v.total.trim())))return invalid('total','จำนวนหน้าทั้งหมดต้องเป็นจำนวนเต็มตั้งแต่ 1 หรือเว้นว่างไว้')
   if((progress||x.page)&&!v.page.trim())return invalid('page','กรุณาใส่หน้าที่อ่านถึง หรือใส่ 0 หากต้องการเริ่มใหม่')
   v.page=pageNumber(v.page)
   if(!Number.isFinite(v.page))return invalid('page','ใส่เลขหน้าตั้งแต่ 0 ขึ้นไป โดยใช้จำนวนเต็ม')
   if(total&&v.page>total)return invalid('page','อ่านถึงหน้า '+v.page+' เกินจำนวนหน้าทั้งหมด '+total+' หน้า')
   v.total=total
   if(progress)v.shelf='reading'
   if(v.page&&total===v.page)v.shelf='finished'
   else if(v.page&&v.shelf==='owned')v.shelf='reading'
   if(v.shelf==='finished'&&total&&v.page!==total)return invalid('page','ถ้าอ่านจบแล้ว ให้ระบุหน้าสุดท้าย')
   if(tab==='read'&&!inShelf(v,shelfView))shelfView=bookState(v)
   let diff=v.page-(x.page||0)
   if(diff>0)x.log.push({d:day(),n:diff})
   while(diff<0&&x.log.length){
    const last=x.log.at(-1),n=Math.min(last.n,-diff)
    last.n-=n;diff+=n
    if(!last.n)x.log.pop()
   }
  }
  if(!id&&note)x.log.push({d:day(),n:1})
  touch(Object.assign(x,v))
  save(progress?'อัปเดตหน้าที่อ่านแล้ว':book?'บันทึกหนังสือแล้ว':note?'บันทึกโน้ตแล้ว':'บันทึกคลิปแล้ว')
 }
}
// Preserve the form nodes, including any edits, until the user confirms.
modal.addEventListener('click',e=>{
 const trigger=e.target.closest('button[data-remove]')
 if(trigger&&!busy)reviewRemoval(trigger)
})
function reviewRemoval(trigger){
 const key=trigger.hasAttribute('data-playlist')?'playlists':trigger.hasAttribute('data-habit')?'habits':'items'
 const rows=db[key]||[]
 const item=rows.find(x=>x.id===trigger.dataset.remove)
 const editor=[...modal.childNodes],offset=modal.scrollTop
 const linked=key!=='items'?0:db.items.filter(x=>x.type==='note'&&x.src===item?.id).length
 const detail=linked?' โน้ตที่เชื่อมไว้ '+linked+' รายการจะยังอยู่':''
 const name=item?.title||labels[item?.type]||'รายการนี้'
 show(key==='playlists'?'ลบเฉพาะลิสต์นี้ไหม?':key==='habits'?'ลบนิสัยและประวัติทั้งหมดไหม?':'ลบรายการนี้ไหม?',`<section class="removal">
  <strong>${esc(name)}</strong>
  <p>${key==='playlists'?'คลิปและประวัติการฟังจะยังอยู่ครบ':'รายการนี้และสถิติที่เกี่ยวข้องจะถูกลบจากบัญชีของคุณ'+detail}</p>
  <p role="alert" class="danger"></p>
  <div class="pair"><button type="button" class="cancel">ยกเลิก</button><button type="button" class="accept">ยืนยันลบ</button></div>
 </section>`)
 const cancel=modal.querySelector('.cancel'),accept=modal.querySelector('.accept')
 const error=modal.querySelector('[role=alert]')
 function back(e){
  e.preventDefault()
  if(busy)return
  modal.removeEventListener('cancel',back)
  modal.replaceChildren(...editor)
  trigger.focus({preventScroll:true})
  modal.scrollTop=offset
 }
 modal.querySelector('[aria-label="ปิด"]').onclick=cancel.onclick=back
 modal.addEventListener('cancel',back)
 cancel.focus({preventScroll:true})
 if(!item||rows.filter(x=>x.id===item.id).length!==1){
  error.textContent='ระบุรายการไม่ได้ กรุณาปิดแล้วโหลดหน้าใหม่'
  accept.disabled=true
  return
 }
 accept.onclick=async()=>{
  if(busy||accept.disabled)return
  accept.disabled=true
  accept.textContent='กำลังลบ…'
  error.textContent=''
  const data={...db,[key]:rows.filter(x=>x!==item)}
  if(item.type==='listen')data.playlists=db.playlists.map(p=>({...p,clips:p.clips.filter(id=>id!==item.id)}))
  const result=await save(key==='playlists'?'ลบลิสต์แล้ว':'ลบรายการแล้ว',{data,error})
  if(result){
   modal.removeEventListener('cancel',back)
  }else{
   if(error.dataset.reload)accept.hidden=true
   else{
    accept.disabled=false
    accept.textContent='ลองลบอีกครั้ง'
   }
  }
 }
}

function backup(){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(db)],{type:'application/json'}));a.download='GT-Community-'+day()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)}
async function restore(input){if(!input.files.length)return;try{let o=JSON.parse(await input.files[0].text());if(!validHabits(o.habits)||!validCover(o.cover)||!Array.isArray(o.goals)||![6,16].includes(o.goals.length)||!o.goals.every(n=>Number.isSafeInteger(n)&&n>=0)||!Array.isArray(o.items)||!o.items.every(x=>all.includes(x.type)&&typeof x.id==='string'&&/^[a-f0-9-]{36}$/.test(x.id)&&typeof x.title==='string'&&(!x.url||validUrl(x.url))&&(!x.src||typeof x.src==='string')&&(x.type!=='read'||Number.isSafeInteger(x.page)&&Number.isSafeInteger(x.total)&&x.total>=0&&x.page>=0&&(!x.total||x.page<=x.total))&&Array.isArray(x.log)&&x.log.every(l=>typeof l.d==='string'&&Number.isSafeInteger(l.n)&&l.n>0)))throw Error();prepareCollections(o);if(confirm('แทนที่ข้อมูลปัจจุบันด้วยไฟล์นี้?')){db=o;save()}}catch{alert('ไฟล์สำรองไม่ถูกต้อง')}}
let date=day();setInterval(()=>{if(me?.status==='active'&&date!==day()){date=day();if(tab==='home'||tab==='growth')render()}},30000)
const all=[...types,'exercise','post','frog','emotion','income'],names=[...titles,'ออกกำลังกาย','ลงคอนเทนต์','กินกบ · เอาชนะความกลัว','จัดการอารมณ์','เพิ่มรายได้ / สร้างยอดขาย'],measures=[...units,'นาที','โพสต์','เรื่อง','ครั้ง','บาท']
Object.assign(paths,{growth:'M3 20V15H7V20ZM10 20V11H14V20ZM17 20V7H21V20ZM3 10L15 2M10 2H15V6',exercise:'M3 9V15M6 6V18M6 12H18M18 6V18M21 9V15',post:'M3 9H8L20 4V19L8 14H3ZM7 14L9 21H12L10 15',frog:'M2 21L12 7L22 21ZM12 7V2H20L17 4L20 6H12',emotion:'M12 21L4 13C-3 5 7 0 12 7C17 0 27 5 20 13Z',income:paths.growth,moon:'M20 15A9 9 0 0 1 9 3A9 9 0 0 0 20 15Z',sun:'M17 12A5 5 0 1 1 7 12A5 5 0 1 1 17 12M12 1V4M12 20V23M1 12H4M20 12H23M4 4L6 6M18 18L20 20M4 20L6 18M18 6L20 4'})
function theme(dark){document.documentElement.classList.toggle('dark',dark);let el=$('#theme');el.innerHTML=icon(dark?'sun':'moon');el.title=dark?'เปลี่ยนเป็นธีมสว่าง':'เปลี่ยนเป็นธีมมืด';el.setAttribute('aria-label',el.title);$('meta[name="theme-color"]').content=dark?'#191917':'#ffffff'}
function toggleTheme(){let d=!document.documentElement.classList.contains('dark');theme(d);localStorage.setItem('gtTheme',d?'dark':'light')}
paths.camera='M3 7H7L9 4H15L17 7H21V20H3ZM16 13A4 4 0 1 1 8 13A4 4 0 1 1 16 13Z'
theme(localStorage.getItem('gtTheme')==='dark')
const index=(i,j)=>i<3?i+j*3:6+(i-3)*2+j,goal=(i,j)=>db.goals[index(i,j)]||0
function goals(){
 form('เป้าหมายของฉัน','<p class="muted">เลือกเริ่มเท่าที่ไหว ใส่ 0 หรือเว้นว่างเพื่อพักเป้า ปรับเพิ่มได้ทุกเมื่อโดยไม่เสียประวัติ</p>'+all.map((k,i)=>`<div class="goal"><b>${names[i]} · ${measures[i]}</b><div class="pair">${['ต่อวัน','ต่อเดือน'].map((l,j)=>field('v'+index(i,j),l,goal(i,j)||'','type="number" inputmode="numeric" min="0" max="999999999" placeholder="ยังไม่ตั้ง"')).join('')}</div></div>`).join(''),v=>{db.goals=Array.from({length:16},(_,i)=>Number(v['v'+i]||0));save()},'')
}
function record(i,id){
 if(i<3)return quick(all[i])
 const x=find(id)||{id:uid(),type:all[i],log:[]}
 form(names[i],field('n','จำนวน ('+measures[i]+')',x.log[0]?.n??([3,7].includes(i)?'':1),'type="number" min="1" max="999999999" inputmode="numeric" required')+`<label>${['วันนี้ออกกำลังกายอะไร','โพสต์เรื่องอะไร','วันนี้กล้าทำอะไร','รู้สึกอย่างไร รับมือยังไง','รายได้หรือยอดขายมาจากไหน'][i-3]}<textarea name="detail" placeholder="จดเพิ่มได้ตามต้องการ">${esc(x.detail)}</textarea></label>`,v=>{x.log=[{d:x.log[0]?.d||day(),n:+v.n}];x.title=names[i]+' · '+Number(v.n).toLocaleString()+' '+measures[i];x.detail=v.detail;touch(x);save()},id?`<button type="button" class="danger wide" data-remove="${esc(id)}">ลบรายการ</button>`:'')
}
function recent(x){
 const i=all.indexOf(x.type)
 const title=x.type==='income'&&x.log[0]?names[i]+' · '+x.log[0].n.toLocaleString()+' '+measures[i]:x.title
 return `<button class="recent" onclick="${i<3?"edit('"+x.type+"','"+x.id+"')":"record("+i+",'"+x.id+"')"}">${badge(x.type)}<span>${esc(title)}<br><small>${esc(x.detail||x.cat||(x.type==='income'?'วันที่บันทึก':names[i]))} · ${esc(x.log[0]?.d||x.updated)}</small></span></button>`}
function activity(i,j){
 let k=all[i],g=goal(i,j),n=count(k,day().slice(0,j?7:10)),d=new Date(),left=new Date(d.getFullYear(),d.getMonth()+1,0).getDate()-d.getDate()+1
 return `<div class="activity ${k}">${badge(k)}<div style="flex:1;min-width:0"><div class="row"><b>${names[i]}</b><span>${n.toLocaleString()}${g?' / '+g.toLocaleString():''} ${measures[i]}</span></div>${g?bar(n,g):''}${g&&j&&n<g?'<small>เหลือเฉลี่ยวันละ '+Math.ceil((g-n)/left).toLocaleString()+' '+measures[i]+'</small>':''}</div><button class="plus" aria-label="${k==='income'?'บันทึกรายได้หรือยอดขาย':'เพิ่ม'+names[i]}" onclick="record(${i})">${icon('plus')}</button></div>`
}
function panel(j){
 const a=all.map((_,i)=>i).filter(i=>goal(i,j))
 return `<article><div class="row"><h2>${j?'เป้าหมายเดือนนี้':'เป้าหมายวันนี้'}</h2><button class="text" onclick="goals()">${icon('gear')}ตั้งเป้า</button></div>${a.map(i=>activity(i,j)).join('')||'<div class="empty">'+icon(j?'growth':'leaf')+(j?'ตั้งเป้ารวมทั้งเดือนเมื่อพร้อม':'เริ่มจากเรื่องเล็ก ๆ วันละอย่าง')+'<br><button class="text" onclick="goals()">เลือกเป้าหมายของฉัน</button></div>'}</article>`
}
function showPicker(){show('เพิ่มรายการ','<button class="choice habitAdd" onclick="editHabit()">'+icon('plus')+'เพิ่มนิสัย</button>'+all.map((k,i)=>`<button class="choice" onclick="record(${i})">${badge(k)}${names[i]}</button>`).join(''))}
function validCover(c){
 return c===undefined || (c && typeof c.photo==='string' && c.photo.length<900000 && /^data:image\/jpeg;base64,[a-zA-Z0-9+/]+=*$/.test(c.photo) && typeof c.title==='string' && c.title.length<=70 && [c.x,c.y].every(n=>Number.isInteger(n)&&n>=0&&n<=100))
}
function coverImage(c){
 return c?'<img class="goalPhoto" alt="ภาพเป้าหมายของฉัน" style="object-position:'+c.x+'% '+c.y+'%" src="'+c.photo+'">':''
}
async function compressCover(file){
 const url=URL.createObjectURL(file)
 try{
  const photo=new Image();photo.src=url;await photo.decode()
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
  for(let size of [1920,1440,1080,800]){
   const ratio=Math.min(1,size/Math.max(photo.naturalWidth,photo.naturalHeight))
   canvas.width=Math.max(1,Math.round(photo.naturalWidth*ratio));canvas.height=Math.max(1,Math.round(photo.naturalHeight*ratio))
   ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height)
   ctx.drawImage(photo,0,0,canvas.width,canvas.height)
   const jpeg=canvas.toDataURL('image/jpeg',.84)
   if(jpeg.startsWith('data:image/jpeg;base64,')&&jpeg.length<900000)return jpeg
  }
  throw Error()
 }finally{URL.revokeObjectURL(url)}
}
function coverHint(width,height){
 const w=width<=600?1200:1920
 const h=Math.round(w*height/width/10)*10
 return 'ขนาดแนะนำสำหรับจอนี้ '+w+' × '+h+' พิกเซล'
}
function editCover(){
 const draft={x:50,y:50,title:'',...db.cover}
 show('ภาพเป้าหมาย',`<p class="muted">เลือกรูปที่อยากเห็นทุกครั้งที่เปิดหน้าวันนี้</p>
 <div id="sample" class="hero"><h1></h1></div>
 <div class="sizeTip"><b id="sizeHint"></b><small>ใช้รูปขนาดอื่นได้ ขอบภาพอาจถูกตัดตามหน้าจอ</small></div>
 <label class="choice pick">${icon('camera')}เลือกรูปจากเครื่อง<input id="photo" type="file" accept="image/*"></label>
 <div role="status" id="feedback" class="muted"></div>
 <label>ข้อความบนภาพ (ไม่บังคับ)<input id="caption" maxlength="70" placeholder="เช่น พาครอบครัวไปเที่ยวญี่ปุ่น" value="${esc(draft.title)}"></label>
 <label id="position">ตำแหน่งภาพ<input type="range" aria-label="ตำแหน่งภาพ" min="0" max="100" value="50"></label>
 <small>รูปจะบันทึกในบัญชีของคุณและไฟล์สำรอง</small>
 <button class="primary" id="applyCover">บันทึกภาพเป้าหมาย</button>
 ${db.cover?'<button class="danger" id="resetCover">กลับไปใช้ภาพเดิมของแอป</button>':''}`)
 const sample=$('#sample'),file=$('#photo'),apply=$('#applyCover'),caption=$('#caption'),slider=$('#position input'),feedback=$('#feedback'),position=$('#position')
 let axis='y'
 const ratio=$('main .hero').getBoundingClientRect()
 sample.style.aspectRatio=ratio.width+'/'+ratio.height
 $('#sizeHint').textContent=coverHint(ratio.width,ratio.height)
 function update(){
  sample.querySelector('h1').textContent=caption.value.trim()||'สวัสดี '+me.nickname
  const image=sample.querySelector('img')
  if(image)image.style.objectPosition=draft.x+'% '+draft.y+'%'
 }
 function preview(){
  sample.classList.toggle('custom',!!draft.photo)
  sample.innerHTML='<h1></h1>';position.hidden=true;apply.disabled=!draft.photo
  if(draft.photo){
   const image=new Image();image.className='goalPhoto'
   image.onload=()=>{
    axis=image.naturalWidth/image.naturalHeight>ratio.width/ratio.height?'x':'y'
    position.firstChild.nodeValue=axis==='x'?'เลื่อนภาพซ้าย–ขวา':'เลื่อนภาพขึ้น–ลง'
    position.hidden=false;slider.value=draft[axis]
   }
   image.src=draft.photo;sample.prepend(image)
  }
  update()
 }
 caption.oninput=update
 slider.oninput=()=>{draft[axis]=Number(slider.value);update()}
 file.onchange=async()=>{
  if(!file.files.length)return
  file.disabled=apply.disabled=true;feedback.textContent='กำลังเตรียมรูป…'
  try{draft.photo=await compressCover(file.files[0]);draft.x=draft.y=50;feedback.textContent='';preview()}
  catch{feedback.textContent='เปิดรูปนี้ไม่ได้ ลองเลือกรูป JPG หรือ PNG ครับ'}
  finally{file.value='';file.disabled=false;apply.disabled=!draft.photo}
 }
 apply.onclick=()=>{draft.title=caption.value.trim();if(validCover(draft)){db.cover=draft;save('เปลี่ยนภาพเป้าหมายแล้ว')}}
 if(db.cover)$('#resetCover').onclick=()=>{if(confirm('ลบรูปกับข้อความเป้าหมายแล้วกลับไปใช้ภาพเดิมของแอป?')){delete db.cover;save('กลับไปใช้ภาพเดิมแล้ว')}}
 preview()
}
const states={pending:'รออนุมัติ',active:'ใช้งานอยู่',suspended:'ระงับสิทธิ์',rejected:'ไม่อนุมัติ'}
async function api(action,data={},signal){
 const headers={'Content-Type':'application/json','X-GT':'1'}
 const token=action==='emailConfig'?null:await GTEmail.token()
 if(token)headers['X-GT-Email']=token
 if(!token && me?.emailLogin)throw Object.assign(new Error(),{code:401})
 const r=await fetch('/api',{signal,method:'POST',cache:'no-store',headers,body:JSON.stringify({action,identity:me?.identity,...data})})
 if(!r.ok)throw Object.assign(new Error(),{code:r.status})
 return r.json()
}
function emailAccess(){
 gate('เข้าสู่ GT Community',GTEmail.form()+
  '<p class="muted">สมาชิกใหม่ยืนยันอีเมล แล้วส่งคำขอให้เบนซ์อนุมัติ</p>'+
  '<button class="text wide" onclick="GTEmail.logout(true)">เข้าด้วย ChatGPT สำหรับบัญชีเดิม</button>')
 GTEmail.wire()
}
function connectEmail(){
 show('เชื่อมอีเมลกับบัญชีนี้','<p>ยืนยันอีเมลเดิมเพื่อเข้าใช้สมุดและประวัติชุดนี้ด้วยรหัส 6 หลัก</p>'+GTEmail.form(true))
 GTEmail.wire(me.email,()=>api('linkEmail'))
}
function leave(){
 if(me?.emailLogin)return '<button class="wide" onclick="GTEmail.logout()">ออกจากระบบ</button>'
 return '<a target="_top" href="'+main.dataset.logout+'">ออกจากระบบ</a>'}
function gate(title,content){
 modal.close()
 for(const s of ['nav','#members','#gear'])$(s).hidden=true
 main.innerHTML=`<article class="gate"><div class="crest"><i class="mark" aria-label="GT"></i></div><h1>${title}</h1>${content}</article>`
}
async function start(){
 const requested=new URLSearchParams(location.search).has('members')
 if(requested)main.dataset.login='/signin-with-chatgpt?return_to='+encodeURIComponent('/?members=1')
 try{
  GTEmail.setup(await api('emailConfig'))
  me=await api('session')
  if(me.status==='linkRequired')return gate('พบอีเมลของบัญชีเดิม',
    '<p>เข้าด้วย ChatGPT ครั้งแรก แล้วเลือก ตั้งค่า · เชื่อมอีเมล เพื่อใช้ข้อมูลเดิม</p><button class="primary wide" onclick="GTEmail.logout(true)">เข้าบัญชีเดิม</button><button class="wide" onclick="GTEmail.logout()">เปลี่ยนอีเมล</button>')
  if(requested&&!me.admin)return gate('เฉพาะเจ้าของระบบ','<p>บัญชี '+esc(me.email)+' ไม่มีสิทธิ์อนุมัติ กรุณาเข้าสู่ระบบด้วยบัญชีเจ้าของ GT Community</p>'+leave()+'<a href="/">กลับหน้าหลัก</a>')
  if(me.status==='new'){
   gate('สมัครสมาชิก',`<p>${esc(me.email)}</p><form id="request">${field('nickname','ชื่อเล่น','','required maxlength="50" autocomplete="nickname"')}${field('ref','ผู้แนะนำ (ถ้ามี)','','maxlength="80"')}<p class="muted">เบนซ์จะเห็นอีเมล ชื่อเล่น และผู้แนะนำเพื่อพิจารณาคำขอ เมื่ออนุมัติแล้ว ข้อมูลการใช้งานจะบันทึกออนไลน์ในบัญชีของคุณ การแชร์สถิติปิดไว้ทุกด้าน</p><button class="primary">ส่งคำขอเข้าใช้งาน</button></form>${leave()}`)
   $('#request').onsubmit=async e=>{e.preventDefault();const v=Object.fromEntries(new FormData(e.target));if(!v.nickname.trim())return alert('กรุณาใส่ชื่อเล่น');try{await api('apply',v);location.reload()}catch{alert('ส่งไม่สำเร็จ กรุณาตรวจสอบการเชื่อมต่อ')}}
   return
  }
  if(me.status!=='active')return gate(states[me.status]||'ตรวจสอบสิทธิ์',`<p>${esc(me.nickname)} · ${esc(me.email)}</p><p>${me.status==='pending'?'ส่งคำขอแล้ว เมื่อเบนซ์อนุมัติ คุณจะเริ่มใช้งานได้':'กรุณาติดต่อเบนซ์หากต้องการสอบถามเรื่องสิทธิ์'}</p><button class="choice" onclick="location.reload()">ตรวจสอบสถานะอีกครั้ง</button>${leave()}`)
  if(!validHabits(me.data?.habits))return gate('อ่านข้อมูลนิสัยไม่ได้','<p>กรุณาติดต่อผู้ดูแลเพื่อช่วยตรวจสอบข้อมูล</p>')
  db=prepareCollections(me.data||db)
  $('nav').hidden=$('#gear').hidden=false;$('#members').hidden=!me.admin;render()
  if(requested&&me.admin)return dashboard()
  if(me.admin&&!me.data&&localStorage.getItem(key))legacy()
 }catch(e){
  if(e.code===401&&GTEmail.enabled())return emailAccess()
  if(e.code===401)return gate('เติบโตไปด้วยกัน',`<p>บันทึกสิ่งที่เรียนรู้ ตั้งเป้าหมาย และติดตามความก้าวหน้าในแบบของคุณ</p><a class="primary" target="_top" href="${main.dataset.login}">เข้าสู่ระบบด้วย ChatGPT</a><p class="muted">สมาชิกใหม่ส่งคำขอให้เบนซ์อนุมัติได้หลังลงชื่อเข้าใช้</p>`)
  gate('เชื่อมต่อไม่ได้','<button class="primary" onclick="location.reload()">ลองใหม่</button>')
 }
}
function legacy(){
 show('พบข้อมูลเดิมบนเครื่องนี้',`<p>ย้ายสำเนาบันทึก เป้าหมาย และรูปเดิมไปยังบัญชี ${esc(me.email)} เพื่อใช้ข้ามอุปกรณ์ได้ ข้อมูลเดิมยังอยู่ในเครื่อง</p><button class="choice" onclick="importOld()">นำเข้าข้อมูลเดิม</button><button class="choice" onclick="modal.close()">ไว้ภายหลัง</button>`)
}
function importOld(){
 if(me.revision&&!confirm('แทนที่ข้อมูลออนไลน์ด้วยข้อมูลเดิมจากเครื่องนี้?'))return
 try{const old=JSON.parse(localStorage.getItem(key));if(!validHabits(old.habits))throw Error();db=prepareCollections(old);save('นำเข้าข้อมูลแล้ว')}catch{alert('อ่านข้อมูลเดิมไม่ได้')}
}

modal.addEventListener('cancel',e=>{if(busy)e.preventDefault()})
function unsaved(reason){
 show('ยังยืนยันการบันทึกไม่ได้',`<p>${esc(reason)}</p><button class="choice" onclick="backup()">สำรองข้อมูลที่เพิ่งแก้ไข</button><button class="choice retrySave" onclick="save()">ลองบันทึกอีกครั้ง</button><button class="choice" onclick="if(confirm('โหลดข้อมูลล่าสุดจากบัญชี? ส่วนที่ยังไม่ได้บันทึกจะหายไป'))location.reload()">โหลดข้อมูลจากบัญชี</button>`)
}
async function save(msg='บันทึกแล้ว',removal=null){
 if(busy)return
 busy=true
 const sync=$('#sync'),controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),20000)
 const button=!removal&&modal.open&&modal.querySelector('button.primary,button.retrySave')
 if(button)button.textContent='กำลังบันทึก…'
 const previousSync={hidden:sync.hidden,nodes:[...sync.childNodes]}
 sync.hidden=false;sync.textContent=removal?'กำลังลบ…':'กำลังบันทึก…'
 document.body.inert=true;modal.inert=true
 try{
  const data=removal?removal.data:db
  const result=await api('save',{data,revision:me.revision},controller.signal)
  if(result.revision!==me.revision+1)throw Error()
  me.revision=result.revision
  if(removal)db=data
 }catch(e){
  const reason=({401:'กรุณาสำรองข้อมูลก่อนเข้าสู่ระบบอีกครั้ง',403:'กรุณาตรวจสอบบัญชีและสิทธิ์เข้าใช้งาน สำรองข้อมูลก่อนเปิดใหม่',409:'ข้อมูลออนไลน์มีการเปลี่ยนแปลง กรุณาสำรองข้อมูลก่อนโหลดข้อมูลล่าสุด',413:'ข้อมูลเกินขนาดที่รองรับ กรุณาสำรองแล้วลดขนาดรูปหรือรายการ',400:'รูปแบบข้อมูลไม่ถูกต้อง โปรดสำรองข้อมูลและติดต่อผู้ดูแล'})[e.code]||'ตรวจสอบอินเทอร์เน็ตแล้วลองบันทึกอีกครั้ง'
  if(removal){
   sync.hidden=previousSync.hidden
   sync.replaceChildren(...previousSync.nodes)
   if([401,403,409].includes(e.code))removal.error.dataset.reload='1'
   removal.error.textContent=e.code===409?'ข้อมูลในบัญชีเปลี่ยนไป กรุณายกเลิกและโหลดหน้าใหม่เพื่อตรวจสอบรายการก่อนลบ':
    'ยังยืนยันการลบไม่ได้ '+reason.replace('ลองบันทึกอีกครั้ง','ลองลบอีกครั้ง')
   return false
  }
  sync.innerHTML='ยังยืนยันการบันทึกไม่ได้ <button class="text">ดูรายละเอียด</button>'
  sync.querySelector('button').onclick=()=>unsaved(reason)
  if(tab!=='admin' && tab!=='feed')render()
  unsaved(reason)
  return
 }finally{
  clearTimeout(timeout);document.body.inert=false;modal.inert=false;busy=false
 }
 sync.hidden=true;modal.close();toast('✓ '+msg);render();return true
}
function settings(){
 show('บัญชีของฉัน',`<p>${esc(me.nickname)} · ${esc(me.email)}</p><small>GT Community V1.4 · บันทึกออนไลน์ เปิดหน้าใหม่เพื่อโหลดข้อมูลล่าสุด</small>${GTEmail.enabled()&&!me.emailLogin?'<button class="choice" onclick="connectEmail()">เชื่อมอีเมล</button>':''}<button class="choice" onclick="goals()">ตั้งเป้าหมาย</button>${me.admin?'<button class="choice" onclick="dashboard()">จัดการสมาชิก</button>':'<button class="choice" onclick="sharing()">เลือกสิ่งที่แชร์กับเบนซ์</button>'}${me.admin&&localStorage.getItem(key)?'<button class="choice" onclick="legacy()">นำเข้าข้อมูลเดิมจากเครื่องนี้</button>':''}<button class="choice" onclick="backup()">สำรองข้อมูล (.json)</button><label>นำข้อมูลกลับมาใช้<input type="file" accept=".json" onchange="restore(this)"></label>${leave()}`)
}
function sharing(){
 form('เลือกสถิติที่แชร์',`<p>เบนซ์จะเห็นเฉพาะยอดรวมเดือนนี้ของข้อที่เลือก รวมถึงยอดใหม่ที่บันทึกในเดือนนี้ ตามเวลาไทย</p><small>ไม่แสดงข้อความ รูป หรือประวัติรายครั้ง ปิดทุกข้อแล้วบันทึกเพื่อหยุดแชร์ทั้งหมด</small>`+all.map((k,i)=>`<label class="line"><input type="checkbox" name="${k}" ${me.share.includes(k)?'checked':''}>${names[i]} (${measures[i]})</label>`).join(''),async v=>{
  try{const share=Object.keys(v);await api('share',{share});me.share=share;modal.close();toast(share.length?'บันทึกการแชร์แล้ว':'หยุดแชร์แล้ว')}catch{alert('บันทึกไม่สำเร็จ กรุณาลองใหม่')}
 })
}
let group='pending'
async function dashboard(){
 if(!me.admin)return
 try{
  roster=(await api('list')).members
  modal.close();tab='admin';navigation()
  main.innerHTML=`<div class="row section"><h2>จัดการสมาชิก</h2><button class="text" onclick="dashboard()">รีเฟรช</button></div><div class="actions" id="groups"></div><input type="search" id="lookup" placeholder="ค้นหาชื่อ อีเมล หรือผู้แนะนำ" oninput="membersList()"><div id="results"></div>`
  membersList();window.scrollTo(0,0)
 }catch{alert('ดึงรายชื่อไม่ได้ กรุณาโหลดหน้าใหม่')}
}
function membersList(){
 $('#groups').innerHTML=Object.keys(states).map(s=>`<button aria-pressed="${group===s}" onclick="group='${s}';membersList()">${states[s]} ${roster.filter(r=>r.status===s).length}</button>`).join('')
 const q=$('#lookup').value.trim().toLowerCase()
 $('#results').innerHTML=roster.map((r,i)=>{
 if(group!==r.status||![r.nickname,r.email,r.ref].join(' ').toLowerCase().includes(q))return ''
 const act=(s,t)=>`<button onclick="manage(${i},'${s}','${t}')">${t}</button>`
 return `<article class="item"><h3>${esc(r.nickname)}</h3><p>${esc(r.email)}</p><small>สมัคร ${new Date(r.joined).toLocaleDateString('th-TH')} · ผู้แนะนำ ${esc(r.ref||'ไม่ระบุ')}</small>${group==='active'?'<p>แชร์เดือนนี้ · '+(r.stats.map(([k,n])=>esc(names[all.indexOf(k)])+' '+Number(n).toLocaleString()+' '+measures[all.indexOf(k)]).join(' · ')||'ไม่ได้แชร์')+'</p>':''}<div id="review${i}" class="actions">${group==='active'?act('suspended','ระงับสิทธิ์'):act('active',group==='suspended'?'เปิดสิทธิ์อีกครั้ง':'อนุมัติ')}${group==='pending'?act('rejected','ปฏิเสธ'):''}</div></article>`
 }).join('')||'<div class="empty">ไม่มีรายการในกลุ่มนี้</div>'
}
function manage(i,to,title){
 const r=roster[i]
 if(!me.admin||!r)return
 const card=$('#review'+i)
 card.innerHTML=`<section class="review"><b>ยืนยันการ${title} ${esc(r.nickname)}?</b><p>${esc(r.email)}</p><div class="actions"><button class="accept">ยืนยัน${title}</button><button class="cancel">ยกเลิก</button></div></section>`
 card.querySelector('.cancel').onclick=membersList
 const accept=card.querySelector('.accept')
 accept.onclick=async()=>{
  if(accept.disabled)return
  card.querySelectorAll('button').forEach(b=>b.disabled=true)
  accept.textContent='กำลังบันทึก…'
  try{
   const result=await api('manage',{target:r.uid,from:r.status,to})
   if(!result.ok)throw Error()
   group=to
   await dashboard()
   toast(title+'แล้ว')
  }catch(e){
   const msg=({401:'กรุณาเข้าสู่ระบบอีกครั้ง',403:'กรุณาเปิดด้วยบัญชีเจ้าของระบบ',409:'สถานะเปลี่ยนไปแล้ว กรุณาตรวจสอบรายชื่อใหม่'})[e.code]||'ยังยืนยันผลไม่ได้ กรุณาตรวจสอบสถานะก่อนกดซ้ำ'
   card.innerHTML='<p role="alert">'+msg+'</p><a href="/?members=1">โหลดสถานะล่าสุด</a>'
  }
 }
 card.scrollIntoView({block:'nearest'})
}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
start()

function reportLabel(key){
 return key==='habits'?'นิสัยที่ทำสำเร็จ':names[all.indexOf(key)]
}
function reportUnit(key){
 return key==='habits'?'ข้อ':measures[all.indexOf(key)]
}
function reportRows(stats){
 return Object.entries(stats).map(([k,n])=>{
  return `<div class="reportStat">${badge(k==="habits"?"leaf":k)}<span>${reportLabel(k)}</span><b>${Number(n).toLocaleString()} ${reportUnit(k)}</b></div>`
 }).join('')
}
function dailyDate(d){return new Date(d+'T12:00:00+07:00').toLocaleDateString('th-TH',{day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Bangkok'})}
function reportCard(r){
 const time=new Date(r.updated).toLocaleTimeString('th-TH',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Bangkok'})
 return `<article class="report"><div class="line"><div class="initial">${esc(Array.from(r.nickname)[0])}</div><div><h3>${esc(r.nickname)}${r.mine?' · คุณ':''}</h3><small>อัปเดต ${time} น.</small></div></div><div class="stats">${reportRows(r.stats)}</div><div class="row">${r.mine?`<small>♥ ${r.hearts} กำลังใจ</small>`:`<button class="heart" aria-pressed="${!!r.liked}" onclick="cheer(this,'${r.id}',${!r.liked})">${r.liked?'♥ ส่งแล้ว':'♡ ให้กำลังใจ'} · ${r.hearts}</button>`}${me.admin||r.mine?`<button class="text" onclick="withdraw('${r.id}',${!!r.mine})">${r.mine?'ถอนโพสต์':'นำออก'}</button>`:''}</div></article>`
}
async function feedPage(date=''){
 const token=Symbol();feedPage.latest=token
 const y=date?window.scrollY:0
 if(!$('#feedBody'))main.innerHTML='<div class="empty">กำลังโหลดฟีด…</div>'
 try{
 const data=await api('feed',{date})
 if(tab!=='feed'||feedPage.latest!==token)return
 const posted=data.rows.some(r=>r.mine)&&data.today===data.date
 main.innerHTML=`<section id="feedBody"><div class="row"><h1>กลุ่ม GT</h1><button class="primary" onclick="composeReport()">${posted?'อัปเดตผลวันนี้':'แชร์ผลวันนี้'}</button></div><p class="muted">ผลการพัฒนารายวัน · เฉพาะสมาชิกที่ผ่านอนุมัติ</p><div class="feedTools"><input aria-label="วันที่ในฟีด" type="date" max="${data.today}" value="${data.date}" id="feedDate" onchange="feedPage(this.value)"><button onclick="feedPage()">วันนี้</button><button onclick="feedPage($('#feedDate').value)">รีเฟรช</button></div><div class="row"><b>${dailyDate(data.date)}</b><small>${data.rows.length} รายงาน</small></div><div class="reports">${data.rows.map(reportCard).join('')}</div>${data.rows.length?'':'<article class="empty">'+icon('feed')+'ยังไม่มีใครแชร์ผลในวันนี้</article>'}</section>`
 window.scrollTo(0,y)
 }catch{if(tab==='feed'&&feedPage.latest===token)main.innerHTML='<article>โหลดฟีดไม่ได้ <button onclick="location.reload()">ตรวจสอบสิทธิ์อีกครั้ง</button></article>'}
}
async function composeReport(){
 if(!$('#sync').hidden)return unsaved('กรุณาบันทึกข้อมูลให้สำเร็จก่อนแชร์')
 show('แชร์ผลวันนี้','<p class="muted" id="loadingReport">กำลังเตรียมสรุป…</p>')
 const loading=$('#loadingReport')
 let data
 try{data=await api('feed',{})}
 catch{
  if(modal.open && loading.isConnected)show('โหลดข้อมูลไม่ได้','<button class="choice" onclick="composeReport()">ลองอีกครั้ง</button>')
  return
 }
 if(!modal.open || !loading.isConnected)return
 const mine=data.rows.find(r=>r.mine),today=data.today
 const completed=habits().filter(h=>!h.paused&&habitComplete(h,today)).length
 const amount=k=>k==='habits'?completed:count(k,today)
 const available=[...all.slice(0,7),'habits'].filter(k=>amount(k)>0)
 if(!available.length)return show('แชร์ผลวันนี้',`<p>ยังไม่มีผลที่แชร์ได้สำหรับวันที่ ${dailyDate(today)} ตามเวลาไทย ลองบันทึกกิจกรรมก่อนครับ</p><button class="choice" onclick="showPicker()">บันทึกกิจกรรม</button>`)
 show('เลือกผลที่จะแชร์',`<p class="muted">เลือกยอดที่จะแชร์พร้อมชื่อเล่น ชื่อนิสัย เนื้อหาโน้ต และรายได้จะเก็บไว้เป็นส่วนตัว</p>${available.map(k=>`<label class="reportStat"><input type="checkbox" value="${k}" ${mine?.stats[k]?'checked':''}><span>${reportLabel(k)}</span><b>${amount(k)} ${reportUnit(k)}</b></label>`).join('')}<button class="primary wide" id="reviewPost">ดูตัวอย่าง</button>`)
 const draft=modal.innerHTML
 function wire(){
 $('#reviewPost').onclick=()=>{
 const chosen=[...modal.querySelectorAll('input:checked')].map(el=>el.value)
 if(!chosen.length){$('#reviewPost').textContent='เลือกอย่างน้อย 1 รายการเพื่อดูตัวอย่าง';return}
 const stats=Object.fromEntries(chosen.map(k=>[k,amount(k)]))
 const text=[me.nickname,dailyDate(today),...chosen.map(k=>reportLabel(k)+' '+amount(k).toLocaleString()+' '+reportUnit(k))].join('\n')
 show('ตัวอย่างก่อนแชร์',`<h3>${esc(me.nickname)}</h3><small>${dailyDate(today)} · เวลาไทย</small>
  <div class="stats">${reportRows(stats)}</div>
  <p class="muted">โพสต์ในกลุ่ม GT จะเห็นได้โดยสมาชิกที่ผ่านอนุมัติทุกคน ${mine?'และจะแทนที่โพสต์เดิมของวันนี้':''}</p>
  <button id="sendPost" class="primary wide">${mine?'อัปเดตโพสต์ในกลุ่ม GT':'โพสต์ในกลุ่ม GT'}</button>
  ${navigator.share?'<button class="softBtn wide" id="sendLine">แชร์ผ่าน LINE หรือแอปอื่น</button>':''}
  <button class="wide" id="copyResult">คัดลอกข้อความไปส่งใน LINE</button>
  <p role="status" id="copyFeedback"></p>
  <button id="editPost" class="text wide">กลับไปเลือกใหม่</button>`)
 const feedback=$('#copyFeedback')
 if($('#sendLine'))$('#sendLine').onclick=async()=>{
  try{await navigator.share({text})}
  catch(error){if(error.name!=='AbortError')feedback.textContent='เปิดเมนูแชร์ไม่ได้ ลองคัดลอกข้อความได้เลย'}
 }
 $('#copyResult').onclick=async()=>{
  try{await navigator.clipboard.writeText(text);feedback.textContent='คัดลอกแล้ว วางในแชตที่ต้องการได้เลย'}
  catch{
   const box=document.createElement('textarea')
   box.readOnly=true
   box.value=text
   feedback.replaceChildren('เลือกข้อความแล้ว กดคัดลอกบนอุปกรณ์ได้เลย',box)
   box.focus()
   box.select()
  }
 }
 $('#editPost').onclick=()=>{modal.innerHTML=draft;modal.querySelectorAll('input').forEach(el=>el.checked=chosen.includes(el.value));wire()}
 $('#sendPost').onclick=async e=>{
 const btn=e.currentTarget;btn.disabled=true
 try{await api('publish',{chosen,date:today,revision:me.revision});modal.close();go('feed');toast('แชร์ผลวันนี้แล้ว')}
 catch(err){show('แชร์ไม่สำเร็จ','<p>'+(err.code===409?'วันหรือข้อมูลเปลี่ยนไป กรุณาโหลดใหม่และตรวจยอดอีกครั้ง':'กรุณาตรวจสอบการเชื่อมต่อและสิทธิ์สมาชิก')+'</p><button class="choice" onclick="location.reload()">โหลดใหม่</button>')}
 }
 }
 }
 wire()
}
async function cheer(btn,id,like){
 btn.disabled=true
 try{await api('cheer',{id,like});if(tab==='feed')await feedPage($('#feedDate').value)}
 catch{btn.disabled=false;toast('ส่งกำลังใจไม่สำเร็จ')}
}
function withdraw(id,mine){
 show(mine?'ถอนโพสต์ของคุณ?':'นำโพสต์นี้ออกจากฟีด?',`<p>รายงานและกำลังใจจะหายจากฟีด ข้อมูลที่บันทึกไว้ส่วนตัวยังอยู่ครบ</p><button class="primary wide" id="removeReport">ยืนยันนำออก</button><button class="wide" onclick="modal.close()">ยกเลิก</button>`)
 $('#removeReport').onclick=async e=>{
 e.currentTarget.disabled=true
 try{await api('withdraw',{id});modal.close();await feedPage($('#feedDate').value);toast('นำออกแล้ว')}
 catch{show('นำออกไม่สำเร็จ','กรุณารีเฟรชฟีดแล้วลองใหม่')}
 }
}
