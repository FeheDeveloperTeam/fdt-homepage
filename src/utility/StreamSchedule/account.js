import { createContext, useCallback, useContext, useEffect, useState } from 'react'

// 방송 일정표 메이커 계정 상태. 메이커는 디스코드로 로그인해야 쓸 수 있고(꾸미기는 무제한),
// 이미지 저장은 무료면 7일에 한 번, 프리미엄 이용권이 있으면 무제한이다. 프리미엄 편집기는 이용권이 있어야 열린다.
// 서버: GET /api/auth/me?include=schedule(이용권·무료 저장 상태), POST /api/auth/me?action=schedule-save(저장 한 번 쓰기).
export const SUPPORT_EMAIL = 'help@fehe.dev'
export const MAKER_PATH = '/utility/stream-schedule'
export const EDITOR_PATH = '/utility/stream-schedule/editor'
export const ADMIN_PATH = '/utility/stream-schedule/admin'
export const FREE_SAVE_DAYS = 7

// 개발 서버 전용: localStorage 'ss-dev-account'에 {"user":{...},"pass":{...}}를 넣으면 로그인 없이 화면을 확인할 수 있다.
// 배포 빌드에서는 import.meta.env.DEV가 false라 통째로 빠진다.
const DEV_KEY = 'ss-dev-account'
const DEV_SAVE_KEY = 'ss-dev-last-save'
function devAccount() {
  if (!import.meta.env.DEV) return null
  try {
    const raw = JSON.parse(localStorage.getItem(DEV_KEY) || 'null')
    if (!raw) return null
    const pass = raw.pass || { active: false }
    const lastAt = Number(localStorage.getItem(DEV_SAVE_KEY)) || null
    const nextAt = lastAt ? lastAt + FREE_SAVE_DAYS * 86_400_000 : null
    const quota = pass.active
      ? { unlimited: true, canSave: true }
      : { unlimited: false, canSave: !nextAt || Date.now() >= nextAt, lastAt: lastAt && new Date(lastAt).toISOString(), nextAt: nextAt && new Date(nextAt).toISOString() }
    return { user: raw.user || null, pass, quota }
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
      .then(({ user }) => setAccount({ loading: false, user: user || null, pass: user?.schedulePass || null, quota: user?.scheduleQuota || null }))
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
    localStorage.setItem(DEV_SAVE_KEY, String(Date.now()))
    return { ok: true, quota: devAccount().quota }
  }
  const res = await fetch('/api/auth/me?action=schedule-save', { method: 'POST', credentials: 'same-origin', cache: 'no-store' })
  const data = await res.json().catch(() => ({}))
  if (res.status === 401) throw new Error('로그인이 끝났어요. 다시 로그인해 주세요.')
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
  if (quota?.canSave === false && quota.nextAt) return `무료 · 다음 저장 ${formatKst(quota.nextAt)}`
  return '무료 · 저장 1회 남음'
}

export function userNameOf(user) {
  return user?.global_name || user?.username || ''
}
