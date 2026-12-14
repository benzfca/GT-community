import { AuthClient } from '@supabase/auth-js'
let client
export function setup(config) {
 if (!config) return
 client = new AuthClient({
  url: config.url + '/auth/v1',
  headers: {apikey: config.key},
  storageKey: 'gt-login-' + new URL(config.url).hostname,
  detectSessionInUrl: false,
  persistSession: true,
  autoRefreshToken: true
 })
}
export function enabled() { return !!client }
export async function token() {
 if (!client) return null
 const {data,error} = await client.getSession()
 if (error) throw error
 return data.session?.access_token
}
export async function logout(useNative=false) {
 if (client) {
  const {error}=await client.signOut({scope:'local'})
  if (error) {
   alert('ออกจากระบบไม่สำเร็จ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองอีกครั้ง')
   return
  }
 }
 const main=document.querySelector('main')
 location.replace(useNative ? main.dataset.login : main.dataset.logout)
}

export function form(link=false) {
 return `<form id="emailEntry">
   <label>อีเมล<input type="email" required name="address" autocomplete="email" autocapitalize="none" maxlength="254" placeholder="name@example.com" ${link?'readonly':''}></label>
   <label hidden id="codeLabel">รหัส 6 หลักจากอีเมล<input disabled name="otp" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="one-time-code" required></label>
   <p role="status" class="muted"></p>
   <button class="primary wide" type="submit">รับรหัสทางอีเมล</button>
   <button type="button" class="text wide" id="resend" hidden>ส่งรหัสอีกครั้ง</button>
   ${link?'':'<button type="button" class="text wide" id="changeEmail" hidden>เปลี่ยนอีเมล</button>'}
  </form>`
}

export function wire(linkAddress='',onLinked) {
 const entry = document.querySelector('#emailEntry')
 const {address,otp} = entry.elements
 const status = entry.querySelector('[role=status]')
 const send = entry.querySelector('[type=submit]')
 const resend = entry.querySelector('#resend')
 const change = entry.querySelector('#changeEmail')
 const codeLabel = entry.querySelector('#codeLabel')
 address.value=linkAddress
 function setStage(verify) {
  codeLabel.hidden=otp.disabled=resend.hidden=!verify
  if (change) change.hidden=!verify
  address.readOnly=verify || !!linkAddress
  send.textContent=verify?'ยืนยันรหัส':'รับรหัสทางอีเมล'
  otp.value=''
 }
 if(change)change.onclick=()=>{
  setStage(false)
  status.textContent=''
  address.focus()
 }
 async function submit(verify) {
  if(send.disabled)return
  const email=address.value.trim().toLowerCase()
  const code=otp.value
  send.disabled=resend.disabled=true
  if(change)change.disabled=true
  address.readOnly=otp.readOnly=true
  status.textContent=verify?'กำลังตรวจสอบรหัส…':'กำลังส่งรหัส…'
  try {
   if(!verify){
    const {error}=await client.signInWithOtp({email,options:{shouldCreateUser:true}})
    if(error)throw error
    setStage(true)
    status.textContent='ตรวจกล่องจดหมายและโฟลเดอร์สแปม แล้วกรอกรหัสล่าสุด'
    otp.readOnly=false
    otp.focus()
    return
   }
   const {error,data}=await client.verifyOtp({email,token:code,type:'email'})
   if(error || !data.session)throw error || Error()
   if(onLinked){
    try { await onLinked() }
    catch {
     await client.signOut({scope:'local'})
     status.textContent='เชื่อมบัญชีไม่สำเร็จ กรุณาเปิดบัญชีเดิมและลองใหม่'
     return
    }
   }
   location.reload()
  }catch(error){
   status.textContent=error.status===429?'ขอรหัสบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่':
    verify?'ยืนยันไม่ได้ ตรวจรหัสล่าสุดหรือขอรหัสใหม่':'ส่งรหัสไม่สำเร็จ กรุณาตรวจอีเมลแล้วลองอีกครั้ง'
  }finally{
   send.disabled=resend.disabled=otp.readOnly=false
   address.readOnly=!otp.disabled || !!linkAddress
   if(change)change.disabled=false
  }
 }
 entry.onsubmit=e=>{e.preventDefault();submit(!otp.disabled)}
 resend.onclick=()=>submit(false)
}
