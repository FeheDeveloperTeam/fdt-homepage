// 방송 일정표 메이커 무료 저장 횟수. 메이커는 디스코드 로그인 후에만 쓸 수 있고, 꾸미기는 무제한이지만
// 이미지로 저장(PNG·2배·이미지 복사·편집기 저장)은 무료 계정이면 7일에 한 번이다. 이용권(일정표이용권)이 있으면 무제한.
//
//  「일정표저장」 탭: 디스코드ID | 디스코드 이름 | 마지막 저장 일시(KST, YYYY-MM-DD HH:mm:ss) | 저장 횟수
//      한 사람당 한 줄. 무료 저장을 쓰면 일시를 지금으로 바꾸고 횟수를 1 늘린다. 이용권으로 저장한 것은 적지 않는다.
// 봇은 이 탭을 읽지 않는다.
import { rangeOf, readTab, sheetsRequest } from './premiumSheets.js'
import { getSchedulePass } from './schedulePass.js'

export const SCHEDULE_SAVE_TAB = '일정표저장'
export const SCHEDULE_SAVE_HEADER = ['디스코드ID', '디스코드 이름', '마지막 저장 일시', '저장 횟수']
export const FREE_SAVE_DAYS = 7
const FREE_SAVE_MS = FREE_SAVE_DAYS * 86_400_000

const toKstText = (ms) => new Date(ms + 9 * 3600_000).toISOString().replace('T', ' ').slice(0, 19)

function parseKstText(value) {
  const m = String(value || '').match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})(?:\D+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/)
  if (!m) return null
  const [, y, mo, d, h = '0', mi = '0', s = '0'] = m
  return Date.UTC(+y, +mo - 1, +d, +h - 9, +mi, +s)
}

async function readSaveRow(userId) {
  const rows = await readTab(SCHEDULE_SAVE_TAB, SCHEDULE_SAVE_HEADER)
  const index = rows.findIndex((row) => String(row[0] || '').trim() === userId)
  if (index < 0) return null
  const row = rows[index]
  return { rowNumber: index + 2, lastAt: parseKstText(row[2]), count: Number(row[3]) || 0 }
}

function quotaOf(record, pass) {
  if (pass?.active) return { unlimited: true, canSave: true, lastAt: null, nextAt: null, days: FREE_SAVE_DAYS }
  const lastAt = record?.lastAt ?? null
  const nextAt = lastAt ? lastAt + FREE_SAVE_MS : null
  return {
    unlimited: false,
    canSave: !nextAt || Date.now() >= nextAt,
    lastAt: lastAt ? new Date(lastAt).toISOString() : null,
    nextAt: nextAt ? new Date(nextAt).toISOString() : null,
    days: FREE_SAVE_DAYS,
  }
}

export async function getScheduleQuota(userId, pass) {
  if (pass?.active) return quotaOf(null, pass)
  return quotaOf(await readSaveRow(userId), pass)
}

// 저장 한 번 쓰기. 이용권이 있으면 기록 없이 통과, 무료면 7일 안에 쓴 적이 있으면 거절한다.
export async function claimScheduleSave(user) {
  const pass = await getSchedulePass(user.id)
  if (pass.active) return { ok: true, pass, quota: quotaOf(null, pass) }
  const record = await readSaveRow(user.id)
  const before = quotaOf(record, pass)
  if (!before.canSave) return { ok: false, pass, quota: before }

  const now = Date.now()
  const values = [[user.id, user.global_name || user.username || '', toKstText(now), (record?.count || 0) + 1]]
  if (record) {
    await sheetsRequest(`/values/${rangeOf(SCHEDULE_SAVE_TAB, `A${record.rowNumber}:D${record.rowNumber}`)}?valueInputOption=RAW`, {
      method: 'PUT',
      body: JSON.stringify({ values }),
    })
  } else {
    await sheetsRequest(`/values/${rangeOf(SCHEDULE_SAVE_TAB, 'A1')}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`, {
      method: 'POST',
      body: JSON.stringify({ values }),
    })
  }
  return { ok: true, pass, quota: quotaOf({ lastAt: now }, pass) }
}
