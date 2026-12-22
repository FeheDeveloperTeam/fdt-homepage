import { discordApi } from './discordApi.js'

// Patreon 후원자 = 방송 일정표 이용권.
// Patreon의 디스코드 연동이 후원 등급에 맞춰 서포트 서버(FeheDevTeam 서포터)에서 역할을 주고, 후원이 끝나면 뺀다.
// 사이트는 로그인한 사람이 그 서버에서 후원자 역할을 가졌는지만 치유미 봇 토큰으로 확인한다(Patreon API·결제 정보는 쓰지 않음).
// 역할 ID는 SCHEDULE_PATRON_ROLE_IDS(쉼표로 여러 개)에 둔다. 비어 있으면 이 기능은 꺼져 있다.
const SUPPORT_GUILD_ID = '1517171143193268346' // 서포트 서버 ID(공개 초대 링크로 누구나 알 수 있는 값)
const CACHE_MS = 60_000
const cache = new Map()

export function patronRoleIds() {
  return (process.env.SCHEDULE_PATRON_ROLE_IDS || '')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => /^\d{17,20}$/.test(s))
}

// 후원자 역할이 있으면 true. 서버에 없는 사람(404)은 false, 디스코드 API 오류도 이용권을 막지 않도록 false로 두고 기록만 남긴다.
export async function isSchedulePatron(userId) {
  const roles = patronRoleIds()
  if (!roles.length || !/^\d{17,20}$/.test(String(userId))) return false
  const guildId = process.env.SCHEDULE_PATRON_GUILD_ID || SUPPORT_GUILD_ID
  const key = `${guildId}:${userId}`
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.value
  let value = false
  try {
    const member = await discordApi(`/guilds/${guildId}/members/${userId}`)
    value = Array.isArray(member?.roles) && member.roles.some((r) => roles.includes(r))
  } catch (err) {
    if (!/: 404\b/.test(String(err?.message))) console.error('[schedulePatron]', err)
    value = false
  }
  cache.set(key, { at: Date.now(), value })
  if (cache.size > 2000) cache.delete(cache.keys().next().value)
  return value
}
