type Config = { GT_AUTH_URL?: string; GT_AUTH_PUBLISHABLE_KEY?: string }

export function emailConfig(env: Config) {
 const url = env.GT_AUTH_URL?.trim().replace(/\/$/, '')
 const key = env.GT_AUTH_PUBLISHABLE_KEY?.trim()
 if (!url || !/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)) return null
 if (!key || !/^sb_publishable_[a-zA-Z0-9_-]+$/.test(key)) return null
 return {url, key}
}
export async function verifiedEmail(env: Config, token: string) {
 const config = emailConfig(env)
 if (!config || !token || token.length > 8192) return null
 const response = await fetch(config.url+'/auth/v1/user', {
  headers: {apikey:config.key, Authorization:'Bearer '+token},
  redirect:'error', signal:AbortSignal.timeout(10000)
 })
 if (response.status === 401 || response.status === 403) return null
 if (!response.ok) throw Error('Email service unavailable')
 const user = await response.json() as {
  id?:string; email?:string; email_confirmed_at?:string; is_anonymous?:boolean
 }
 if (!user.email_confirmed_at || user.is_anonymous || !user.email ||
     !user.id || !/^[a-f0-9-]{36}$/i.test(user.id)) return null
 return {
  subject:'email:'+new URL(config.url).hostname+':'+user.id,
  email:user.email.trim().toLowerCase()
 }
}
