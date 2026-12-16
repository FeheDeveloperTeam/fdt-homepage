// 프리미엄 편집기(자유 편집 캔버스)의 문서 모양, 요소 만들기, 시작 구성, 저장.
// 문서는 실제 출력 크기(px) 좌표로 요소를 적고, 화면에서는 캔버스를 통째로 줄여 보여 준다.
import { sizeOf, newId } from '../scheduleData'

export const DOC_VERSION = 1

// 글자에 쓸 수 있는 글꼴. key는 fonts.js의 FONTS 키(저장할 때 이 글꼴 조각을 그림에 넣는다).
export const EDITOR_FONTS = [
  { key: 'pretendard', family: "'Pretendard Variable', Pretendard, sans-serif", label: '프리텐다드' },
  { key: 'blackHanSans', family: "'Black Han Sans', sans-serif", label: '검은고딕' },
  { key: 'doHyeon', family: "'Do Hyeon', sans-serif", label: '도현' },
  { key: 'chakraPetch', family: "'Chakra Petch', 'Pretendard Variable', sans-serif", label: 'Chakra Petch (영문)' },
  { key: 'orbit', family: "'Orbit', 'Pretendard Variable', sans-serif", label: '오르빗' },
  { key: 'galmuri', family: "Galmuri11, 'Pretendard Variable', monospace", label: '갈무리 (픽셀)' },
  { key: 'gaegu', family: "'Gaegu', sans-serif", label: '개구 (손글씨)' },
  { key: 'nanumPen', family: "'Nanum Pen Script', cursive", label: '나눔손글씨 펜' },
  { key: 'gowunBatang', family: "'Gowun Batang', serif", label: '고운바탕' },
  { key: 'nanumMyeongjo', family: "'Nanum Myeongjo', serif", label: '나눔명조' },
]
export const fontOf = (key) => EDITOR_FONTS.find((f) => f.key === key) ?? EDITOR_FONTS[0]

// 글자 안에 넣으면 일정표 정보로 바뀌는 낱말
export const TOKENS = [
  ['{제목}', '일정표 제목'],
  ['{이름}', '방송 이름'],
  ['{아이디}', '아이디'],
  ['{기간}', '이번 주 날짜'],
  ['{공지}', '공지'],
  ['{채널}', '방송 채널 목록'],
]

export function resolveTokens(text, state, view) {
  if (!text || !text.includes('{')) return text
  const channels = view.platforms.map((p) => `${p.label} ${p.text}`.trim()).join('  ·  ')
  return text
    .replaceAll('{제목}', state.title)
    .replaceAll('{이름}', state.name)
    .replaceAll('{아이디}', state.handle)
    .replaceAll('{기간}', `${view.year}.${view.range}`)
    .replaceAll('{공지}', state.notice)
    .replaceAll('{채널}', channels)
}

// 스티커(아이콘). 24×24 SVG 경로, 색은 fill로 바꾼다.
export const ICONS = {
  star: { label: '별', d: 'm12 1.8 3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.9l-6.4 3.5L7 14.3l-5.3-5 7.2-.9L12 1.8Z' },
  heart: { label: '하트', d: 'M12 21.2 10.6 20C5.4 15.3 2 12.2 2 8.4 2 5.3 4.4 3 7.5 3c1.7 0 3.4.8 4.5 2.1C13.1 3.8 14.8 3 16.5 3 19.6 3 22 5.3 22 8.4c0 3.8-3.4 6.9-8.6 11.6L12 21.2Z' },
  sparkle: { label: '반짝', d: 'M12 0c.7 6.2 5.8 11.3 12 12-6.2.7-11.3 5.8-12 12-.7-6.2-5.8-11.3-12-12C6.2 11.3 11.3 6.2 12 0Z' },
  gamepad: { label: '게임패드', d: 'M7 6h10a6 6 0 0 1 5.8 7.4l-1 4.2a2.6 2.6 0 0 1-4.4 1.2L15 16.4H9l-2.4 2.4a2.6 2.6 0 0 1-4.4-1.2l-1-4.2A6 6 0 0 1 7 6Zm0 3.2v1.6H5.4v1.6H7V14h1.6v-1.6h1.6v-1.6H8.6V9.2Zm9.4.4a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2Zm-2.2 2.2a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2Z' },
  trophy: { label: '트로피', d: 'M7 2h10v2h4v3a5 5 0 0 1-4.6 5A5.5 5.5 0 0 1 13 14.9V18h3v4H8v-4h3v-3.1A5.5 5.5 0 0 1 7.6 12 5 5 0 0 1 3 7V4h4Zm0 4H5v1a3 3 0 0 0 2 2.8Zm10 0v3.8A3 3 0 0 0 19 7V6Z' },
  crown: { label: '왕관', d: 'M2 7l5 4 5-7 5 7 5-4-2 12H4Zm2.4 14h15.2v2H4.4Z' },
  play: { label: '재생', d: 'M12 1a11 11 0 1 1 0 22 11 11 0 0 1 0-22Zm-2.5 6.2v9.6l7.6-4.8Z' },
  mic: { label: '마이크', d: 'M12 1a4 4 0 0 1 4 4v6a4 4 0 0 1-8 0V5a4 4 0 0 1 4-4Zm-7 10h2a5 5 0 0 0 10 0h2a7 7 0 0 1-6 6.9V21h3v2H8v-2h3v-3.1A7 7 0 0 1 5 11Z' },
  bolt: { label: '번개', d: 'M13.5 1 4 13.5h6.5L9 23l11-13h-6.6Z' },
  moon: { label: '달', d: 'M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z' },
  paw: { label: '발바닥', d: 'M12 11.4c2.9 0 5.2 2.2 5.2 4.6S14.9 20.4 12 20.4 6.8 18.4 6.8 16s2.3-4.6 5.2-4.6ZM5 7.7c1.2 0 2.2 1.3 2.2 2.8S6.2 13.3 5 13.3s-2.2-1.3-2.2-2.8S3.8 7.7 5 7.7Zm14 0c1.2 0 2.2 1.3 2.2 2.8s-1 2.8-2.2 2.8-2.2-1.3-2.2-2.8 1-2.8 2.2-2.8ZM9.2 3.3c1.2 0 2.2 1.3 2.2 2.9S10.4 9.1 9.2 9.1 7 7.8 7 6.2s1-2.9 2.2-2.9Zm5.6 0c1.2 0 2.2 1.3 2.2 2.9s-1 2.9-2.2 2.9-2.2-1.3-2.2-2.9 1-2.9 2.2-2.9Z' },
  live: { label: 'LIVE 점', d: 'M12 4a8 8 0 1 1 0 16 8 8 0 0 1 0-16Zm0 3.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9Z' },
}

const base = (type, name, box) => ({ id: newId(), type, name, x: 0, y: 0, w: 200, h: 100, rot: 0, opacity: 100, locked: false, hidden: false, ...box })

export function makeElement(type, size, extra = {}) {
  const { w: W, h: H } = sizeOf(size)
  const u = Math.min(W, H) / 1080 // 크기에 맞춘 기본 단위
  const center = (w, h) => ({ x: Math.round((W - w) / 2), y: Math.round((H - h) / 2), w: Math.round(w), h: Math.round(h) })
  switch (type) {
    case 'text':
      return {
        ...base('text', '글자', center(640 * u, 120 * u)),
        text: '여기에 글자를 적어요',
        font: 'pretendard',
        size: Math.round(64 * u),
        weight: 800,
        color: '#ffffff',
        align: 'left',
        lineHeight: 120,
        letterSpacing: 0,
        italic: false,
        strokeColor: '#000000',
        strokeWidth: 0,
        shadow: 0,
        ...extra,
      }
    case 'rect':
      return { ...base('rect', '사각형', center(420 * u, 260 * u)), fill: '#6a4cff', fill2: '', angle: 135, radius: Math.round(24 * u), strokeColor: '#ffffff', strokeWidth: 0, shadow: 0, blur: 0, ...extra }
    case 'ellipse':
      return { ...base('ellipse', '원', center(300 * u, 300 * u)), fill: '#ff4f8b', fill2: '', angle: 135, strokeColor: '#ffffff', strokeWidth: 0, shadow: 0, blur: 0, ...extra }
    case 'icon':
      return { ...base('icon', ICONS[extra.icon || 'star']?.label || '스티커', center(160 * u, 160 * u)), icon: 'star', fill: '#ffd23f', shadow: 0, ...extra }
    case 'image':
      return { ...base('image', '그림', center(500 * u, 500 * u)), src: '', fit: 'contain', radius: 0, flip: false, shadow: 0, ...extra }
    case 'schedule':
      return {
        ...base('schedule', '주간 일정', center(Math.min(W - 120 * u, 1000 * u), Math.min(H - 160 * u, 820 * u))),
        layout: 'list',
        columns: 4,
        font: 'pretendard',
        size: Math.round(26 * u),
        color: '#ffffff',
        muted: '#b9b6d3',
        accent: '#8d78ff',
        cardBg: 'rgba(255,255,255,0.08)',
        radius: Math.round(18 * u),
        gap: Math.round(12 * u),
        showDate: true,
        showTags: true,
        ...extra,
      }
    case 'template': {
      // 기존 템플릿 그림을 통째로 한 요소로. 비율은 출력 크기와 같게 둔다.
      const k = 0.62
      return { ...base('template', '템플릿 그림', center(W * k, H * k)), templateId: 'esports-champion', radius: Math.round(20 * u), shadow: 30, ...extra }
    }
    default:
      throw new Error(`모르는 요소: ${type}`)
  }
}

export function emptyDoc(size = 'wide') {
  return { v: DOC_VERSION, size, bg: { color: '#14121f', color2: '#2a1f55', angle: 135, image: '', dim: 40 }, els: [] }
}

// ── 시작 구성 ──
// 좌표는 0~1 비율로 적고 고른 크기에 맞춰 px로 바꾼다.
function place(size, rel) {
  const { w: W, h: H } = sizeOf(size)
  return { x: Math.round(rel[0] * W), y: Math.round(rel[1] * H), w: Math.round(rel[2] * W), h: Math.round(rel[3] * H) }
}

export const PRESETS = [
  { id: 'blank', label: '빈 캔버스', desc: '배경만 있는 상태에서 하나씩 올려요' },
  { id: 'template', label: '지금 템플릿에서', desc: '메이커에서 고른 템플릿을 통째로 깔고 위에 꾸며요' },
  { id: 'neon', label: '게이머 네온', desc: '어두운 배경 + 큰 제목 + 일정 목록 + 자캐 자리' },
  { id: 'card', label: '깔끔 카드', desc: '밝은 배경에 카드형 일정과 자캐 자리' },
]

export function presetDoc(id, size, state) {
  const doc = emptyDoc(size)
  const wide = size === 'wide'
  const { w: W, h: H } = sizeOf(size)
  const u = Math.min(W, H) / 1080
  if (id === 'template') {
    doc.bg = { ...doc.bg, color: '#101018', color2: '' }
    doc.els.push({ ...makeElement('template', size), ...place(size, [0, 0, 1, 1]), templateId: state.templateId, radius: 0, shadow: 0, locked: true, name: '템플릿 그림(잠금)' })
    return doc
  }
  if (id === 'neon') {
    doc.bg = { color: '#0d0b1c', color2: '#3b1a6b', angle: 160, image: '', dim: 40 }
    doc.els.push(
      { ...makeElement('ellipse', size), ...place(size, wide ? [0.58, -0.2, 0.55, 0.95] : [0.25, -0.1, 0.95, 0.5]), fill: '#8d4dff', fill2: '', blur: Math.round(120 * u), opacity: 55, name: '빛 번짐' },
      { ...makeElement('text', size), ...place(size, wide ? [0.05, 0.07, 0.6, 0.06] : [0.07, 0.05, 0.86, 0.04]), text: 'WEEKLY STREAM SCHEDULE', font: 'chakraPetch', size: Math.round(26 * u), weight: 700, color: '#c9b8ff', letterSpacing: 18, name: '작은 제목' },
      { ...makeElement('text', size), ...place(size, wide ? [0.05, 0.12, 0.6, 0.13] : [0.07, 0.09, 0.58, 0.1]), text: '{제목}', font: 'blackHanSans', size: Math.round((wide ? 96 : 66) * u), weight: 400, color: '#ffffff', shadow: 40, name: '제목' },
      { ...makeElement('text', size), ...place(size, wide ? [0.05, 0.25, 0.6, 0.05] : [0.07, 0.2, 0.58, 0.035]), text: '{이름} · {기간}', size: Math.round((wide ? 30 : 26) * u), weight: 700, color: '#ffd23f', name: '이름·기간' },
      { ...makeElement('schedule', size), ...place(size, wide ? [0.05, 0.33, 0.56, 0.6] : [0.07, 0.27, 0.86, 0.64]), accent: '#ff4fd8', cardBg: 'rgba(255,255,255,0.07)', name: '주간 일정' },
      { ...makeElement('image', size), ...place(size, wide ? [0.64, 0.08, 0.34, 0.92] : [0.66, 0.015, 0.32, 0.245]), name: '자캐 자리', placeholder: true },
      { ...makeElement('text', size), ...place(size, wide ? [0.05, 0.94, 0.56, 0.04] : [0.07, 0.935, 0.86, 0.03]), text: '{채널}', size: Math.round(22 * u), weight: 600, color: '#b9b6d3', name: '채널' },
    )
    return doc
  }
  if (id === 'card') {
    doc.bg = { color: '#fff4e8', color2: '#ffd9e6', angle: 160, image: '', dim: 40 }
    doc.els.push(
      { ...makeElement('rect', size), ...place(size, wide ? [0.04, 0.06, 0.6, 0.88] : [0.05, 0.2, 0.9, 0.74]), fill: '#ffffff', radius: Math.round(36 * u), shadow: 25, name: '카드 바탕' },
      { ...makeElement('text', size), ...place(size, wide ? [0.07, 0.1, 0.55, 0.1] : [0.07, 0.05, 0.55, 0.08]), text: '{제목}', font: 'doHyeon', size: Math.round((wide ? 84 : 64) * u), weight: 400, color: '#2b2140', name: '제목' },
      { ...makeElement('text', size), ...place(size, wide ? [0.07, 0.2, 0.55, 0.05] : [0.07, 0.135, 0.55, 0.04]), text: '{이름}  {기간}', size: Math.round(28 * u), weight: 700, color: '#ff5c8a', name: '이름·기간' },
      {
        ...makeElement('schedule', size),
        ...place(size, wide ? [0.07, 0.28, 0.54, 0.62] : [0.09, 0.23, 0.82, 0.66]),
        color: '#2b2140',
        muted: '#8a8199',
        accent: '#ff5c8a',
        cardBg: '#fff1f5',
        name: '주간 일정',
      },
      { ...makeElement('image', size), ...place(size, wide ? [0.66, 0.06, 0.32, 0.94] : [0.64, 0.0, 0.34, 0.21]), name: '자캐 자리', placeholder: true },
      { ...makeElement('icon', size), ...place(size, wide ? [0.6, 0.05, 0.05, 0.09] : [0.84, 0.17, 0.08, 0.06]), icon: 'heart', fill: '#ff5c8a', name: '하트' },
    )
    return doc
  }
  return doc
}

// 크기를 바꾸면 모든 요소를 새 크기에 비율로 맞춘다(글자 크기는 짧은 변 비율로).
export function resizeDoc(doc, nextSize) {
  const a = sizeOf(doc.size)
  const b = sizeOf(nextSize)
  const kx = b.w / a.w
  const ky = b.h / a.h
  const k = Math.min(b.w, b.h) / Math.min(a.w, a.h)
  return {
    ...doc,
    size: nextSize,
    els: doc.els.map((el) => ({
      ...el,
      x: Math.round(el.x * kx),
      y: Math.round(el.y * ky),
      w: Math.round(el.w * kx),
      h: Math.round(el.h * ky),
      ...(el.size ? { size: Math.max(6, Math.round(el.size * k)) } : null),
      ...(el.radius ? { radius: Math.round(el.radius * k) } : null),
      ...(el.gap ? { gap: Math.round(el.gap * k) } : null),
    })),
  }
}

// ── 저장(IndexedDB) ── 그림이 data URL로 들어가 localStorage(5MB)로는 모자라서 IndexedDB 한 칸에 문서째 넣는다.
const DB_NAME = 'stream-schedule-editor'
const STORE = 'docs'
const KEY = 'current'

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

export async function loadDoc() {
  try {
    const db = await openDb()
    return await new Promise((resolve) => {
      const req = db.transaction(STORE).objectStore(STORE).get(KEY)
      req.onsuccess = () => resolve(normalizeDoc(req.result))
      req.onerror = () => resolve(null)
    })
  } catch {
    return null
  }
}

export async function saveDoc(doc) {
  try {
    const db = await openDb()
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite')
      tx.objectStore(STORE).put(doc, KEY)
      tx.oncomplete = resolve
      tx.onerror = () => reject(tx.error)
    })
    return true
  } catch {
    return false
  }
}

const TYPES = ['text', 'rect', 'ellipse', 'icon', 'image', 'schedule', 'template']

export function normalizeDoc(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.els)) return null
  const size = ['wide', 'square', 'portrait', 'story'].includes(raw.size) ? raw.size : 'wide'
  const els = raw.els
    .filter((el) => el && TYPES.includes(el.type))
    .slice(0, 300)
    .map((el) => {
      const fresh = makeElement(el.type, size)
      const merged = { ...fresh, ...el }
      for (const key of ['x', 'y', 'w', 'h', 'rot', 'opacity']) if (!Number.isFinite(merged[key])) merged[key] = fresh[key]
      if (typeof merged.id !== 'string') merged.id = newId()
      if (merged.src && !String(merged.src).startsWith('data:image/')) merged.src = ''
      return merged
    })
  const bg = { ...emptyDoc(size).bg, ...(raw.bg && typeof raw.bg === 'object' ? raw.bg : null) }
  if (bg.image && !String(bg.image).startsWith('data:image/')) bg.image = ''
  return { v: DOC_VERSION, size, bg, els }
}

// 문서에 쓰인 글꼴(저장할 때 그림에 넣을 글꼴 조각)
export function docFontKeys(doc, templateFonts) {
  const keys = new Set(['pretendard'])
  for (const el of doc.els) {
    if (el.font) keys.add(el.font)
    if (el.type === 'template') for (const k of templateFonts(el.templateId)) keys.add(k)
  }
  return [...keys]
}

// 도형 색(그라데이션이면 두 색)과 배경
export function fillOf(el) {
  return el.fill2 ? `linear-gradient(${el.angle ?? 135}deg, ${el.fill}, ${el.fill2})` : el.fill
}

export function backgroundStyle(bg) {
  return {
    background: bg.color2 ? `linear-gradient(${bg.angle ?? 135}deg, ${bg.color}, ${bg.color2})` : bg.color,
  }
}
