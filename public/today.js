function navigation() {
 const pages = {home:'วันนี้', note:'จด ฟัง อ่าน', feed:'กลุ่ม GT', growth:'สถิติ'}
 const current = types.includes(tab) ? 'note' : tab
 $('nav').innerHTML = Object.entries(pages).map(([key, name]) =>
  `<button ${key === current ? 'class="active" aria-current="page"' : ''} onclick="go('${key}')">${icon(key)}${name}</button>`
 ).join('')
}

function libraryTabs() {
 return `<div class="libraryTabs" role="group" aria-label="จด ฟัง อ่าน">${types.map((key,i) =>
  `<button aria-pressed="${tab === key}" onclick="go('${key}')">${icon(key)}${['สมุดจด','ฟังคลิป','หนังสือ'][i]}</button>`
 ).join('')}</div>`
}

function firstGoal(i, target) {
 if (goal(i,0) || busy) return
 db.goals[index(i,0)] = target
 save('ตั้งเป้าหมายแล้ว')
}

function goalRow(i, amount) {
 const key = all[i], target = goal(i,0)
 const reached = amount >= target
 const reading = key === 'read' ? db.items.filter(x => x.type === 'read' && bookState(x) === 'reading') : []
 const book = reading.length === 1 ? reading[0] : null
 const action = book ? `edit('read','${book.id}',true)` : `record(${i})`
 return `<button class="dailyAction ${reached?'metToday':''}" onclick="${action}">
  ${badge(key)}
  <span class="dailyLabel"><b>${names[i]}</b>
   ${book ? `<small>${esc(book.title)} · หน้า ${book.page||0}</small>` : ''}
   <small>${amount.toLocaleString()} / ${target.toLocaleString()} ${measures[i]}${reached?' · ถึงเป้าแล้ว':''}</small>
  </span>
  <span class="dailyMark">${reached?habitCheck:icon('plus')}</span>
 </button>`
}

function checkRow(h) {
 if (h.mode === 'count') return habitRow(h)
 const checked = habitComplete(h)
 return `<div class="checkLine">
  <button class="dailyAction" aria-pressed="${checked}" onclick="trackHabit('${h.id}')">
   <span class="checkBox">${checked ? habitCheck : ''}</span>
   <span class="dailyLabel"><b>${esc(h.title)}</b><small>${checked?'ทำแล้ววันนี้':'ยังไม่ได้บันทึก'}</small></span>
  </button>
  <button class="changeHabit" aria-label="แก้ไขนิสัย ${esc(h.title)}" onclick="editHabit('${h.id}')">${habitEdit}</button>
 </div>`
}

function historyDays() {
 const dates = new Set([...db.items,...habits()].flatMap(x => x.log.map(l => l.d)))
 const cursor = new Date()
 cursor.setHours(12,0,0,0)
 if (!dates.has(day(cursor))) cursor.setDate(cursor.getDate()-1)
 let streak = 0
 while (dates.has(day(cursor))) {
  streak++
  cursor.setDate(cursor.getDate()-1)
 }
 const week = Array.from({length:7}, (_,i) => {
  const date = new Date()
  date.setDate(date.getDate()-6+i)
  const logged = dates.has(day(date))
  const label = i === 6 ? 'วันนี้' : ['อา.','จ.','อ.','พ.','พฤ.','ศ.','ส.'][date.getDay()]
  return `<div class="${logged?'logged':''}" aria-label="${dailyDate(day(date))} ${logged?'มีบันทึก':'ยังไม่มีบันทึก'}">
    <small>${label}</small><span>${logged ? habitCheck : date.getDate()}</span></div>`
 }).join('')
 return `<article class="weekCard"><div class="row"><h2>7 วันล่าสุด</h2><small>บันทึกต่อเนื่อง ${streak} วัน</small></div><div class="weekDays">${week}</div></article>`
}

function home() {
 const active = habits().filter(h => !h.paused)
 const targets = all.map((key,i) => ({i,amount:count(key,day())})).filter(x => goal(x.i,0))
 const total = active.length + targets.length
 const done = active.filter(h => habitComplete(h)).length + targets.filter(x => x.amount >= goal(x.i,0)).length
 const percent = total ? Math.floor(done*100/total) : 0
 const title = db.cover?.title || 'สวัสดี ' + me.nickname
 const summary = total ? `<div class="dailySummary">
   <div class="row"><h2>วันนี้ทำแล้ว ${done} จาก ${total} ข้อ</h2><b>${percent}%</b></div>
   ${bar(done,total)}</div>
   <div class="todayList">${active.map(checkRow).join('')}${targets.map(x=>goalRow(x.i,x.amount)).join('')}</div>`
   : `<h2>เลือกสิ่งแรกที่อยากทำ</h2>
     <button class="choice" onclick="firstGoal(2,5)">${badge('read')}อ่านวันละ 5 หน้า</button>
     <button class="choice" onclick="firstGoal(1,1)">${badge('listen')}ฟังวันละ 1 คลิป</button>
     <button class="choice" onclick="editHabit()">${badge('plus')}สร้างนิสัยของฉัน</button>`
 main.innerHTML = `<section class="hero todayCover ${db.cover?'custom':''}">
   ${coverImage(db.cover)}
   <div class="line">${new Date().toLocaleDateString('th-TH',{dateStyle:'full'})}</div>
   <h1>${esc(title)}</h1>
   <button class="coverButton" aria-label="${db.cover?'เปลี่ยนภาพเป้าหมาย':'ภาพเป้าหมาย'}" onclick="editCover()">${icon('camera')}</button>
  </section>
  <div class="todayLayout">
   <article class="checkCard">
    ${summary}
    <div class="todayTools">
     <button class="text" onclick="editHabit()">${icon('plus')}เพิ่มนิสัย</button>
     <button class="text" onclick="goals()">${icon('gear')}ตั้งเป้าหมาย</button>
    </div>
    <div class="todayButtons">
     <button class="softBtn" onclick="showPicker()">${icon('plus')}เพิ่มรายการ</button>
     <button class="primary" onclick="composeReport()">${icon('share')}แชร์ผลวันนี้</button>
    </div>
   </article>
   <div class="todaySide">
    ${historyDays()}
    ${all.some((_,i)=>goal(i,1)) ? panel(1) : ''}
    ${db.items.length ? `<article><h2>รายการล่าสุด</h2>${db.items.slice(0,5).map(recent).join('')}</article>` : ''}
   </div>
  </div>`
}

function growth() {
 main.innerHTML = `<div class="row section"><h1>สถิติของฉัน</h1><button class="primary" onclick="goals()">ตั้งเป้าหมาย</button></div>
  ${historyDays()}${habitPanel()}
  <div class="lower"><article><h2>กิจกรรมวันนี้</h2>${all.map((_,i)=>activity(i,0)).join('')}</article>
  ${panel(1)}</div>
  <article style="margin-top:16px"><h2>ประวัติกิจกรรม GT</h2>${db.items.filter(x=>!types.includes(x.type)).map(recent).join('')||'<p class="muted">ยังไม่มีบันทึกกิจกรรมเพิ่มเติม</p>'}</article>`
}
