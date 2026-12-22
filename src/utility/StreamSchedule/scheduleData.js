// 방송 일정표 메이커의 데이터 모양, 기본값, 날짜 계산, 브라우저 저장을 한곳에 둔다.
// 모든 계산은 브라우저 안에서만 하고 서버로 보내지 않는다.

export const STORAGE_KEY = 'stream-schedule:v1'
export const MAX_EVENTS = 3

// 글자 수 제한. 모든 템플릿·모든 크기에서 가장 넓은 한글로 꽉 채워도 칸이 넘치거나 겹치지 않는 길이로 맞췄다.
// 늘리려면 ?qa=sheet&data=max 점검 화면에서 모든 크기를 다시 확인한다.
export const LIMITS = {
  title: 16,
  name: 10,
  handle: 20,
  notice: 60,
  time: 6,
  eventTitle: 20,
  tagText: 4,
  offLabel: 4,
  offReason: 12,
  timezone: 5,
  platform: 20,
}

// 결과 이미지 크기. 가로 16:9는 열(column) 배치, 나머지는 줄(row) 배치가 기본이다.
export const SIZES = [
  { id: 'wide', label: '가로 16:9', w: 1920, h: 1080, hint: 'X(트위터)·유튜브 커뮤니티·디스코드 공지' },
  { id: 'square', label: '정사각 1:1', w: 1080, h: 1080, hint: '인스타그램·카페 게시글' },
  { id: 'portrait', label: '세로 4:5', w: 1080, h: 1350, hint: '인스타그램 피드' },
  { id: 'story', label: '세로 9:16', w: 1080, h: 1920, hint: '스토리·쇼츠·휴대폰 배경' },
]
export const sizeOf = (id) => SIZES.find((s) => s.id === id) || SIZES[0]

// 방송 분류. 템플릿마다 색을 다르게 입히고, 「없음」은 표시하지 않는다.
export const TAGS = [
  { id: 'game', label: '게임' },
  { id: 'rank', label: '랭크' },
  { id: 'scrim', label: '시참' },
  { id: 'tourney', label: '대회' },
  { id: 'newgame', label: '신작' },
  { id: 'collab', label: '합방' },
  { id: 'talk', label: '소통' },
  { id: 'music', label: '노래' },
  { id: 'content', label: '콘텐츠' },
  { id: 'special', label: '특집' },
  { id: 'art', label: '그림' },
  { id: 'watch', label: '같이 보기' },
  { id: 'custom', label: '직접 입력' },
  { id: 'none', label: '없음' },
]

export const PLATFORMS = [
  { id: 'chzzk', label: '치지직' },
  { id: 'soop', label: 'SOOP' },
  { id: 'youtube', label: 'YouTube' },
  { id: 'twitch', label: 'Twitch' },
  { id: 'kick', label: 'Kick' },
  { id: 'tiktok', label: 'TikTok' },
  { id: 'x', label: 'X' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'discord', label: 'Discord' },
  { id: 'cafe', label: '팬카페' },
]

const DOW_KO = ['일', '월', '화', '수', '목', '금', '토']
const DOW_EN = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT']
const DOW_HANJA = ['日', '月', '火', '水', '木', '金', '土']

const pad2 = (n) => String(n).padStart(2, '0')

// 날짜는 'YYYY-MM-DD' 문자열로 저장하고, 계산은 UTC 자정 기준으로 해서 기기 시간대·서머타임과 무관하게 한다.
export function parseYmd(ymd) {
  const [y, m, d] = String(ymd).split('-').map(Number)
  if (!y || !m || !d) return null
  return new Date(Date.UTC(y, m - 1, d))
}
export function toYmd(date) {
  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`
}
export function addDays(ymd, days) {
  const date = parseYmd(ymd)
  date.setUTCDate(date.getUTCDate() + days)
  return toYmd(date)
}

// 한국 시간 기준 오늘 날짜
export function todayKst() {
  const now = new Date(Date.now() + 9 * 3600 * 1000)
  return toYmd(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())))
}

// ymd가 속한 주의 시작일. weekStartsOn: 1 = 월요일, 0 = 일요일
export function weekStartOf(ymd, weekStartsOn = 1) {
  const date = parseYmd(ymd)
  const diff = (date.getUTCDay() - weekStartsOn + 7) % 7
  return addDays(ymd, -diff)
}

// ISO 주차(그 해의 몇 번째 주인지). 매거진 템플릿의 「VOL.」 번호에 쓴다.
export function isoWeek(ymd) {
  const date = parseYmd(ymd)
  const day = date.getUTCDay() || 7
  date.setUTCDate(date.getUTCDate() + 4 - day)
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1))
  return Math.ceil(((date - yearStart) / 86400000 + 1) / 7)
}

let idSeq = 0
export const newId = () => `e${Date.now().toString(36)}${(idSeq++).toString(36)}`

const ev = (time, title, tag = 'none', tagText = '', end = '') => ({ id: newId(), time, end, title, tag, tagText })

// 시간 칸에 「20:00 ~ 23:00」처럼 범위를 한 번에 붙여 넣으면 시작·끝으로 나눈다. 범위가 아니면 null.
export function splitTimeRange(text) {
  const m = /^\s*(.+?)\s*[~〜～–—]\s*(.+?)\s*$/.exec(String(text ?? '')) || /^\s*(\d{1,2}\s*[:：]\s*\d{2})\s*-\s*(\d{1,2}\s*[:：]\s*\d{2})\s*$/.exec(String(text ?? ''))
  return m ? [tidyTime(m[1]), tidyTime(m[2])] : null
}

// 「2000」「20 : 00」「9:5」 같은 숫자 시간을 「20:00」 모양으로 고른다. 숫자 시간이 아니면(「오후 9시」 등) 그대로 둔다.
export function tidyTime(text) {
  const s = String(text ?? '').trim()
  let m = /^(\d{1,2})\s*[:：.]\s*(\d{1,2})$/.exec(s)
  if (!m) m = /^(\d{1,2})(\d{2})$/.exec(s)
  if (m && Number(m[2]) < 60) return `${pad2(Number(m[1]))}:${pad2(Number(m[2]))}`.slice(0, LIMITS.time)
  return s.slice(0, LIMITS.time)
}

// 처음 열었을 때 보이는 예시. 모든 템플릿이 이 정도 분량에서 보기 좋게 맞춰져 있다.
export function sampleDays() {
  return [
    { off: false, events: [ev('20:00', '랭크 승급전 도전', 'rank')] },
    { off: false, events: [ev('21:00', '신작 공포게임 정주행', 'newgame')] },
    { off: true, offReason: '건강검진', events: [] },
    { off: false, events: [ev('20:00', '레트로 게임 1회차', 'game')] },
    { off: false, events: [ev('22:00', '시청자 참여 내전', 'scrim', '', '24:00'), ev('24:00', '심야 잡담', 'talk')] },
    { off: false, events: [ev('14:00', '스트리머 대회 본선', 'tourney'), ev('21:00', '친구들과 합방', 'collab')] },
    { off: false, events: [ev('19:00', '주간 하이라이트 보기', 'watch')] },
  ]
}

export function emptyDays() {
  return Array.from({ length: 7 }, () => ({ off: false, offReason: '', events: [ev('', '', 'none')] }))
}

export function createDefaultState() {
  return {
    v: 1,
    templateId: 'esports-champion',
    size: 'wide',
    accent: '',
    titleColor: '',
    textColor: '',
    title: '이번 주 방송 일정',
    name: '하늘이',
    handle: '@haneul_live',
    start: weekStartOf(todayKst(), 1),
    weekStartsOn: 1,
    showDates: true,
    offLabel: '휴방',
    timezone: 'KST',
    notice: '일정은 상황에 따라 바뀔 수 있어요. 바뀌면 커뮤니티에 먼저 알려 드릴게요!',
    bg: '',
    bgDim: 55,
    // 자캐(캐릭터 그림). 넣으면 화면을 나눠 한쪽엔 캐릭터, 다른 쪽엔 일정 칸이 온다(templates/ScheduleImage.jsx CHAR_FRAMES).
    charSlot: true, // false면 「자캐 없이」: 일정이 화면을 가득 채운다(넣어 둔 char는 그대로 둔다)
    char: '',
    charSide: 'left',
    charV: 2, // 2부터 캐릭터 기본 자리가 왼쪽. 예전(값 없음) 저장본은 한 번 왼쪽으로 옮긴다.
    charScale: 100,
    charX: 0,
    charY: 0,
    charFlip: false,
    charLayer: 'auto', // auto(크기마다 정해 둔 대로) | front(일정표 앞) | behind(일정표 뒤)
    charMark: true, // 캐릭터 머리 위에 이름을 크게 쓴다(템플릿 제목 글꼴)
    platforms: [
      { id: 'chzzk', on: true, text: '하늘이' },
      { id: 'youtube', on: true, text: '@haneul_live' },
      { id: 'x', on: false, text: '@haneul_live' },
    ],
    days: sampleDays(),
  }
}

function sanitizeEvent(raw) {
  const e = raw && typeof raw === 'object' ? raw : {}
  const tag = TAGS.some((t) => t.id === e.tag) ? e.tag : 'none'
  return {
    id: typeof e.id === 'string' ? e.id : newId(),
    time: String(e.time ?? '').slice(0, LIMITS.time),
    end: String(e.end ?? '').slice(0, LIMITS.time),
    title: String(e.title ?? '').slice(0, LIMITS.eventTitle),
    tag,
    tagText: String(e.tagText ?? '').slice(0, LIMITS.tagText),
  }
}

// 저장된 값이나 불러온 설정 파일을 지금 모양에 맞게 고친다. 모르는 값은 기본값으로 채운다.
export function normalizeState(raw) {
  const base = createDefaultState()
  if (!raw || typeof raw !== 'object') return base
  const text = (value, fallback, max) => (typeof value === 'string' ? value.slice(0, max) : fallback)
  const days = Array.isArray(raw.days)
    ? Array.from({ length: 7 }, (_, i) => {
        const day = raw.days[i] || {}
        const events = Array.isArray(day.events) ? day.events.slice(0, MAX_EVENTS).map(sanitizeEvent) : []
        return { off: Boolean(day.off), offReason: String(day.offReason ?? '').slice(0, LIMITS.offReason), events }
      })
    : base.days
  const platforms = Array.isArray(raw.platforms)
    ? raw.platforms
        .filter((p) => p && PLATFORMS.some((x) => x.id === p.id))
        .slice(0, PLATFORMS.length)
        .map((p) => ({ id: p.id, on: Boolean(p.on), text: String(p.text ?? '').slice(0, LIMITS.platform) }))
    : base.platforms
  const image = (value) => (typeof value === 'string' && value.startsWith('data:image/') ? value : '')
  const num = (value, min, max, fallback) => (Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : fallback)
  const hex = (value) => (/^#[0-9a-f]{6}$/i.test(value || '') ? value : '')
  return {
    v: 1,
    templateId: text(raw.templateId, base.templateId, 40),
    size: SIZES.some((s) => s.id === raw.size) ? raw.size : base.size,
    accent: hex(raw.accent),
    titleColor: hex(raw.titleColor),
    textColor: hex(raw.textColor),
    title: text(raw.title, base.title, LIMITS.title),
    name: text(raw.name, base.name, LIMITS.name),
    handle: text(raw.handle, base.handle, LIMITS.handle),
    start: parseYmd(raw.start) ? raw.start : base.start,
    weekStartsOn: raw.weekStartsOn === 0 ? 0 : 1,
    showDates: raw.showDates !== false,
    offLabel: text(raw.offLabel, base.offLabel, LIMITS.offLabel),
    timezone: text(raw.timezone, base.timezone, LIMITS.timezone),
    notice: text(raw.notice, base.notice, LIMITS.notice),
    bg: image(raw.bg),
    bgDim: Number.isFinite(raw.bgDim) ? Math.min(90, Math.max(0, raw.bgDim)) : base.bgDim,
    charSlot: raw.charSlot !== false,
    char: image(raw.char),
    charSide: raw.charV === 2 && raw.charSide === 'right' ? 'right' : 'left',
    charV: 2,
    charScale: num(raw.charScale, 50, 200, base.charScale),
    charX: num(raw.charX, -100, 100, 0),
    charY: num(raw.charY, -100, 100, 0),
    charFlip: raw.charFlip === true,
    charLayer: ['front', 'behind'].includes(raw.charLayer) ? raw.charLayer : 'auto',
    charMark: raw.charMark !== false,
    platforms,
    days,
  }
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? normalizeState(JSON.parse(raw)) : createDefaultState()
  } catch {
    return createDefaultState()
  }
}

// 사진까지 넣으면 브라우저 저장 공간(보통 5MB)을 넘을 수 있다. 그때는 사진을 빼고 저장하고 false를 돌려준다.
export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    return true
  } catch {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, bg: '', char: '' }))
    } catch {
      // 저장 공간이 아예 막혀 있으면(사생활 보호 모드 등) 조용히 넘어간다.
    }
    return false
  }
}

// 템플릿이 그리기 좋게 계산해 둔 값
export function buildView(state) {
  const days = state.days.map((day, i) => {
    const ymd = addDays(state.start, i)
    const date = parseYmd(ymd)
    const dow = date.getUTCDay()
    const m = date.getUTCMonth() + 1
    const d = date.getUTCDate()
    const events = day.off
      ? []
      : day.events
          .filter((e) => e.time.trim() || e.end?.trim() || e.title.trim())
          .map((e) => {
            const tag = TAGS.find((t) => t.id === e.tag)
            const label = e.tag === 'custom' ? e.tagText.trim() : e.tag === 'none' ? '' : tag?.label || ''
            // end: 끝 시간(있으면 템플릿이 「20:00 ~ 23:00」으로 쓴다, templates/parts.jsx Time)
            return { ...e, time: e.time.trim(), end: (e.end || '').trim(), title: e.title.trim(), tagLabel: label, tagKey: label ? e.tag : 'none' }
          })
    return {
      key: ymd,
      ymd,
      index: i,
      dow,
      dowKo: DOW_KO[dow],
      dowEn: DOW_EN[dow],
      dowHanja: DOW_HANJA[dow],
      m,
      d,
      dd: pad2(d),
      md: `${m}.${pad2(d)}`,
      isSat: dow === 6,
      isSun: dow === 0,
      off: day.off,
      // 휴방 사유(선택). 템플릿이 휴방 표시 아래에 작게 쓴다(templates/parts.jsx OffWhy).
      offReason: day.off ? (day.offReason || '').trim() : '',
      // 휴방이 아니지만 적힌 일정이 없는 날은 「미정」으로 보여 준다.
      empty: !day.off && events.length === 0,
      events,
    }
  })
  // 일정이 많은 주는 요일 칸 글자를 조금 줄여서 칸 밖으로 넘치지 않게 한다(0 보통, 1 조금, 2 많이).
  const counts = days.map((d) => d.events.length)
  const total = counts.reduce((a, b) => a + b, 0)
  const full = counts.filter((n) => n >= 3).length
  const dense = full >= 3 || total >= 15 ? 2 : full >= 1 || total >= 11 ? 1 : 0
  const first = days[0]
  const last = days[6]
  const startDate = parseYmd(state.start)
  return {
    days,
    dense,
    range: `${first.m}.${first.dd} — ${last.m}.${last.dd}`,
    rangeShort: `${first.md} - ${last.md}`,
    year: startDate.getUTCFullYear(),
    month: first.m,
    week: isoWeek(state.start),
    platforms: state.platforms
      .filter((p) => p.on && p.text.trim())
      .map((p) => ({ ...p, label: PLATFORMS.find((x) => x.id === p.id)?.label || p.id, text: p.text.trim() })),
  }
}

// 사진은 저장 공간과 내보내기 속도를 위해 줄여서 data URL로 갖고 있는다.
// trim: 투명한 가장자리를 잘라 낸다(자캐 PNG는 보통 여백이 커서, 자르지 않으면 자리에 비해 작게 보인다).
export function readImageFile(file, maxSide, quality = 0.86, { trim = false } = {}) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('이미지 파일만 넣을 수 있어요.'))
      return
    }
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const box = trim ? opaqueBox(img) : { x: 0, y: 0, w: img.naturalWidth, h: img.naturalHeight }
      const scale = Math.min(1, maxSide / Math.max(box.w, box.h))
      const w = Math.max(1, Math.round(box.w * scale))
      const h = Math.max(1, Math.round(box.h * scale))
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      canvas.getContext('2d').drawImage(img, box.x, box.y, box.w, box.h, 0, 0, w, h)
      URL.revokeObjectURL(url)
      // 투명 배경 PNG(로고 등)는 PNG로 두고, 나머지는 JPEG로 줄인다.
      const keepAlpha = ['image/png', 'image/webp', 'image/gif', 'image/svg+xml', 'image/avif'].includes(file.type)
      resolve(canvas.toDataURL(keepAlpha ? 'image/png' : 'image/jpeg', quality))
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('이미지를 읽지 못했어요. 다른 파일로 해 주세요.'))
    }
    img.src = url
  })
}

// 그림에서 투명하지 않은 부분을 감싸는 상자. 큰 그림은 줄여서 훑는다.
function opaqueBox(img) {
  const full = { x: 0, y: 0, w: img.naturalWidth, h: img.naturalHeight }
  const k = Math.min(1, 600 / Math.max(full.w, full.h))
  const cw = Math.max(1, Math.round(full.w * k))
  const ch = Math.max(1, Math.round(full.h * k))
  const canvas = document.createElement('canvas')
  canvas.width = cw
  canvas.height = ch
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(img, 0, 0, cw, ch)
  const { data } = ctx.getImageData(0, 0, cw, ch)
  let x0 = cw, y0 = ch, x1 = -1, y1 = -1
  for (let y = 0; y < ch; y += 1) {
    for (let x = 0; x < cw; x += 1) {
      if (data[(y * cw + x) * 4 + 3] > 12) {
        if (x < x0) x0 = x
        if (x > x1) x1 = x
        if (y < y0) y0 = y
        if (y > y1) y1 = y
      }
    }
  }
  if (x1 < 0) return full
  const pad = 1 / k
  const x = Math.max(0, Math.floor(x0 / k - pad))
  const y = Math.max(0, Math.floor(y0 / k - pad))
  return { x, y, w: Math.min(full.w, Math.ceil((x1 + 1) / k + pad)) - x, h: Math.min(full.h, Math.ceil((y1 + 1) / k + pad)) - y }
}
