// Personal habits live in the member's journal, separate from shared GT totals.
const habitExamples=[
 ['คุมอาหาร'],['ลดน้ำตาล'],['โทรหาพ่อแม่'],
 ['นัดลูกค้าคนสำคัญ','คน'],['ทำเคส','เคส'],['ลงงาน','งาน']
]
const habits=()=>db.habits||[]
const habitCount=(h,d=day())=>h.log.find(entry=>entry.d===d)?.n||0
const habitComplete=(h,d=day())=>habitCount(h,d)>=h.goal
const habitIcon=path=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`
const habitCheck=habitIcon('M5 12l5 5L20 7')
const habitMinus=habitIcon('M5 12H19')
const habitEdit=habitIcon('M15 5l4 4M4 20l4-1L21 6l-3-3L5 16z')
const habitLimit=999999
function validHabits(rows){
 if(rows===undefined)return true
 if(!Array.isArray(rows))return false
 const ids=new Set()
 const amount=n=>Number.isSafeInteger(n)&&n>0&&n<=habitLimit
 for(const h of rows){
  if(!h||typeof h.id!=='string'||!/^[a-f0-9-]{36}$/.test(h.id)||ids.has(h.id)||
   typeof h.title!=='string'||!h.title.trim()||h.title.length>80||typeof h.paused!=='boolean'||
   !['check','count'].includes(h.mode)||typeof h.unit!=='string'||h.unit.length>16||
   !amount(h.goal)||(h.mode==='check'&&(h.goal!==1||h.unit!==''))||
   (h.mode==='count'&&!h.unit.trim())||!Array.isArray(h.log))return false
  ids.add(h.id)
  const seen=new Set()
  for(const l of h.log){
   if(!l||typeof l.d!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(l.d)||seen.has(l.d)||
    !amount(l.n)||!amount(l.goal)||(h.mode==='check'&&(l.n!==1||l.goal!==1)))return false
   seen.add(l.d)
  }
 }
 return true
}
function habitPanel(){
 const active=habits().filter(h=>!h.paused),paused=habits().filter(h=>h.paused)
 const done=active.filter(h=>habitComplete(h)).length
 return `<article class="habits">
  <div class="row"><h2>นิสัยของฉัน</h2><button class="habitAdd" onclick="editHabit()">${icon('plus')}เพิ่มนิสัย</button></div>
  ${active.length?`<div class="habitSummary"><small>วันนี้ทำครบ ${done} จาก ${active.length} ข้อ</small>${bar(done,active.length)}</div>
   <div class="habitList">${active.map(habitRow).join('')}</div>`:
   `<p class="muted">${paused.length?'เลือกกลับมาทำต่อได้ทุกเมื่อ':'เริ่มจากวันละข้อ เช่น ลดน้ำตาล หรือโทรหาพ่อแม่'}</p>`}
  ${paused.length?`<details class="pausedHabits"><summary>พักไว้ ${paused.length} ข้อ</summary>
   ${paused.map(h=>`<button class="choice" onclick="editHabit('${h.id}')">${habitEdit}${esc(h.title)}</button>`).join('')}</details>`:''}
 </article>`
}
function habitRow(h){
 const n=habitCount(h),done=n>=h.goal,title=esc(h.title),count=h.mode==='count'
 const status=count?`${n.toLocaleString()} / ${h.goal.toLocaleString()} ${esc(h.unit)}${done?' · ถึงเป้าแล้ว':''}`:done?'ทำแล้ววันนี้':'ยังไม่ได้ทำ'
 return `<div class="habitRow ${done?'reached':''}">
   <button class="habitTitle" aria-label="แก้ไขนิสัย ${title}" onclick="editHabit('${h.id}')">
    <span>${title} ${habitEdit}</span><small>${status}</small>
   </button>
   ${count?`<div class="habitStep">
    <button aria-label="ลดจำนวน ${title}" ${!n?'disabled':''} onclick="trackHabit('${h.id}',-1)">${habitMinus}</button>
    <button aria-label="เพิ่มจำนวน ${title}" ${n>=habitLimit?'disabled':''} onclick="trackHabit('${h.id}',1)">${icon('plus')}</button></div>`:
    `<button class="habitTick" aria-pressed="${done}" aria-label="${done?'ยกเลิกการทำ':'ทำแล้ว'} ${title}" onclick="trackHabit('${h.id}')">${habitCheck}</button>`}
 </div>`
}
function setHabitCount(h,n,d){
 h.log=h.log.filter(x=>x.d!==d)
 if(n)h.log.push({d,n,goal:h.goal})
}
async function trackHabit(id,delta){
 if(busy)return
 const h=habits().find(x=>x.id===id)
 if(!h||h.paused)return
 const d=day(),prev=habitCount(h,d)
 const n=h.mode==='check'?(prev?0:1):prev+delta
 if(!Number.isInteger(n)||n<0||n>habitLimit)return
 setHabitCount(h,n,d)
 const target=document.activeElement
 if(target?.matches('.dailyAction,.habitTick,.habitStep button'))target.setAttribute('aria-busy','true')
 const saved=await save(n>=h.goal?'ถึงเป้าวันนี้แล้ว':n?'บันทึกจำนวนแล้ว':'ยกเลิกบันทึกวันนี้แล้ว')
 target?.removeAttribute('aria-busy')
 if(!saved || day()!==d)return
 const undo=document.createElement('button')
 undo.textContent='ย้อนกลับ'
 undo.onclick=()=>{
  if(busy||day()!==d||!habits().includes(h)||habitCount(h,d)!==n)return
  undo.disabled=true
  setHabitCount(h,prev,d)
  save('ย้อนการบันทึกแล้ว')
 }
 $('#toast').append(undo)
 clearTimeout(timer)
 timer=setTimeout(()=>$('#toast').textContent='',4500)
}
function habitHistory(h){
 const now=new Date(),today=day(now)
 const dates=Array.from({length:7},(_,i)=>{
  const date=new Date(now.getFullYear(),now.getMonth(),now.getDate()+i-6,12)
  const l=h.log.find(x=>x.d===day(date))
  const state=l?(l.n>=l.goal?'met':'partial'):''
  const label=l?`${l.n} / ${l.goal}`:'ยังไม่มีบันทึก'
  return `<div class="${state}" aria-label="${day(date)} ${label}"><small>${date.getDate()}</small><span>${l?(h.mode==='check'?'✓':l.n):'–'}</span></div>`
 })
 const days=h.log.filter(l=>l.d.startsWith(today.slice(0,7))&&l.n>=l.goal).length
 return `<section class="habitHistory"><small>7 วันล่าสุด · เดือนนี้ทำถึงเป้า ${days} วัน</small><div>${dates.join('')}</div></section>`
}
function editHabit(id){
 const h=habits().find(x=>x.id===id),today=day()
 if(id&&!h)return
 const locked=!!h?.log.length
 show(h?'แก้ไขนิสัย':'เพิ่มนิสัย',`<form class="journal habitForm" novalidate>
  ${field('title','ชื่อนิสัย',h?.title,'maxlength="80" placeholder="เช่น โทรหาพ่อแม่" autocomplete="off"')}
  ${h?habitHistory(h):`<div class="habitSamples">${habitExamples.map(([title],i)=>`<button type="button" data-example="${i}">${title}</button>`).join('')}</div>`}
  <fieldset><legend>วิธีบันทึก</legend><div class="pair">
   <button type="button" data-mode="check">${habitCheck}ทำแล้ว</button>
   <button type="button" data-mode="count">${icon('plus')}นับจำนวน</button>
  </div></fieldset>
  <div class="pair" id="habitAmount">
   ${field('goal','เป้าต่อวัน',h?.goal||1,'inputmode="numeric" maxlength="7"')}
   ${field('unit','หน่วย',h?.unit||'ครั้ง','maxlength="16" placeholder="เช่น เคส"')}
  </div>
  ${field('current','จำนวนที่ทำวันนี้',h?habitCount(h):0,'inputmode="numeric" maxlength="7"')}
  ${locked?'<small class="hint">คงวิธีบันทึกและหน่วยเดิมไว้เพื่อให้ประวัติถูกต้อง</small>':''}
  ${h?`<label class="line"><input type="checkbox" name="paused" ${h.paused?'checked':''}>พักนิสัยนี้ไว้ เก็บประวัติเดิม</label>`:''}
  <small class="hint">เห็นเฉพาะคุณ · เริ่มนับใหม่ทุกวัน</small>
  <div class="commit"><div role="alert" class="danger"></div><button class="primary" type="submit">${h?'บันทึก':'บันทึกนิสัย'}</button></div>
 </form>${h?`<button type="button" class="danger wide" data-habit data-remove="${h.id}">ลบนิสัยและประวัติ</button>`:''}`)
 const form=modal.querySelector('form'),err=form.querySelector('[role=alert]')
 const input=k=>form.elements.namedItem(k)
 let mode=h?.mode||'check'
 function chooseMode(next){
  mode=next
  for(const b of form.querySelectorAll('[data-mode]')){
   b.setAttribute('aria-pressed',String(mode===b.dataset.mode))
   b.disabled=locked
  }
  $('#habitAmount').hidden=mode!=='count'
  if(input('current'))input('current').parentElement.hidden=mode!=='count'
  err.textContent=''
 }
 chooseMode(mode)
 input('unit').readOnly=locked
 for(const b of form.querySelectorAll('[data-mode]'))b.onclick=()=>chooseMode(b.dataset.mode)
 for(const b of form.querySelectorAll('[data-example]'))b.onclick=()=>{
  const [name,unit]=habitExamples[b.dataset.example]
  input('title').value=name
  input('unit').value=unit||'ครั้ง'
  chooseMode(unit?'count':'check')
 }
 function invalid(key,msg){err.textContent=msg;input(key).focus()}
 form.oninput=()=>{err.textContent=''}
 form.onsubmit=e=>{
  e.preventDefault()
  if(busy)return
  const title=input('title').value.trim(),count=mode==='count'
  const unit=count?input('unit').value.trim():'',target=count?pageNumber(input('goal').value):1
  if(!title)return invalid('title','กรุณาใส่ชื่อนิสัย')
  if(habits().some(x=>x.id!==id&&x.title.toLowerCase()===title.toLowerCase()))return invalid('title','มีชื่อนี้แล้ว ลองดูในรายการที่พักไว้ด้วย')
  if(!target||target>habitLimit)return invalid('goal','กำหนดเป้าต่อวันตั้งแต่ 1 ถึง 999,999')
  if(count&&!unit)return invalid('unit','ระบุหน่วยที่ต้องการนับ')
  const next={id:id||uid(),title,mode,unit,goal:target,paused:!!input('paused')?.checked,log:h?.log||[]}
  if(count||h){
   const current=count?pageNumber(input('current').value):habitCount(h,today)
   if(!Number.isInteger(current)||current>habitLimit)return invalid('current','กรอกจำนวนเต็มตั้งแต่ 0 ถึง 999,999')
   if(today!==day()&&current!==(h?habitCount(h,today):0))return invalid('current','เปลี่ยนวันแล้ว กรุณาปิดและเปิดใหม่')
   setHabitCount(next,current,today)
  }
  db.habits=h?habits().map(x=>x.id===id?next:x):[...habits(),next]
  save(!h?'เพิ่มนิสัยแล้ว':next.paused?'พักนิสัยแล้ว':'บันทึกนิสัยแล้ว')
 }
}

