// 방송 일정표 메이커 저장 횟수. 꾸미기는 누구나 무제한이고, 이미지로 저장(PNG·2배·이미지 복사)만 횟수를 센다.
//  - 로그인 안 함(체험): 최근 7일 안에 1번
//  - 디스코드 로그인(이용권 없음): 최근 7일 안에 5번
//  - 프리미엄 이용권(일정표이용권·Patreon 후원·운영자): 무제한, 기록하지 않음
// 「7일」은 달력 주가 아니라 각 저장 시각부터 7일이다(가장 오래된 저장이 7일을 넘기면 한 번이 다시 생긴다).
//
//  「일정표저장」 탭: 디스코드ID | 디스코드 이름 | 마지막 저장 일시 | 저장 횟수 | 최근 저장 일시
//      한 사람(또는 체험 브라우저)당 한 줄. 일시는 KST 「YYYY-MM-DD HH:mm:ss」 글자.
//      「최근 저장 일시」는 최근 7일 안의 저장 시각을 쉼표로 이은 것이고, 「저장 횟수」는 지금까지 쓴 무료 저장 수다.
//      체험(로그인 안 함)은 A열에 「guest:무작위ID」를 적는다. 무작위 ID는 브라우저 쿠키(ss_guest)에만 있고 IP는 적지 않는다.
//      새 체험 기록은 7일이 지난 체험 줄을 덮어써서 탭이 끝없이 길어지지 않게 한다.
// 봇은 이 탭을 읽지 않는다.
import { randomBytes } from 'node:crypto'
import { parse, serialize } from 'cookie'
import { rangeOf, readTab, sheetsRequest } from './premiumSheets.js'
import { getSchedulePass } from './schedulePass.js'

export const SCHEDULE_SAVE_TAB = '일정표저장'
export const SCHEDULE_SAVE_HEADER = ['디스코드ID', '디스코드 이름', '마지막 저장 일시', '저장 횟수', '최근 저장 일시']
export const SAVE_WINDOW_DAYS = 7
export const GUEST_SAVE_LIMIT = 1
export const MEMBER_SAVE_LIMIT = 5
const WINDOW_MS = SAVE_WINDOW_DAYS * 86_400_000
const GUEST_PREFIX = 'guest:'
const GUEST_NAME = '(로그인 안 한 체험)'

export const GUEST_COOKIE = 'ss_guest'
const GUEST_MAX_AGE = 400 * 86_400 // 쿠키 최대 수명(초)

const toKstText = (ms) => new Date(ms + 9 * 3600_000).toISOString().replace('T', ' ').slice(0, 19)

function parseKstText(value) {
  const m = String(value || '').match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})(?:\D+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/)
  if (!m) return null
  const [, y, mo, d, h = '0', mi = '0', s = '0'] = m
  return Date.UTC(+y, +mo - 1, +d, +h - 9, +mi, +s)
}

// 체험 브라우저 ID: 쿠키에 있으면 그대로, 없으면 새로 만든다(만든 경우 cookie에 Set-Cookie 값을 준다).
export function guestIdOf(req, { create = false } = {}) {
  const value = parse(req.headers.cookie || '')[GUEST_COOKIE]
  if (value && /^[A-Za-z0-9_-]{16,64}$/.test(value)) return { id: value, cookie: null }
  if (!create) return { id: null, cookie: null }
  const id = randomBytes(16).toString('base64url')
  const cookie = serialize(GUEST_COOKIE, id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: GUEST_MAX_AGE,
  })
  return { id, cookie }
}

// 머리글 E열(최근 저장 일시)은 예전 탭에 없을 수 있어 함수 인스턴스마다 한 번 확인해 채운다.
let headerChecked = false
async function readRows() {
  const rows = await readTab(SCHEDULE_SAVE_TAB, SCHEDULE_SAVE_HEADER)
  if (!headerChecked) {
    const first = await sheetsRequest(`/values/${rangeOf(SCHEDULE_SAVE_TAB, 'A1:E1')}`)
    if (!first.values?.[0]?.[4]) {
      await sheetsRequest(`/values/${rangeOf(SCHEDULE_SAVE_TAB, 'A1:E1')}?valueInputOption=RAW`, {
        method: 'PUT',
        body: JSON.stringify({ values: [SCHEDULE_SAVE_HEADER] }),
      })
    }
    headerChecked = true
  }
  return rows
}

// 줄 하나에서 최근 7일 안의 저장 시각들. E열이 없는 예전 줄은 「마지막 저장 일시」 하나만 본다.
function recentTimesOf(row, now) {
  const listed = String(row?.[4] || '')
    .split(',')
    .map((t) => parseKstText(t))
    .filter(Boolean)
  const times = listed.length ? listed : [parseKstText(row?.[2])].filter(Boolean)
  return times.filter((t) => now - t < WINDOW_MS).sort((a, b) => a - b)
}

function findRecord(rows, key, now) {
  const index = rows.findIndex((row) => String(row[0] || '').trim() === key)
  if (index < 0) return null
  const row = rows[index]
  return { rowNumber: index + 2, count: Number(row[3]) || 0, times: recentTimesOf(row, now) }
}

function quotaOf(times, { guest, pass, now = Date.now() }) {
  const base = { guest, days: SAVE_WINDOW_DAYS, guestLimit: GUEST_SAVE_LIMIT, memberLimit: MEMBER_SAVE_LIMIT }
  if (pass?.active) return { ...base, unlimited: true, canSave: true, limit: null, used: 0, remaining: null, nextAt: null }
  const limit = guest ? GUEST_SAVE_LIMIT : MEMBER_SAVE_LIMIT
  const used = Math.min(times.length, limit)
  const remaining = Math.max(0, limit - times.length)
  // 다 썼으면 가장 오래된 저장이 7일을 넘기는 때에 한 번이 다시 생긴다.
  const freeAt = times.length >= limit ? times[times.length - limit] + WINDOW_MS : null
  return {
    ...base,
    unlimited: false,
    canSave: remaining > 0,
    limit,
    used,
    remaining,
    lastAt: times.length ? new Date(times[times.length - 1]).toISOString() : null,
    nextAt: freeAt && freeAt > now ? new Date(freeAt).toISOString() : null,
  }
}

// 로그인한 사용자
export async function getScheduleQuota(userId, pass) {
  if (pass?.active) return quotaOf([], { guest: false, pass })
  const now = Date.now()
  const record = findRecord(await readRows(), userId, now)
  return quotaOf(record?.times || [], { guest: false, pass, now })
}

// 체험(로그인 안 함). 쿠키가 없으면 아직 저장한 적이 없는 것이라 시트를 읽지 않는다.
export async function getGuestQuota(guestId) {
  if (!guestId) return quotaOf([], { guest: true })
  const now = Date.now()
  const record = findRecord(await readRows(), GUEST_PREFIX + guestId, now)
  return quotaOf(record?.times || [], { guest: true, now })
}

async function writeRow(rowNumber, values) {
  if (rowNumber) {
    await sheetsRequest(`/values/${rangeOf(SCHEDULE_SAVE_TAB, `A${rowNumber}:E${rowNumber}`)}?valueInputOption=RAW`, {
      method: 'PUT',
      body: JSON.stringify({ values: [values] }),
    })
    return
  }
  await sheetsRequest(`/values/${rangeOf(SCHEDULE_SAVE_TAB, 'A1')}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`, {
    method: 'POST',
    body: JSON.stringify({ values: [values] }),
  })
}

// 7일 안에 저장한 적이 없는 체험 줄(덮어써도 되는 줄)
function staleGuestRow(rows, now) {
  const index = rows.findIndex((row) => String(row[0] || '').startsWith(GUEST_PREFIX) && recentTimesOf(row, now).length === 0)
  return index < 0 ? null : index + 2
}

// 저장 한 번 쓰기. user가 있으면 로그인 기준(이용권이면 기록 없이 통과), 없으면 guestId로 체험 기준.
export async function claimScheduleSave({ user = null, guestId = null }) {
  const guest = !user
  const pass = user ? await getSchedulePass(user.id) : null
  if (pass?.active) return { ok: true, pass, quota: quotaOf([], { guest, pass }) }
  if (guest && !guestId) throw new Error('guest id missing')

  const now = Date.now()
  const rows = await readRows()
  const key = guest ? GUEST_PREFIX + guestId : user.id
  const record = findRecord(rows, key, now)
  const times = record?.times || []
  const before = quotaOf(times, { guest, pass, now })
  if (!before.canSave) return { ok: false, pass, quota: before }

  const next = [...times, now]
  const name = guest ? GUEST_NAME : user.global_name || user.username || ''
  const values = [key, name, toKstText(now), (record?.count || 0) + 1, next.map(toKstText).join(', ')]
  await writeRow(record?.rowNumber || (guest ? staleGuestRow(rows, now) : null), values)
  return { ok: true, pass, quota: quotaOf(next, { guest, pass, now }) }
}
