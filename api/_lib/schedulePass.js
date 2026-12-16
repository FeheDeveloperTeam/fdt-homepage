// 방송 일정표 메이커 「프리미엄 편집기」 이용권. 서버 단위인 치유미 이용권(「유료이용권」 탭)과 달리 사람(디스코드 계정) 단위라
// 같은 구글 시트의 「일정표이용권」 탭에 따로 적는다. 결제는 문의(서포트 서버·help@fehe.dev)로 받고 관리자가 지급한다.
//
//  「일정표이용권」 탭: 디스코드ID | 디스코드 이름 | 시작일 | 만료일 | 메모
//      만료일 당일(KST)까지 쓸 수 있고, 만료일 칸에 「영구」라고 적으면 기간 없는 이용권이다.
//      같은 사람의 줄이 여러 개면 영구 > 가장 늦은 만료일 순으로 쓴다. 관리자 화면에서 주면 한 사람당 한 줄로 정리한다.
// 봇은 이 탭을 읽지 않는다.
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
import { fetchDiscordProfile } from './discordApi.js'
import { isDiscordId } from './validate.js'

export const SCHEDULE_PASS_TAB = '일정표이용권'
export const SCHEDULE_PASS_HEADER = ['디스코드ID', '디스코드 이름', '시작일', '만료일', '메모']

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
    const entry = byUser.get(userId) ?? { userId, name: '', memo: '', rowNumbers: [], best: null }
    entry.rowNumbers.push(i + 2)
    if (row[1]) entry.name = String(row[1])
    if (row[4]) entry.memo = String(row[4])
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
    return { ...pass, userId: entry.userId, name: entry.name, memo: entry.memo, rowNumbers: entry.rowNumbers }
  })
}

async function readPasses() {
  return summarize(await readTab(SCHEDULE_PASS_TAB, SCHEDULE_PASS_HEADER))
}

export async function getSchedulePass(userId) {
  if (SCHEDULE_PASS_OWNER_IDS.has(String(userId))) return OWNER_PASS
  const found = (await readPasses()).find((p) => p.userId === userId)
  if (!found) return NO_PASS
  const { active, permanent, startDate, endDate, daysLeft } = found
  return { active, permanent, startDate, endDate, daysLeft }
}

async function getTabSheetId() {
  const meta = await sheetsRequest('?fields=sheets.properties(title,sheetId)')
  return meta.sheets.find((s) => s.properties.title === SCHEDULE_PASS_TAB)?.properties.sheetId
}

async function writePass(userId, { name, startDate, endValue, memo }) {
  const current = (await readPasses()).find((p) => p.userId === userId)
  const values = [[userId, name || '', startDate || '', endValue, memo || '']]
  const rowNumbers = current?.rowNumbers ?? []
  if (rowNumbers.length > 0) {
    const [first, ...extra] = rowNumbers
    await sheetsRequest(`/values/${rangeOf(SCHEDULE_PASS_TAB, `A${first}:E${first}`)}?valueInputOption=RAW`, {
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

// ── 개발자 관리자 화면(/DiscordBot/Chiyumi/admin/premium/stream-schedule) ──
// api/admin/coins.js가 ?resource=schedule-pass일 때 관리자 확인 후 넘긴다(Vercel 함수 수 제한).

const YMD = /^\d{4}-\d{2}-\d{2}$/

function addMonths(ymd, months) {
  const [y, m, d] = ymd.split('-').map(Number)
  const lastDay = new Date(Date.UTC(y, m - 1 + months + 1, 0)).getUTCDate()
  return new Date(Date.UTC(y, m - 1 + months, Math.min(d, lastDay))).toISOString().slice(0, 10)
}

const yesterdayKst = () => new Date(Date.now() + 9 * 3600_000 - 86_400_000).toISOString().slice(0, 10)

function stamp(memo, text) {
  const line = `${text} (${todayKst()})`
  const joined = memo ? `${memo} / ${line}` : line
  return joined.length > 400 ? `…${joined.slice(-399)}` : joined
}

function sendJson(res, status, body) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(body))
}

async function buildState() {
  const passes = await readPasses()
  return {
    today: todayKst(),
    passes: passes
      .map(({ rowNumbers: _rowNumbers, ...pass }) => pass)
      .sort((a, b) => Number(b.active) - Number(a.active) || Number(b.permanent) - Number(a.permanent) || String(a.endDate).localeCompare(String(b.endDate))),
  }
}

async function grant(body, adminName) {
  const { userId, type, months, endDate, memo } = body
  if (!isDiscordId(userId)) return { status: 400, error: '디스코드 사용자 ID(숫자 17~20자리)를 적어 주세요.' }
  const current = (await readPasses()).find((p) => p.userId === userId)
  const profile = await fetchDiscordProfile(userId)
  const name = profile.username !== userId ? profile.username : current?.name || ''
  const today = todayKst()
  const note = memo != null && String(memo).trim() ? String(memo).trim().slice(0, 200) : current?.memo || ''
  const startDate = current?.active && current.startDate ? current.startDate : today

  if (type === 'permanent') {
    await writePass(userId, { name, startDate, endValue: PERMANENT_TEXT, memo: stamp(note, `영구 지급 · ${adminName}`) })
    return null
  }
  if (type !== 'period') return { status: 400, error: '이용권 종류는 영구 또는 기간제여야 해요.' }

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
    memo: stamp(note, `기간제 ${endDate ? `만료일 ${end}로 설정` : `${months}개월`} · ${adminName}`),
  })
  return null
}

async function revoke(body, adminName) {
  const current = (await readPasses()).find((p) => p.userId === body.userId)
  if (!current) return { status: 404, error: '이 사람의 일정표 이용권을 찾지 못했어요.' }
  await writePass(current.userId, {
    name: current.name,
    startDate: current.startDate,
    endValue: yesterdayKst(),
    memo: stamp(current.memo, `해지 · ${adminName}`),
  })
  return null
}

export async function handleAdminSchedulePass(req, res, admin) {
  try {
    if (req.method === 'GET') return sendJson(res, 200, await buildState())
    if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method Not Allowed' })
    const body = req.body || {}
    const adminName = admin?.global_name || admin?.username || '관리자'
    let failure
    if (body.action === 'grant') failure = await grant(body, adminName)
    else if (body.action === 'revoke') failure = await revoke(body, adminName)
    else failure = { status: 400, error: 'action은 grant 또는 revoke여야 해요.' }
    if (failure) return sendJson(res, failure.status, { error: failure.error })
    sendJson(res, 200, await buildState())
  } catch (err) {
    console.error('[admin schedule-pass]', err)
    sendJson(res, 500, { error: '일정표 이용권 처리에 실패했어요. 잠시 후 다시 시도해주세요.' })
  }
}
