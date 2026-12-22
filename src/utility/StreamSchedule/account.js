import { createContext, useCallback, useContext, useEffect, useState } from 'react'

// 방송 일정표 메이커 계정 상태. 메이커는 로그인 없이도 쓸 수 있고(꾸미기는 누구나 무제한), 이미지 저장 횟수만 다르다:
// 로그인 안 함(체험) 최근 7일에 1번, 디스코드 로그인 7일에 5번, 프리미엄 이용권 무제한. 프리미엄 편집기는 이용권이 있어야 열린다.
// 서버: GET /api/auth/me?include=schedule(이용권·저장 횟수, 로그인 안 했으면 체험 횟수만), POST /api/auth/me?action=schedule-save(저장 한 번 쓰기).
export const SUPPORT_EMAIL = 'help@fehe.dev'
export const MAKER_PATH = '/utility/stream-schedule'
export const EDITOR_PATH = '/utility/stream-schedule/editor'
export const ADMIN_PATH = '/utility/stream-schedule/admin'
export const SAVE_WINDOW_DAYS = 7
export const GUEST_SAVE_LIMIT = 1
export const MEMBER_SAVE_LIMIT = 5
const WINDOW_MS = SAVE_WINDOW_DAYS * 86_400_000

// 서버(api/_lib/scheduleQuota.js)와 같은 셈: 최근 7일 안의 저장 시각들로 남은 횟수와 다음에 한 번이 생기는 때를 낸다.
function quotaFrom(times, guest) {
  const limit = guest ? GUEST_SAVE_LIMIT : MEMBER_SAVE_LIMIT
  const now = Date.now()
  const recent = times.filter((t) => now - t < WINDOW_MS).sort((a, b) => a - b)
  const remaining = Math.max(0, limit - recent.length)
  const freeAt = recent.length >= limit ? recent[recent.length - limit] + WINDOW_MS : null
  return { guest, unlimited: false, canSave: remaining > 0, limit, used: Math.min(recent.length, limit), remaining, nextAt: freeAt ? new Date(freeAt).toISOString() : null }
}

// 개발 서버 전용: localStorage 'ss-dev-account'에 {"user":{...},"pass":{...}}(체험은 {"user":null})를 넣으면 로그인 없이 화면을 확인할 수 있다.
// 저장 기록은 'ss-dev-saves'(시각 배열). 배포 빌드에서는 import.meta.env.DEV가 false라 통째로 빠진다.
const DEV_KEY = 'ss-dev-account'
const DEV_SAVE_KEY = 'ss-dev-saves'
const devTimes = () => {
  try {
    return JSON.parse(localStorage.getItem(DEV_SAVE_KEY) || '[]').filter(Number.isFinite)
  } catch {
    return []
  }
}
function devAccount() {
  if (!import.meta.env.DEV) return null
  try {
    const raw = JSON.parse(localStorage.getItem(DEV_KEY) || 'null')
    if (!raw) return null
    const user = raw.user || null
    const pass = user ? raw.pass || { active: false } : null
    const quota = pass?.active ? { guest: false, unlimited: true, canSave: true } : quotaFrom(devTimes(), !user)
    return { user, pass, quota }
  } catch {
    return null
  }
}

// 계정 상태는 앱(StreamScheduleApp)에서 한 번만 불러 헤더·메이커·편집기가 함께 쓴다.
export const AccountContext = createContext(null)
export const useAccount = () => useContext(AccountContext)

export function useAccountState() {
  const [account, setAccount] = useState({ loading: true, user: null, pass: null, quota: null })
  const refresh = useCallback(() => {
    const dev = devAccount()
    if (dev) {
      setAccount({ loading: false, ...dev })
      return
    }
    fetch('/api/auth/me?include=schedule', { credentials: 'same-origin', cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : { user: null }))
      .then(({ user, scheduleQuota }) =>
        setAccount({ loading: false, user: user || null, pass: user?.schedulePass || null, quota: (user ? user.scheduleQuota : scheduleQuota) || null }),
      )
      .catch(() => setAccount({ loading: false, user: null, pass: null, quota: null, offline: true }))
  }, [])
  useEffect(() => {
    refresh()
  }, [refresh])
  const setQuota = useCallback((quota) => setAccount((a) => ({ ...a, quota })), [])
  return { ...account, active: Boolean(account.pass?.active), refresh, setQuota }
}

// 저장 한 번 쓰기. 그림을 다 만든 뒤 내려받기 직전에 부른다(만들다 실패하면 횟수가 줄지 않게).
export async function claimSave() {
  if (devAccount()) {
    const dev = devAccount()
    if (dev.quota.unlimited) return { ok: true, quota: dev.quota }
    if (!dev.quota.canSave) return { ok: false, quota: dev.quota }
    localStorage.setItem(DEV_SAVE_KEY, JSON.stringify([...devTimes(), Date.now()]))
    return { ok: true, quota: devAccount().quota }
  }
  const res = await fetch('/api/auth/me?action=schedule-save', { method: 'POST', credentials: 'same-origin', cache: 'no-store' })
  const data = await res.json().catch(() => ({}))
  if (!res.ok && res.status !== 429) throw new Error(data.error || '저장 횟수를 확인하지 못했어요. 잠시 뒤 다시 해 주세요.')
  return data
}

async function postJson(url, body) {
  const res = await fetch(url, {
    method: 'POST',
    credentials: 'same-origin',
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {}),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || '잠시 뒤 다시 해 주세요.')
  return data
}

// 선물 코드 넣기(이용권 창). 성공하면 { pass, months, permanent }
export async function redeemCode(code) {
  if (devAccount()) {
    const raw = JSON.parse(localStorage.getItem(DEV_KEY))
    raw.pass = { active: true, permanent: false, endDate: '2027-01-21', daysLeft: 31 }
    localStorage.setItem(DEV_KEY, JSON.stringify(raw))
    return { pass: raw.pass, months: 1, permanent: false, code }
  }
  return postJson('/api/auth/me?action=schedule-redeem', { code })
}

// 받은 선물 알림을 닫았다고 적기
export async function ackGift() {
  if (devAccount()) {
    const raw = JSON.parse(localStorage.getItem(DEV_KEY))
    if (raw.pass) delete raw.pass.gift
    localStorage.setItem(DEV_KEY, JSON.stringify(raw))
    return
  }
  await postJson('/api/auth/me?action=schedule-gift-seen')
}

// 운영자 화면(/utility/stream-schedule/admin): 치유미 관리자 계정만 쓸 수 있는 API(/api/admin/coins?resource=schedule-pass)
const ADMIN_API = '/api/admin/coins?resource=schedule-pass'
export async function adminLoad() {
  const res = await fetch(ADMIN_API, { credentials: 'same-origin', cache: 'no-store' })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || '목록을 불러오지 못했어요.')
  return data
}
export const adminAction = (body) => postJson(ADMIN_API, body)

// Patreon 후원 페이지. 비워 두면 이용권 창에 Patreon 칸을 보이지 않는다.
// 후원하고 Patreon에서 디스코드를 연결하면 서포트 서버에서 후원자 역할이 생기고, 그 역할로 이용권이 켜진다(api/_lib/schedulePatron.js).
export const PATREON_URL = 'https://www.patreon.com/fehe'

export function passLabel(pass) {
  if (!pass?.active) return '이용권 없음'
  if (pass.owner) return '운영자 · 무제한'
  if (pass.permanent) return '영구 이용권'
  if (pass.patron) return 'Patreon 후원'
  return `${pass.endDate}까지 (${pass.daysLeft === 0 ? '오늘까지' : `${pass.daysLeft}일 남음`})`
}

const DOW = ['일', '월', '화', '수', '목', '금', '토']
// 다음 무료 저장 시각을 한국 시간으로(예: 12월 23일(수) 14:05)
export function formatKst(iso) {
  if (!iso) return ''
  const d = new Date(new Date(iso).getTime() + 9 * 3600_000)
  const hh = String(d.getUTCHours()).padStart(2, '0')
  const mm = String(d.getUTCMinutes()).padStart(2, '0')
  return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일(${DOW[d.getUTCDay()]}) ${hh}:${mm}`
}

// 헤더 상태 칸 문구
export function statusLabel({ pass, active, quota }) {
  if (active) {
    if (pass?.owner) return '운영자 · 저장 무제한'
    if (pass?.permanent) return '프리미엄 · 저장 무제한'
    if (pass?.patron) return '프리미엄 · Patreon 후원'
    return `프리미엄 · ${pass.endDate}까지`
  }
  const kind = quota?.guest ? '체험' : '무료'
  if (quota?.canSave === false && quota.nextAt) return `${kind} · 다음 저장 ${formatKst(quota.nextAt)}`
  const left = quota?.remaining ?? (quota?.guest ? GUEST_SAVE_LIMIT : MEMBER_SAVE_LIMIT)
  return `${kind} · 저장 ${left}회 남음`
}

// 저장 횟수 규칙 한 줄(체험·무료 계정용)
export const saveRuleText = (guest) =>
  guest
    ? `로그인 없이 체험할 땐 ${SAVE_WINDOW_DAYS}일에 ${GUEST_SAVE_LIMIT}번, 디스코드로 로그인하면 ${SAVE_WINDOW_DAYS}일에 ${MEMBER_SAVE_LIMIT}번 저장할 수 있어요.`
    : `무료 계정은 ${SAVE_WINDOW_DAYS}일 동안 ${MEMBER_SAVE_LIMIT}번 저장할 수 있어요.`

export function userNameOf(user) {
  return user?.global_name || user?.username || ''
}
