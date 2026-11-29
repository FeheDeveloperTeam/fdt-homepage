import { sheetsRequest, rangeOf, readTab, getTabSheetId, nowKstText } from './premiumSheets.js'

// 마이마이 DX·츄니즘(인터내셔널) 기록 — Kamaitachi 없이 치유미가 직접 받는다.
// 유저가 maimai DX NET·CHUNITHM-NET에 로그인한 채 fehe.dev 북마클릿(public/DiscordBot/Chiyumi/rhythm-import.js)을
// 누르면 그 페이지에서 기록을 읽어 업로드 창(/DiscordBot/Chiyumi/rhythm/upload)으로 넘기고, 여기서 정리해 시트에 적는다.
// 치유미 봇(src/utils/rhythmRecords.js)이 같은 탭을 읽으므로 탭 이름·컬럼 순서를 바꿀 때는 두 저장소를 함께 고친다.
//
//  「리듬게임기록」 디스코드ID | 디스코드 이름 | 게임 | 플레이어 이름 | 레이팅 | 단 | 클래스 | 공개 | 기록한 보면 수 | 올린 일시 | 데이터(JSON)
//      한 사람·한 게임에 한 줄. 게임은 maimaidx 또는 chunithm. 공개는 「공개」·「비공개」(비공개면 본인만 /전적검색으로 봄).
//      데이터(JSON)는 봇 화면용 요약(레이팅 대상곡과 최근 기록)이라 셀 한도(5만 자) 안으로 줄여 적는다.
// 보면 상수는 arcade-songs(zetaraku, https://arcade-songs.zetaraku.dev) 공개 데이터의 인터내셔널판 값을 쓴다.

export const RHYTHM_TAB = '리듬게임기록'
export const RHYTHM_HEADER = ['디스코드ID', '디스코드 이름', '게임', '플레이어 이름', '레이팅', '단', '클래스', '공개', '기록한 보면 수', '올린 일시', '데이터(JSON)']
export const RHYTHM_GAMES = ['maimaidx', 'chunithm']

const SONG_DATA_URL = {
  maimaidx: 'https://dp4p6x0xfi5o9.cloudfront.net/maimai/data.json',
  chunithm: 'https://dp4p6x0xfi5o9.cloudfront.net/chunithm/data.json',
}
const SONG_DB_TTL_MS = 6 * 60 * 60 * 1000
const MAX_JSON_CHARS = 45_000

const MAIMAI_DIFFS = ['basic', 'advanced', 'expert', 'master', 'remaster']
const CHUNI_DIFFS = ['basic', 'advanced', 'expert', 'master', 'ultima']
const MAIMAI_LAMPS = ['FAILED', 'CLEAR', 'FULL COMBO', 'FULL COMBO+', 'ALL PERFECT', 'ALL PERFECT+']
const CHUNI_NOTE_LAMPS = ['NONE', 'FULL COMBO', 'ALL JUSTICE', 'ALL JUSTICE CRITICAL']
const CHUNI_CLEAR_LAMPS = ['FAILED', 'CLEAR', 'HARD', 'BRAVE', 'ABSOLUTE', 'CATASTROPHY']

// ---- 곡 데이터 (보면 상수) — 함수 인스턴스가 살아 있는 동안 캐시한다(파일 하나가 4~5MB).
const normTitle = (title) => String(title || '').normalize('NFKC').replace(/\s+/g, ' ').trim().toLowerCase()
const songDbCache = new Map()

async function loadSongDb(game) {
  const cached = songDbCache.get(game)
  if (cached && Date.now() - cached.at < SONG_DB_TTL_MS) return cached.db

  const res = await fetch(SONG_DATA_URL[game], { signal: AbortSignal.timeout(20_000) })
  if (!res.ok) throw new Error(`곡 데이터를 받지 못했어요 (${res.status})`)
  const data = await res.json()
  const versionOrder = new Map((data.versions || []).map((v, i) => [v.version, i]))

  const charts = new Map()
  let latestIndex = -1
  let latestVersion = null
  // 인터내셔널판에 있는 보면을 먼저 넣고, 빠진 것만 다른 지역 값으로 채운다.
  for (const intlPass of [true, false]) {
    for (const song of data.songs || []) {
      for (const sheet of song.sheets || []) {
        if (Boolean(sheet.regions?.intl) !== intlPass) continue
        if (sheet.type === 'utage' || sheet.type === 'we') continue
        const ov = sheet.regionOverrides?.intl || {}
        const version = ov.version ?? sheet.version ?? song.version ?? null
        const key = `${normTitle(song.title)}|${game === 'maimaidx' ? sheet.type : 'std'}|${sheet.difficulty}`
        if (charts.has(key)) continue
        const constant = ov.internalLevelValue ?? sheet.internalLevelValue ?? sheet.levelValue ?? null
        charts.set(key, {
          title: song.title,
          artist: song.artist || '',
          level: ov.level ?? sheet.level ?? '',
          constant: typeof constant === 'number' ? constant : null,
          estimated: (ov.internalLevel ?? sheet.internalLevel) == null,
          version,
        })
        if (intlPass && version && versionOrder.has(version) && versionOrder.get(version) > latestIndex) {
          latestIndex = versionOrder.get(version)
          latestVersion = version
        }
      }
    }
  }

  const db = { charts, latestVersion }
  songDbCache.set(game, { at: Date.now(), db })
  return db
}

// ---- 레이트 계산
const MAIMAI_FACTORS = [
  [100.5, 22.4], [100.4999, 22.2], [100, 21.6], [99.9999, 21.4], [99.5, 21.1], [99, 20.8], [98.9999, 20.6],
  [98, 20.3], [97, 20.0], [96.9999, 17.6], [94, 16.8], [90, 15.2], [80, 13.6], [79.9999, 12.8], [75, 12.0],
  [70, 11.2], [60, 9.6], [50, 8.0], [40, 6.4], [30, 4.8], [20, 3.2], [10, 1.6], [0, 0],
]

// 마이마이: 상수 × min(달성률, 100.5) × 랭크 계수 / 100 을 버림. AP·AP+는 +1 (Kamaitachi 값과 맞춰 확인함).
export function maimaiRating(constant, achievement, lamp) {
  if (constant == null) return null
  const factor = MAIMAI_FACTORS.find(([min]) => achievement >= min)?.[1] ?? 0
  const base = Math.floor((constant * Math.min(achievement, 100.5) * factor) / 100)
  return base + (lamp === 'ALL PERFECT' || lamp === 'ALL PERFECT+' ? 1 : 0)
}

// 츄니즘: 점수 구간별 보정치를 0.01 단위로 버림해서 더한다.
export function chuniRating(constant, score) {
  if (constant == null) return null
  const c = Math.round(constant * 100)
  let r
  if (score >= 1_009_000) r = c + 215
  else if (score >= 1_007_500) r = c + 200 + Math.floor((score - 1_007_500) / 100)
  else if (score >= 1_005_000) r = c + 150 + Math.floor((score - 1_005_000) / 50)
  else if (score >= 1_000_000) r = c + 100 + Math.floor((score - 1_000_000) / 100)
  else if (score >= 975_000) r = c + Math.floor((score - 975_000) / 250)
  else if (score >= 950_000) r = c - 150 + Math.floor(((score - 950_000) * 150) / 25_000)
  else if (score >= 925_000) r = c - 300 + Math.floor(((score - 925_000) * 150) / 25_000)
  else if (score >= 900_000) r = c - 500 + Math.floor(((score - 900_000) * 200) / 25_000)
  else if (score >= 800_000) r = Math.floor((c - 500) / 2 + ((score - 800_000) * ((c - 500) / 2)) / 100_000)
  else if (score >= 500_000) r = Math.floor((((c - 500) / 2) * (score - 500_000)) / 300_000)
  else r = 0
  return Math.max(0, r) / 100
}

const MAIMAI_GRADES = [[100.5, 'SSS+'], [100, 'SSS'], [99.5, 'SS+'], [99, 'SS'], [98, 'S+'], [97, 'S'], [94, 'AAA'], [90, 'AA'], [80, 'A'], [75, 'BBB'], [70, 'BB'], [60, 'B'], [50, 'C'], [0, 'D']]
const CHUNI_GRADES = [[1_009_000, 'SSS+'], [1_007_500, 'SSS'], [1_005_000, 'SS+'], [1_000_000, 'SS'], [990_000, 'S+'], [975_000, 'S'], [950_000, 'AAA'], [925_000, 'AA'], [900_000, 'A'], [800_000, 'BBB'], [700_000, 'BB'], [600_000, 'B'], [500_000, 'C'], [0, 'D']]
const gradeOf = (table, value) => table.find(([min]) => value >= min)?.[1] ?? 'D'

// ---- 업로드 값 검사 (브라우저에서 온 값이라 형식·범위를 다시 확인한다)
const str = (v, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
const num = (v, min, max) => (typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : null)
const pick = (v, list, fallback) => (list.includes(v) ? v : fallback)

function cleanScore(game, raw) {
  if (!raw || typeof raw !== 'object') return null
  const title = str(raw.title)
  if (!title) return null
  if (game === 'maimaidx') {
    const score = num(raw.score, 0, 101)
    const diff = pick(raw.diff, MAIMAI_DIFFS, null)
    if (score == null || !diff) return null
    return { title, type: raw.type === 'std' ? 'std' : 'dx', diff, score, lamp: pick(raw.lamp, MAIMAI_LAMPS, score >= 80 ? 'CLEAR' : 'FAILED'), at: num(raw.at, 1e12, 9e12) }
  }
  const score = num(raw.score, 0, 1_010_000)
  const diff = pick(raw.diff, CHUNI_DIFFS, null)
  if (score == null || !diff) return null
  return {
    title,
    type: 'std',
    diff,
    score: Math.round(score),
    lamp: pick(raw.lamp, CHUNI_NOTE_LAMPS, 'NONE'),
    // 레이팅 대상곡 페이지처럼 램프가 안 보이는 곳에서 온 값은 null(모름)로 둔다.
    clearLamp: pick(raw.clearLamp, CHUNI_CLEAR_LAMPS, null),
    at: num(raw.at, 1e12, 9e12),
  }
}

function cleanList(game, list, max) {
  return (Array.isArray(list) ? list.slice(0, max) : []).map((s) => cleanScore(game, s)).filter(Boolean)
}

// ---- 화면용 요약 만들기
function toEntry(game, db, s, extra = {}) {
  const chart = db.charts.get(`${normTitle(s.title)}|${s.type}|${s.diff}`)
  const constant = chart?.constant ?? null
  const rating = game === 'maimaidx' ? maimaiRating(constant, s.score, s.lamp) : chuniRating(constant, s.score)
  const entry = {
    t: chart?.title || s.title,
    ty: s.type,
    d: s.diff,
    lv: chart?.level || '',
    c: constant,
    s: s.score,
    g: gradeOf(game === 'maimaidx' ? MAIMAI_GRADES : CHUNI_GRADES, s.score),
    l: s.lamp,
    r: rating,
    ...extra,
  }
  if (chart?.estimated) entry.ce = 1
  if (game === 'chunithm') entry.cl = s.clearLamp
  if (s.at) entry.at = s.at
  if (chart?.artist) entry.a = chart.artist.slice(0, 60)
  if (chart?.version && chart.version === db.latestVersion) entry.n = 1
  return entry
}

const byRating = (a, b) => (b.r ?? -1) - (a.r ?? -1)

// 마이마이: 신곡(최신 버전) 15 + 구곡 35 합계. 츄니즘: 사이트가 보여 준 레이팅 대상곡(베스트 30·신곡 20)이 있으면 그걸,
// 없으면 같은 규칙으로 고른 50곡 평균. 어느 쪽이든 게임 안 레이팅(player.rating)이 있으면 화면은 그 값을 먼저 쓴다.
function buildFrames(game, db, entries, payload) {
  if (game === 'chunithm' && Array.isArray(payload.frames?.best) && payload.frames.best.length > 0) {
    // 대상곡 페이지에는 램프가 없어서, 전체 곡 목록에서 같은 곡·난이도를 찾아 램프를 가져온다.
    const full = new Map(entries.map((e) => [`${normTitle(e.t)}|${e.d}`, e]))
    const fromFrame = (s) => {
      const e = { ...(full.get(`${normTitle(s.title)}|${s.diff}`) ?? toEntry(game, db, s)) }
      delete e.n
      return e
    }
    const best = cleanList(game, payload.frames.best, 40).map(fromFrame)
    const fresh = cleanList(game, payload.frames.new, 30).map(fromFrame)
    return { old: best.sort(byRating), fresh: fresh.sort(byRating), official: true }
  }
  const [oldMax, newMax] = game === 'maimaidx' ? [35, 15] : [30, 20]
  const rated = entries.filter((e) => e.r != null).sort(byRating)
  return {
    old: rated.filter((e) => !e.n).slice(0, oldMax),
    fresh: rated.filter((e) => e.n).slice(0, newMax),
    official: false,
  }
}

function computedRating(game, frames) {
  const all = [...frames.old, ...frames.fresh]
  if (all.length === 0) return null
  const sum = all.reduce((acc, e) => acc + (e.r ?? 0), 0)
  return game === 'maimaidx' ? sum : Math.floor((sum / 50) * 100) / 100
}

export async function buildRecord(payload) {
  const game = pick(payload?.game, RHYTHM_GAMES, null)
  if (!game) throw Object.assign(new Error('지원하지 않는 게임이에요.'), { status: 400 })
  const scores = cleanList(game, payload.scores, 6000)
  const recent = cleanList(game, payload.recent, 60)
  if (scores.length === 0 && recent.length === 0) {
    throw Object.assign(new Error('받은 기록이 없어요. maimai DX NET·CHUNITHM-NET에 로그인한 화면에서 다시 눌러 주세요.'), { status: 400 })
  }

  const db = await loadSongDb(game)
  const entries = scores.map((s) => toEntry(game, db, s))
  const frames = buildFrames(game, db, entries, payload)
  const p = payload.player || {}
  const officialRating = game === 'maimaidx' ? num(p.rating, 0, 99_999) : num(p.rating, 0, 30)

  const record = {
    v: 1,
    game,
    player: {
      name: str(p.name, 40),
      rating: officialRating,
      computed: computedRating(game, frames),
      dan: str(p.dan, 20) || null,
      cls: str(p.cls, 20) || null,
      playCount: num(p.playCount, 0, 1e7),
    },
    latestVersion: db.latestVersion,
    framesOfficial: frames.official,
    chartCount: scores.length,
    best: [...frames.fresh.map((e) => ({ ...e, n: 1 })), ...frames.old.map(({ n: _n, ...e }) => e)],
    recent: recent.slice(0, 30).map((s) => {
      const e = toEntry(game, db, s)
      delete e.a
      return e
    }),
  }

  // 셀 한도를 넘지 않게 최근 기록 → 대상곡 순으로 줄인다.
  let json = JSON.stringify(record)
  while (json.length > MAX_JSON_CHARS && (record.recent.length > 0 || record.best.length > 0)) {
    if (record.recent.length > 0) record.recent.pop()
    else record.best.pop()
    json = JSON.stringify(record)
  }
  return { record, json }
}

// ---- 시트 읽기·쓰기
function rowToSummary(row) {
  let data = null
  try {
    data = row[10] ? JSON.parse(row[10]) : null
  } catch {}
  return {
    userId: String(row[0] || '').trim(),
    game: String(row[2] || '').trim(),
    playerName: row[3] || '',
    rating: row[4] || '',
    dan: row[5] || '',
    cls: row[6] || '',
    public: String(row[7] || '').trim() !== '비공개',
    chartCount: Number(row[8]) || 0,
    uploadedAt: row[9] || '',
    data,
  }
}

export async function listUserRecords(userId) {
  const rows = await readTab(RHYTHM_TAB, RHYTHM_HEADER)
  const out = {}
  rows.forEach((row) => {
    const s = rowToSummary(row)
    if (s.userId === userId && RHYTHM_GAMES.includes(s.game)) out[s.game] = s
  })
  return out
}

async function findRowNumber(userId, game) {
  const rows = await readTab(RHYTHM_TAB, RHYTHM_HEADER)
  const index = rows.findIndex((r) => String(r[0] || '').trim() === userId && String(r[2] || '').trim() === game)
  return { rows, rowNumber: index >= 0 ? index + 2 : null }
}

export async function saveRecord(user, { record, json }, isPublic) {
  const { rowNumber } = await findRowNumber(user.id, record.game)
  const ratingText = record.player.rating ?? record.player.computed ?? ''
  const values = [[
    user.id,
    user.username || '',
    record.game,
    record.player.name,
    ratingText === '' ? '' : String(ratingText),
    record.player.dan || '',
    record.player.cls || '',
    isPublic ? '공개' : '비공개',
    String(record.chartCount),
    nowKstText(),
    json,
  ]]
  if (rowNumber) {
    await sheetsRequest(`/values/${rangeOf(RHYTHM_TAB, `A${rowNumber}:K${rowNumber}`)}?valueInputOption=RAW`, {
      method: 'PUT',
      body: JSON.stringify({ values }),
    })
  } else {
    await sheetsRequest(`/values/${rangeOf(RHYTHM_TAB, 'A1')}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`, {
      method: 'POST',
      body: JSON.stringify({ values }),
    })
  }
}

export async function setRecordVisibility(userId, game, isPublic) {
  const { rowNumber } = await findRowNumber(userId, game)
  if (!rowNumber) return false
  await sheetsRequest(`/values/${rangeOf(RHYTHM_TAB, `H${rowNumber}`)}?valueInputOption=RAW`, {
    method: 'PUT',
    body: JSON.stringify({ values: [[isPublic ? '공개' : '비공개']] }),
  })
  return true
}

export async function deleteRecord(userId, game) {
  const { rowNumber } = await findRowNumber(userId, game)
  if (!rowNumber) return false
  const sheetId = await getTabSheetId(RHYTHM_TAB)
  await sheetsRequest(':batchUpdate', {
    method: 'POST',
    body: JSON.stringify({
      requests: [{ deleteDimension: { range: { sheetId, dimension: 'ROWS', startIndex: rowNumber - 1, endIndex: rowNumber } } }],
    }),
  })
  return true
}
