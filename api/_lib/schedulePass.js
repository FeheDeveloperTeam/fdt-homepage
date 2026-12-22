// 방송 일정표 메이커 「프리미엄 편집기」 이용권. 서버 단위인 치유미 이용권(「유료이용권」 탭)과 달리 사람(디스코드 계정) 단위라
// 같은 구글 시트의 「일정표이용권」 탭에 따로 적는다. 결제는 문의(서포트 서버·help@fehe.dev)로 받고 관리자가 지급한다.
//
//  「일정표이용권」 탭: 디스코드ID | 디스코드 이름 | 시작일 | 만료일 | 메모 | 선물 메시지 | 선물 확인
//      만료일 당일(KST)까지 쓸 수 있고, 만료일 칸에 「영구」라고 적으면 기간 없는 이용권이다.
//      같은 사람의 줄이 여러 개면 영구 > 가장 늦은 만료일 순으로 쓴다. 관리자 화면에서 주면 한 사람당 한 줄로 정리한다.
//      선물로 주면 「선물 메시지」에 받는 사람에게 보여 줄 말을 적고, 받은 사람이 메이커에서 선물 알림을 닫으면 「선물 확인」에 시각을 적는다.
//  「일정표선물코드」 탭: 코드 | 기간 | 남은 횟수 | 코드 만료일 | 만든 날 | 만든 사람 | 사용한 사람 | 메모
//      기간은 개월 수(1~36) 또는 「영구」. 사용자가 이용권 창에서 코드를 넣으면 그 기간만큼 이용권을 받고 남은 횟수가 1 줄어든다.
//      한 사람은 같은 코드를 한 번만 쓸 수 있다(사용한 사람 칸에 디스코드 ID를 쉼표로 적는다).
// 봇은 두 탭을 읽지 않는다.
import {
  PERMANENT_TEXT,
  daysBetween,
  isPermanentText,
  parseSheetDate,
  rangeOf,
  readTab,
  sheetsRequest,
  todayKst,
} from './premiumSheets.js'
import { randomInt } from 'node:crypto'
import { fetchDiscordProfile } from './discordApi.js'
import { isSchedulePatron } from './schedulePatron.js'
import { isDiscordId } from './validate.js'

export const SCHEDULE_PASS_TAB = '일정표이용권'
export const SCHEDULE_PASS_HEADER = ['디스코드ID', '디스코드 이름', '시작일', '만료일', '메모', '선물 메시지', '선물 확인']
export const SCHEDULE_CODE_TAB = '일정표선물코드'
export const SCHEDULE_CODE_HEADER = ['코드', '기간', '남은 횟수', '코드 만료일', '만든 날', '만든 사람', '사용한 사람', '메모']

const NO_PASS = { active: false, permanent: false, startDate: null, endDate: null, daysLeft: null }

// 운영자(페헤) 계정은 시트와 상관없이 늘 쓸 수 있다. 디스코드 사용자 ID는 공개 값이라 코드에 둔다.
export const SCHEDULE_PASS_OWNER_IDS = new Set(['826036359499481109'])
const OWNER_PASS = { active: true, permanent: true, startDate: null, endDate: null, daysLeft: null, owner: true }

function summarize(rows) {
  const today = todayKst()
  const byUser = new Map()
  rows.forEach((row, i) => {
    const userId = String(row[0] || '').trim()
    if (!isDiscordId(userId)) return
    const entry = byUser.get(userId) ?? { userId, name: '', memo: '', giftMessage: '', giftSeen: '', rowNumbers: [], best: null }
    entry.rowNumbers.push(i + 2)
    if (row[1]) entry.name = String(row[1])
    if (row[4]) entry.memo = String(row[4])
    if (row[5]) {
      entry.giftMessage = String(row[5])
      entry.giftSeen = String(row[6] || '')
    }
    byUser.set(userId, entry)

    const startDate = parseSheetDate(row[2])
    if (startDate && startDate > today) return
    const permanent = isPermanentText(row[3])
    const endDate = permanent ? null : parseSheetDate(row[3])
    if (!permanent && !endDate) return
    const best = entry.best
    if (!best || permanent || (!best.permanent && endDate > best.endDate)) {
      if (!best?.permanent) entry.best = { permanent, startDate, endDate }
    }
  })

  return [...byUser.values()].map((entry) => {
    const best = entry.best
    let pass = NO_PASS
    if (best?.permanent) pass = { active: true, permanent: true, startDate: best.startDate, endDate: null, daysLeft: null }
    else if (best) {
      const daysLeft = daysBetween(today, best.endDate)
      pass = { active: daysLeft >= 0, permanent: false, startDate: best.startDate, endDate: best.endDate, daysLeft }
    }
    // 아직 확인하지 않은 선물(이용권이 살아 있을 때만 알린다)
    const gift = entry.giftMessage && !entry.giftSeen && pass.active ? { message: entry.giftMessage } : null
    return { ...pass, userId: entry.userId, name: entry.name, memo: entry.memo, giftMessage: entry.giftMessage, giftSeen: entry.giftSeen, gift, rowNumbers: entry.rowNumbers }
  })
}

// 예전 탭(5칸 머리글)에 선물 칸 머리글을 한 번 붙인다
let headerChecked = false
async function ensurePassHeader() {
  if (headerChecked) return
  const first = await sheetsRequest(`/values/${rangeOf(SCHEDULE_PASS_TAB, 'A1:G1')}`)
  if ((first.values?.[0]?.length || 0) < SCHEDULE_PASS_HEADER.length) {
    await sheetsRequest(`/values/${rangeOf(SCHEDULE_PASS_TAB, 'A1:G1')}?valueInputOption=RAW`, {
      method: 'PUT',
      body: JSON.stringify({ values: [SCHEDULE_PASS_HEADER] }),
    })
  }
  headerChecked = true
}

async function readPasses() {
  return summarize(await readTab(SCHEDULE_PASS_TAB, SCHEDULE_PASS_HEADER))
}

// 이용권 확인 순서: 운영자 → 시트(선물·운영자가 준 이용권) → Patreon 후원자 역할(schedulePatron.js).
// 시트 이용권이 살아 있으면 그것을 보여 주고(만료일이 보이게), 없을 때만 후원자 역할을 본다.
// 시트를 못 읽어도 후원자는 쓸 수 있게 하고, 후원자도 아니면 시트 오류를 그대로 올린다.
export async function getSchedulePass(userId) {
  if (SCHEDULE_PASS_OWNER_IDS.has(String(userId))) return OWNER_PASS
  let sheetPass = NO_PASS
  let sheetError = null
  try {
    const found = (await readPasses()).find((p) => p.userId === userId)
    if (found) {
      const { active, permanent, startDate, endDate, daysLeft, gift } = found
      sheetPass = { active, permanent, startDate, endDate, daysLeft, gift }
    }
  } catch (err) {
    sheetError = err
  }
  if (sheetPass.active) return sheetPass
  if (await isSchedulePatron(userId)) return { ...NO_PASS, active: true, patron: true, gift: sheetPass.gift ?? null }
  if (sheetError) throw sheetError
  return sheetPass
}

async function getTabSheetId() {
  const meta = await sheetsRequest('?fields=sheets.properties(title,sheetId)')
  return meta.sheets.find((s) => s.properties.title === SCHEDULE_PASS_TAB)?.properties.sheetId
}

// giftMessage·giftSeen을 주지 않으면 지금 값을 그대로 둔다.
async function writePass(userId, { name, startDate, endValue, memo, giftMessage, giftSeen }) {
  await ensurePassHeader()
  const current = (await readPasses()).find((p) => p.userId === userId)
  const message = giftMessage !== undefined ? giftMessage : current?.giftMessage || ''
  const seen = giftSeen !== undefined ? giftSeen : current?.giftSeen || ''
  const values = [[userId, name || '', startDate || '', endValue, memo || '', message, seen]]
  const rowNumbers = current?.rowNumbers ?? []
  if (rowNumbers.length > 0) {
    const [first, ...extra] = rowNumbers
    await sheetsRequest(`/values/${rangeOf(SCHEDULE_PASS_TAB, `A${first}:G${first}`)}?valueInputOption=RAW`, {
      method: 'PUT',
      body: JSON.stringify({ values }),
    })
    if (extra.length > 0) {
      const sheetId = await getTabSheetId()
      const requests = [...extra].sort((a, b) => b - a).map((n) => ({
        deleteDimension: { range: { sheetId, dimension: 'ROWS', startIndex: n - 1, endIndex: n } },
      }))
      await sheetsRequest(':batchUpdate', { method: 'POST', body: JSON.stringify({ requests }) })
    }
  } else {
    await sheetsRequest(`/values/${rangeOf(SCHEDULE_PASS_TAB, 'A1')}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`, {
      method: 'POST',
      body: JSON.stringify({ values }),
    })
  }
}

// ── 관리자 화면(/DiscordBot/Chiyumi/admin/premium/stream-schedule, /utility/stream-schedule/admin) ──
// api/admin/coins.js가 ?resource=schedule-pass일 때 관리자 확인 후 넘긴다(Vercel 함수 수 제한).

const YMD = /^\d{4}-\d{2}-\d{2}$/

function addMonths(ymd, months) {
  const [y, m, d] = ymd.split('-').map(Number)
  const lastDay = new Date(Date.UTC(y, m - 1 + months + 1, 0)).getUTCDate()
  return new Date(Date.UTC(y, m - 1 + months, Math.min(d, lastDay))).toISOString().slice(0, 10)
}

const yesterdayKst = () => new Date(Date.now() + 9 * 3600_000 - 86_400_000).toISOString().slice(0, 10)
const nowKstText = () => new Date(Date.now() + 9 * 3600_000).toISOString().replace('T', ' ').slice(0, 16)

function stamp(memo, text) {
  const line = `${text} (${todayKst()})`
  const joined = memo ? `${memo} / ${line}` : line
  return joined.length > 400 ? `…${joined.slice(-399)}` : joined
}

function sendJson(res, status, body) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(body))
}

const cleanText = (value, max) => (value == null ? '' : String(value).replace(/\s+/g, ' ').trim().slice(0, max))

// 이용권 주기(관리자 지급·선물·선물 코드가 같이 쓴다).
//  type: 'permanent' | 'period'(months 또는 endDate) · label: 메모에 남길 말 · giftMessage: 있으면 받는 사람에게 선물 알림
//  keepPermanent: 이미 영구인 사람에게 기간제를 주려 하면 막는다(선물·선물 코드). 관리자 지급은 예전처럼 기간제로 바꾼다.
async function applyGrant(userId, { type, months, endDate, memo, label, giftMessage, knownName, keepPermanent = true }) {
  const current = (await readPasses()).find((p) => p.userId === userId)
  const profile = knownName ? { username: knownName } : await fetchDiscordProfile(userId)
  const name = profile.username !== userId ? profile.username : current?.name || ''
  const today = todayKst()
  const note = memo != null && String(memo).trim() ? String(memo).trim().slice(0, 200) : current?.memo || ''
  const startDate = current?.active && current.startDate ? current.startDate : today
  const gift = giftMessage ? { giftMessage, giftSeen: '' } : {}

  if (type === 'permanent') {
    await writePass(userId, { name, startDate, endValue: PERMANENT_TEXT, memo: stamp(note, `영구 ${label}`), ...gift })
    return null
  }
  if (type !== 'period') return { status: 400, error: '이용권 종류는 영구 또는 기간제여야 해요.' }
  if (keepPermanent && current?.active && current.permanent) return { status: 409, error: '이미 영구 이용권이 있어요.' }

  let end
  if (endDate) {
    if (!YMD.test(endDate) || endDate < today) return { status: 400, error: '만료일은 오늘 이후 날짜여야 해요.' }
    end = endDate
  } else {
    const n = Number(months)
    if (!Number.isInteger(n) || n < 1 || n > 36) return { status: 400, error: '기간은 1~36개월로 골라주세요.' }
    const base = current?.active && !current.permanent && current.endDate >= today ? current.endDate : today
    end = addMonths(base, n)
  }
  await writePass(userId, {
    name,
    startDate,
    endValue: end,
    memo: stamp(note, `기간제 ${endDate ? `만료일 ${end}로 설정` : `${months}개월`} ${label}`),
    ...gift,
  })
  return null
}

async function grant(body, adminName) {
  const { userId, type, months, endDate, memo } = body
  if (!isDiscordId(userId)) return { status: 400, error: '디스코드 사용자 ID(숫자 17~20자리)를 적어 주세요.' }
  const giftMessage = body.gift ? cleanText(body.giftMessage, 120) || '운영자가 이용권을 선물했어요.' : ''
  // 관리자 지급은 영구인 사람에게 기간제를 줘도 그대로 바꾼다(예전 동작). 선물만 영구를 지킨다.
  return applyGrant(userId, { type, months, endDate, memo, label: `${body.gift ? '선물' : '지급'} · ${adminName}`, giftMessage, keepPermanent: Boolean(body.gift) })
}

async function revoke(body, adminName) {
  const current = (await readPasses()).find((p) => p.userId === body.userId)
  if (!current) return { status: 404, error: '이 사람의 일정표 이용권을 찾지 못했어요.' }
  await writePass(current.userId, {
    name: current.name,
    startDate: current.startDate,
    endValue: yesterdayKst(),
    memo: stamp(current.memo, `해지 · ${adminName}`),
    giftSeen: current.giftMessage && !current.giftSeen ? `해지 ${nowKstText()}` : undefined,
  })
  return null
}

// ── 선물 코드 ──
// 헷갈리는 글자(0·O·1·I·L)를 뺀 32자로 4-4-4 = 60비트. 하나씩 맞혀 보는 방법으로는 찾을 수 없다.
const CODE_CHARS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'
const normalizeCode = (value) => String(value || '').toUpperCase().replace(/[^0-9A-Z]/g, '')
const formatCode = (raw) => raw.match(/.{1,4}/g).join('-')
function newCode() {
  let raw = ''
  for (let i = 0; i < 12; i += 1) raw += CODE_CHARS[randomInt(CODE_CHARS.length)]
  return formatCode(raw)
}

async function readCodes() {
  const rows = await readTab(SCHEDULE_CODE_TAB, SCHEDULE_CODE_HEADER)
  const today = todayKst()
  return rows
    .map((row, i) => {
      const code = String(row[0] || '').trim()
      if (!code) return null
      const permanent = isPermanentText(row[1])
      const months = permanent ? null : Number(row[1]) || null
      const left = Math.max(0, Number(row[2]) || 0)
      const expires = parseSheetDate(row[3])
      const usedBy = String(row[6] || '').split(',').map((v) => v.trim()).filter(Boolean)
      const expired = Boolean(expires && expires < today)
      return {
        rowNumber: i + 2,
        code,
        key: normalizeCode(code),
        permanent,
        months,
        left,
        expires,
        createdAt: String(row[4] || ''),
        createdBy: String(row[5] || ''),
        usedBy,
        memo: String(row[7] || ''),
        usable: left > 0 && !expired && (permanent || Boolean(months)),
        expired,
      }
    })
    .filter(Boolean)
}

async function writeCodeRow(rowNumber, c) {
  const values = [[c.code, c.permanent ? PERMANENT_TEXT : String(c.months), c.left, c.expires || '', c.createdAt, c.createdBy, c.usedBy.join(','), c.memo]]
  if (rowNumber) {
    await sheetsRequest(`/values/${rangeOf(SCHEDULE_CODE_TAB, `A${rowNumber}:H${rowNumber}`)}?valueInputOption=RAW`, { method: 'PUT', body: JSON.stringify({ values }) })
  } else {
    await sheetsRequest(`/values/${rangeOf(SCHEDULE_CODE_TAB, 'A1')}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`, { method: 'POST', body: JSON.stringify({ values }) })
  }
}

async function createCode(body, adminName) {
  const permanent = body.type === 'permanent'
  const months = Number(body.months)
  if (!permanent && (!Number.isInteger(months) || months < 1 || months > 36)) return { status: 400, error: '기간은 1~36개월로 골라주세요.' }
  const uses = Number(body.uses)
  if (!Number.isInteger(uses) || uses < 1 || uses > 500) return { status: 400, error: '쓸 수 있는 횟수는 1~500번이에요.' }
  const expires = body.expires ? String(body.expires) : ''
  if (expires && (!YMD.test(expires) || expires < todayKst())) return { status: 400, error: '코드 만료일은 오늘 이후 날짜여야 해요.' }
  const code = newCode()
  await writeCodeRow(null, {
    code,
    permanent,
    months: permanent ? null : months,
    left: uses,
    expires,
    createdAt: nowKstText(),
    createdBy: adminName,
    usedBy: [],
    memo: cleanText(body.memo, 200),
  })
  return { code }
}

async function disableCode(body) {
  const key = normalizeCode(body.code)
  const found = (await readCodes()).find((c) => c.key === key)
  if (!found) return { status: 404, error: '코드를 찾지 못했어요.' }
  await writeCodeRow(found.rowNumber, { ...found, left: 0, memo: stamp(found.memo, '사용 중지') })
  return null
}

// 사용자가 이용권 창에서 선물 코드를 넣을 때(/api/auth/me?action=schedule-redeem)
export async function redeemScheduleCode(user, rawCode) {
  const key = normalizeCode(rawCode)
  if (key.length !== 12) return { status: 400, error: '선물 코드는 12자리예요(예: ABCD-EFGH-JKMN).' }
  if (SCHEDULE_PASS_OWNER_IDS.has(String(user.id))) return { status: 409, error: '운영자 계정은 이미 무제한이에요.' }
  const found = (await readCodes()).find((c) => c.key === key)
  if (!found) return { status: 404, error: '없는 코드예요. 글자를 다시 확인해 주세요.' }
  if (found.usedBy.includes(String(user.id))) return { status: 409, error: '이미 이 코드를 쓴 계정이에요.' }
  if (found.expired) return { status: 410, error: '기간이 지난 코드예요.' }
  if (!found.usable) return { status: 410, error: '다 쓴 코드예요.' }
  const failure = await applyGrant(String(user.id), {
    type: found.permanent ? 'permanent' : 'period',
    months: found.months,
    label: `선물 코드 ${found.code}`,
    knownName: user.global_name || user.username,
  })
  if (failure) return failure
  await writeCodeRow(found.rowNumber, { ...found, left: found.left - 1, usedBy: [...found.usedBy, String(user.id)] })
  return { pass: await getSchedulePass(user.id), months: found.months, permanent: found.permanent }
}

// 받은 사람이 선물 알림을 닫으면(/api/auth/me?action=schedule-gift-seen)
export async function markScheduleGiftSeen(userId) {
  const current = (await readPasses()).find((p) => p.userId === String(userId))
  if (!current?.giftMessage || current.giftSeen) return
  await writePass(current.userId, {
    name: current.name,
    startDate: current.startDate,
    endValue: current.permanent ? PERMANENT_TEXT : current.endDate,
    memo: current.memo,
    giftSeen: nowKstText(),
  })
}

async function buildState() {
  const [passes, codes] = await Promise.all([readPasses(), readCodes()])
  return {
    today: todayKst(),
    passes: passes
      .map(({ rowNumbers: _rowNumbers, gift: _gift, ...pass }) => pass)
      .sort((a, b) => Number(b.active) - Number(a.active) || Number(b.permanent) - Number(a.permanent) || String(a.endDate).localeCompare(String(b.endDate))),
    codes: codes
      .map(({ rowNumber: _rowNumber, key: _key, ...c }) => ({ ...c, usedCount: c.usedBy.length }))
      .reverse(),
  }
}

export async function handleAdminSchedulePass(req, res, admin) {
  try {
    if (req.method === 'GET') return sendJson(res, 200, await buildState())
    if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method Not Allowed' })
    const body = req.body || {}
    const adminName = admin?.global_name || admin?.username || '관리자'
    let failure
    let extra = null
    if (body.action === 'grant') failure = await grant(body, adminName)
    else if (body.action === 'revoke') failure = await revoke(body, adminName)
    else if (body.action === 'code-create') {
      const made = await createCode(body, adminName)
      if (made.error) failure = made
      else extra = { created: made.code }
    } else if (body.action === 'code-disable') failure = await disableCode(body)
    else failure = { status: 400, error: 'action은 grant·revoke·code-create·code-disable 중 하나여야 해요.' }
    if (failure) return sendJson(res, failure.status, { error: failure.error })
    sendJson(res, 200, { ...(await buildState()), ...extra })
  } catch (err) {
    console.error('[admin schedule-pass]', err)
    sendJson(res, 500, { error: '일정표 이용권 처리에 실패했어요. 잠시 후 다시 시도해주세요.' })
  }
}
