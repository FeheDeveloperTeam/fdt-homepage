// 프리미엄 편집기(자유 편집 캔버스)의 문서 모양, 요소 만들기, 시작 구성, 저장.
// 문서는 실제 출력 크기(px) 좌표로 요소를 적고, 화면에서는 캔버스를 통째로 줄여 보여 준다.
import { sizeOf, newId } from '../scheduleData'
import {
  DEFAULT_ADJ,
  DEFAULT_FX,
  NONE_PAINT,
  color,
  cssPaint,
  linear,
  normalizeAdj,
  normalizeBlend,
  normalizeFx,
  normalizePaint,
  normalizeStroke,
  solid,
} from './paint'
import { SHAPE_KEYS } from './shapes'

export const DOC_VERSION = 2

// 글자에 쓸 수 있는 글꼴. key는 fonts.js의 FONTS 키(저장할 때 이 글꼴 조각을 그림에 넣는다). 모두 OFL.
export const EDITOR_FONTS = [
  { key: 'pretendard', family: "'Pretendard Variable', Pretendard, sans-serif", label: '프리텐다드', group: '한글 고딕' },
  { key: 'gothicA1', family: "'Gothic A1', sans-serif", label: '고딕 A1', group: '한글 고딕' },
  { key: 'sunflower', family: "'Sunflower', sans-serif", label: '해바라기', group: '한글 고딕' },
  { key: 'blackHanSans', family: "'Black Han Sans', sans-serif", label: '검은고딕', group: '한글 제목' },
  { key: 'doHyeon', family: "'Do Hyeon', sans-serif", label: '도현', group: '한글 제목' },
  { key: 'jua', family: "'Jua', sans-serif", label: '주아', group: '한글 제목' },
  { key: 'gugi', family: "'Gugi', sans-serif", label: '구기', group: '한글 제목' },
  { key: 'bagelFatOne', family: "'Bagel Fat One', sans-serif", label: '베이글', group: '한글 제목' },
  { key: 'dongle', family: "'Dongle', sans-serif", label: '동글', group: '한글 제목' },
  { key: 'stylish', family: "'Stylish', sans-serif", label: '스타일리시', group: '한글 제목' },
  { key: 'orbit', family: "'Orbit', 'Pretendard Variable', sans-serif", label: '오르빗', group: '한글 제목' },
  { key: 'galmuri', family: "Galmuri11, 'Pretendard Variable', monospace", label: '갈무리 (픽셀)', group: '한글 제목' },
  { key: 'gaegu', family: "'Gaegu', sans-serif", label: '개구', group: '한글 손글씨' },
  { key: 'nanumPen', family: "'Nanum Pen Script', cursive", label: '나눔손글씨 펜', group: '한글 손글씨' },
  { key: 'gamjaFlower', family: "'Gamja Flower', cursive", label: '감자꽃', group: '한글 손글씨' },
  { key: 'hiMelody', family: "'Hi Melody', cursive", label: '하이멜로디', group: '한글 손글씨' },
  { key: 'eastSeaDokdo', family: "'East Sea Dokdo', cursive", label: '동해독도', group: '한글 손글씨' },
  { key: 'yeonSung', family: "'Yeon Sung', cursive", label: '연성', group: '한글 손글씨' },
  { key: 'gowunBatang', family: "'Gowun Batang', serif", label: '고운바탕', group: '한글 명조' },
  { key: 'nanumMyeongjo', family: "'Nanum Myeongjo', serif", label: '나눔명조', group: '한글 명조' },
  { key: 'songMyung', family: "'Song Myung', serif", label: '송명', group: '한글 명조' },
  { key: 'chakraPetch', family: "'Chakra Petch', 'Pretendard Variable', sans-serif", label: 'Chakra Petch', group: '영문' },
  { key: 'bebasNeue', family: "'Bebas Neue', 'Pretendard Variable', sans-serif", label: 'Bebas Neue', group: '영문' },
  { key: 'russoOne', family: "'Russo One', 'Pretendard Variable', sans-serif", label: 'Russo One', group: '영문' },
  { key: 'orbitron', family: "'Orbitron', 'Pretendard Variable', sans-serif", label: 'Orbitron', group: '영문' },
  { key: 'bungee', family: "'Bungee', 'Pretendard Variable', sans-serif", label: 'Bungee', group: '영문' },
  { key: 'pressStart', family: "'Press Start 2P', Galmuri11, monospace", label: 'Press Start 2P', group: '영문' },
  { key: 'pacifico', family: "'Pacifico', 'Pretendard Variable', cursive", label: 'Pacifico', group: '영문' },
  { key: 'permanentMarker', family: "'Permanent Marker', 'Pretendard Variable', cursive", label: 'Permanent Marker', group: '영문' },
  { key: 'monoton', family: "'Monoton', 'Pretendard Variable', sans-serif", label: 'Monoton', group: '영문' },
]
export const fontOf = (key) => EDITOR_FONTS.find((f) => f.key === key) ?? EDITOR_FONTS[0]
// 글자 요소의 글꼴·정렬 스타일(캔버스 글자와 그 자리 편집 칸이 같이 쓴다)
export function textStyle(el) {
  const font = fontOf(el.font)
  return {
    fontFamily: font.family,
    fontSize: el.size,
    fontWeight: el.weight,
    fontStyle: el.italic ? 'italic' : 'normal',
    textAlign: el.align,
    lineHeight: el.lineHeight / 100,
    letterSpacing: `${el.letterSpacing / 100}em`,
    textTransform: el.upper ? 'uppercase' : undefined,
    textDecorationLine: [el.underline && 'underline', el.strike && 'line-through'].filter(Boolean).join(' ') || undefined,
  }
}

export const FONT_GROUPS = [...new Set(EDITOR_FONTS.map((f) => f.group))]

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

// 스티커(아이콘). 24×24 SVG 경로. evenodd는 구멍이 있는 모양.
export const ICONS = {
  star: { label: '별', d: 'm12 1.8 3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.9l-6.4 3.5L7 14.3l-5.3-5 7.2-.9L12 1.8Z' },
  heart: { label: '하트', d: 'M12 21.2 10.6 20C5.4 15.3 2 12.2 2 8.4 2 5.3 4.4 3 7.5 3c1.7 0 3.4.8 4.5 2.1C13.1 3.8 14.8 3 16.5 3 19.6 3 22 5.3 22 8.4c0 3.8-3.4 6.9-8.6 11.6L12 21.2Z' },
  sparkle: { label: '반짝', d: 'M12 0c.7 6.2 5.8 11.3 12 12-6.2.7-11.3 5.8-12 12-.7-6.2-5.8-11.3-12-12C6.2 11.3 11.3 6.2 12 0Z' },
  gamepad: { label: '게임패드', d: 'M7 6h10a6 6 0 0 1 5.8 7.4l-1 4.2a2.6 2.6 0 0 1-4.4 1.2L15 16.4H9l-2.4 2.4a2.6 2.6 0 0 1-4.4-1.2l-1-4.2A6 6 0 0 1 7 6Zm0 3.2v1.6H5.4v1.6H7V14h1.6v-1.6h1.6v-1.6H8.6V9.2Zm9.4.4a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2Zm-2.2 2.2a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2Z', evenOdd: true },
  trophy: { label: '트로피', d: 'M7 2h10v2h4v3a5 5 0 0 1-4.6 5A5.5 5.5 0 0 1 13 14.9V18h3v4H8v-4h3v-3.1A5.5 5.5 0 0 1 7.6 12 5 5 0 0 1 3 7V4h4Zm0 4H5v1a3 3 0 0 0 2 2.8Zm10 0v3.8A3 3 0 0 0 19 7V6Z' },
  crown: { label: '왕관', d: 'M2 7l5 4 5-7 5 7 5-4-2 12H4Zm2.4 14h15.2v2H4.4Z' },
  play: { label: '재생', d: 'M12 1a11 11 0 1 1 0 22 11 11 0 0 1 0-22Zm-2.5 6.2v9.6l7.6-4.8Z', evenOdd: true },
  mic: { label: '마이크', d: 'M12 1a4 4 0 0 1 4 4v6a4 4 0 0 1-8 0V5a4 4 0 0 1 4-4Zm-7 10h2a5 5 0 0 0 10 0h2a7 7 0 0 1-6 6.9V21h3v2H8v-2h3v-3.1A7 7 0 0 1 5 11Z' },
  headset: { label: '헤드셋', d: 'M12 3a9 9 0 0 1 9 9v6a3 3 0 0 1-3 3h-2v-8h3v-1a7 7 0 0 0-14 0v1h3v8H6a3 3 0 0 1-3-3v-6a9 9 0 0 1 9-9Z' },
  bolt: { label: '번개', d: 'M13.5 1 4 13.5h6.5L9 23l11-13h-6.6Z' },
  fire: { label: '불꽃', d: 'M12 1.5c1.2 4.2 6.5 6.4 6.5 12.6a6.5 6.5 0 0 1-13 0c0-3.2 1.6-5.4 3.2-6.9.3 2.1 1.3 3.5 2.7 4C10.6 7.6 11 4.6 12 1.5Z' },
  moon: { label: '달', d: 'M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z' },
  sun: { label: '해', d: 'M12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10ZM11 0h2v4h-2ZM11 20h2v4h-2ZM0 11h4v2H0ZM20 11h4v2h-4ZM3.5 4.9l1.4-1.4 2.8 2.8-1.4 1.4ZM16.3 17.7l1.4-1.4 2.8 2.8-1.4 1.4ZM3.5 19.1l2.8-2.8 1.4 1.4-2.8 2.8ZM16.3 6.3l2.8-2.8 1.4 1.4-2.8 2.8Z' },
  cloud: { label: '구름', d: 'M7 19a5 5 0 0 1-.6-10A6.5 6.5 0 0 1 19 9.5a4.8 4.8 0 0 1-.5 9.5Z' },
  drop: { label: '물방울', d: 'M12 2c3 4.5 7 8.6 7 12.5a7 7 0 0 1-14 0C5 10.6 9 6.5 12 2Z' },
  flower: { label: '꽃', d: 'M12 2a3.5 3.5 0 0 1 3.4 4.4 3.5 3.5 0 1 1 1.6 6.3 3.5 3.5 0 1 1-3.8 5.2A3.5 3.5 0 1 1 7 12.7a3.5 3.5 0 1 1 1.6-6.3A3.5 3.5 0 0 1 12 2Z' },
  paw: { label: '발바닥', d: 'M12 11.4c2.9 0 5.2 2.2 5.2 4.6S14.9 20.4 12 20.4 6.8 18.4 6.8 16s2.3-4.6 5.2-4.6ZM5 7.7c1.2 0 2.2 1.3 2.2 2.8S6.2 13.3 5 13.3s-2.2-1.3-2.2-2.8S3.8 7.7 5 7.7Zm14 0c1.2 0 2.2 1.3 2.2 2.8s-1 2.8-2.2 2.8-2.2-1.3-2.2-2.8 1-2.8 2.2-2.8ZM9.2 3.3c1.2 0 2.2 1.3 2.2 2.9S10.4 9.1 9.2 9.1 7 7.8 7 6.2s1-2.9 2.2-2.9Zm5.6 0c1.2 0 2.2 1.3 2.2 2.9s-1 2.9-2.2 2.9-2.2-1.3-2.2-2.9 1-2.9 2.2-2.9Z' },
  live: { label: 'LIVE 점', d: 'M12 4a8 8 0 1 1 0 16 8 8 0 0 1 0-16Zm0 3.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9Z', evenOdd: true },
  music: { label: '음표', d: 'M9 4l12-2v13.5a3 3 0 1 1-2-2.8V6.4l-8 1.4v9.7a3 3 0 1 1-2-2.8Z' },
  chat: { label: '말풍선', d: 'M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-9l-5 4v-4H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z' },
  clock: { label: '시계', d: 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm0 2.2a7.8 7.8 0 1 0 0 15.6 7.8 7.8 0 0 0 0-15.6ZM11 6h2v5.6l3.6 3.6-1.4 1.4L11 12.4Z', evenOdd: true },
  calendar: { label: '달력', d: 'M7 2h2v2h6V2h2v2h3a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h3Zm-2 7v10h14V9Z', evenOdd: true },
  flag: { label: '깃발', d: 'M5 2h2v20H5ZM8 3h12l-3 4.5L20 12H8Z' },
  shield: { label: '방패', d: 'M12 2 20 5v6c0 5-3.4 9.4-8 11-4.6-1.6-8-6-8-11V5Z' },
  gem: { label: '보석', d: 'M6 3h12l4 6-10 13L2 9Z' },
  gift: { label: '선물', d: 'M3 8h18v4H3ZM4 13h16v9H4ZM12 8C10 4 6 3 6 5.5S9 8 12 8Zm0 0c2-4 6-5 6-2.5S15 8 12 8Z' },
  check: { label: '체크', d: 'M9.5 19 2.8 12.3l2.6-2.6 4.1 4.1L18.6 4.7l2.6 2.6Z' },
  close: { label: 'X', d: 'M5.6 3.5 12 9.9l6.4-6.4 2.1 2.1L14.1 12l6.4 6.4-2.1 2.1L12 14.1l-6.4 6.4-2.1-2.1L9.9 12 3.5 5.6Z' },
  plus: { label: '더하기', d: 'M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7Z' },
  arrowRight: { label: '화살표', d: 'M3 10h11V5l7 7-7 7v-5H3Z' },
  sword: { label: '검', d: 'M20 2h2v2l-9.5 9.5-2-2ZM9 12l3 3-1.5 1.5L9 15l-3 3 1 1-1.5 1.5L2 17l1.5-1.5 1 1 3-3-1.5-1.5Z' },
  note: { label: '메모', d: 'M5 2h10l5 5v15H5Zm9 1.5V8h4.5ZM8 11h9v1.6H8Zm0 3.5h9v1.6H8Zm0 3.5h6v1.6H8Z', evenOdd: true },
}

const common = () => ({ rot: 0, opacity: 100, locked: false, hidden: false, flipX: false, flipY: false, blend: 'normal', groupId: null, fx: structuredClone(DEFAULT_FX), adj: { ...DEFAULT_ADJ } })
const base = (type, name, box) => ({ id: newId(), type, name, x: 0, y: 0, w: 200, h: 100, ...common(), ...box })
const stroke = (color = '#ffffff', width = 0, dash = 'solid') => ({ color, width, dash, join: 'round' })
const shadowFx = (n) => ({ ...structuredClone(DEFAULT_FX), shadow: { on: true, x: 0, y: Math.round(n * 0.4), blur: Math.round(n * 1.2), color: '#000000', alpha: Math.round(Math.min(60, 15 + n / 2)) } })

export const ELEMENT_TYPES = ['text', 'rect', 'ellipse', 'shape', 'line', 'path', 'icon', 'image', 'schedule', 'template']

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
        fill: solid('#ffffff'),
        align: 'left',
        vAlign: 'top',
        lineHeight: 120,
        letterSpacing: 0,
        italic: false,
        underline: false,
        strike: false,
        upper: false,
        curve: 0,
        stroke: stroke('#000000', 0),
        hl: { on: false, color: '#6a4cff', pad: 14, radius: 10 },
        ...extra,
      }
    case 'rect':
      return { ...base('rect', '사각형', center(420 * u, 260 * u)), fill: solid('#6a4cff'), radius: Math.round(24 * u), stroke: stroke(), ...extra }
    case 'ellipse':
      return { ...base('ellipse', '원', center(300 * u, 300 * u)), fill: solid('#ff4f8b'), stroke: stroke(), ...extra }
    case 'shape': {
      const kind = SHAPE_KEYS.has(extra.kind) ? extra.kind : 'star'
      return { ...base('shape', '도형', center(320 * u, 320 * u)), kind, sides: 6, points: kind === 'burst' ? 14 : 5, inner: 45, fill: solid('#ffd23f'), stroke: stroke('#2b2140', 0), ...extra }
    }
    case 'line':
      return { ...base('line', '선', center(520 * u, 40 * u)), stroke: stroke('#ffffff', Math.max(2, Math.round(8 * u))), cap: 'round', startCap: 'none', endCap: 'none', ...extra }
    case 'path':
      return { ...base('path', '패스', center(300 * u, 300 * u)), pts: [], closed: false, fill: { ...NONE_PAINT }, stroke: stroke('#ffffff', Math.max(2, Math.round(8 * u))), cap: 'round', ...extra }
    case 'icon':
      return { ...base('icon', ICONS[extra.icon || 'star']?.label || '스티커', center(160 * u, 160 * u)), icon: 'star', fill: solid('#ffd23f'), stroke: stroke('#2b2140', 0), ...extra }
    case 'image':
      return { ...base('image', '그림', center(500 * u, 500 * u)), src: '', fit: 'contain', mask: 'none', radius: 0, crop: { zoom: 100, x: 50, y: 50 }, ...extra }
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
        autoFit: true,
        ...extra,
      }
    case 'template': {
      // 기존 템플릿 그림을 통째로 한 요소로. 비율은 출력 크기와 같게 둔다.
      const k = 0.62
      return { ...base('template', '템플릿 그림', center(W * k, H * k)), templateId: 'esports-champion', showChar: false, radius: Math.round(20 * u), fx: shadowFx(30), ...extra }
    }
    default:
      throw new Error(`모르는 요소: ${type}`)
  }
}

export function emptyDoc(size = 'wide') {
  return { v: DOC_VERSION, size, bg: { fill: solid('#ffffff'), image: '', dim: 40, imageBlur: 0, imageAdj: { ...DEFAULT_ADJ } }, els: [] }
}

// 예전 빈 캔버스 기본 배경(어두운 보라 그라데이션). 아무것도 올리지 않은 채 남은 작업은 새 기본(흰색)으로 바꿔 준다.
const isOldDefaultBg = (fill) =>
  fill?.type === 'linear' && fill.angle === 135 && fill.stops?.length === 2 && fill.stops[0].c === '#14121f' && fill.stops[1].c === '#2a1f55'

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
    doc.bg = { ...doc.bg, fill: solid('#101018') }
    doc.els.push({ ...makeElement('template', size), ...place(size, [0, 0, 1, 1]), templateId: state.templateId, showChar: Boolean(state.char), radius: 0, fx: structuredClone(DEFAULT_FX), locked: true, name: '템플릿 그림(잠금)' })
    return doc
  }
  if (id === 'neon') {
    doc.bg = { ...doc.bg, fill: linear('#0d0b1c', '#3b1a6b', 160) }
    const glow = { ...structuredClone(DEFAULT_FX), blur: Math.round(120 * u) }
    const titleFx = { ...structuredClone(DEFAULT_FX), glow: { on: true, blur: 40, color: '#b04dff', alpha: 70 } }
    doc.els.push(
      { ...makeElement('ellipse', size), ...place(size, wide ? [0.58, -0.2, 0.55, 0.95] : [0.25, -0.1, 0.95, 0.5]), fill: solid('#8d4dff'), fx: glow, opacity: 55, name: '빛 번짐' },
      { ...makeElement('text', size), ...place(size, wide ? [0.05, 0.07, 0.6, 0.06] : [0.07, 0.05, 0.86, 0.04]), text: 'WEEKLY STREAM SCHEDULE', font: 'chakraPetch', size: Math.round(26 * u), weight: 700, fill: solid('#c9b8ff'), letterSpacing: 18, name: '작은 제목' },
      { ...makeElement('text', size), ...place(size, wide ? [0.05, 0.12, 0.6, 0.13] : [0.07, 0.09, 0.58, 0.1]), text: '{제목}', font: 'blackHanSans', size: Math.round((wide ? 96 : 66) * u), weight: 400, fill: linear('#ffffff', '#ffb3f1', 90), fx: titleFx, name: '제목' },
      { ...makeElement('text', size), ...place(size, wide ? [0.05, 0.25, 0.6, 0.05] : [0.07, 0.2, 0.58, 0.035]), text: '{이름} · {기간}', size: Math.round((wide ? 30 : 26) * u), weight: 700, fill: solid('#ffd23f'), name: '이름·기간' },
      { ...makeElement('schedule', size), ...place(size, wide ? [0.05, 0.33, 0.56, 0.6] : [0.07, 0.27, 0.86, 0.64]), accent: '#ff4fd8', cardBg: 'rgba(255,255,255,0.07)', name: '주간 일정' },
      { ...makeElement('image', size), ...place(size, wide ? [0.64, 0.08, 0.34, 0.92] : [0.66, 0.015, 0.32, 0.245]), name: '자캐 자리', placeholder: true },
      { ...makeElement('text', size), ...place(size, wide ? [0.05, 0.94, 0.56, 0.04] : [0.07, 0.935, 0.86, 0.03]), text: '{채널}', size: Math.round(22 * u), weight: 600, fill: solid('#b9b6d3'), name: '채널' },
    )
    return doc
  }
  if (id === 'card') {
    doc.bg = { ...doc.bg, fill: linear('#fff4e8', '#ffd9e6', 160) }
    doc.els.push(
      { ...makeElement('rect', size), ...place(size, wide ? [0.04, 0.06, 0.6, 0.88] : [0.05, 0.2, 0.9, 0.74]), fill: solid('#ffffff'), radius: Math.round(36 * u), fx: shadowFx(25), name: '카드 바탕' },
      { ...makeElement('text', size), ...place(size, wide ? [0.07, 0.1, 0.55, 0.1] : [0.07, 0.05, 0.55, 0.08]), text: '{제목}', font: 'doHyeon', size: Math.round((wide ? 84 : 64) * u), weight: 400, fill: solid('#2b2140'), name: '제목' },
      { ...makeElement('text', size), ...place(size, wide ? [0.07, 0.2, 0.55, 0.05] : [0.07, 0.135, 0.55, 0.04]), text: '{이름}  {기간}', size: Math.round(28 * u), weight: 700, fill: solid('#ff5c8a'), name: '이름·기간' },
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
      { ...makeElement('icon', size), ...place(size, wide ? [0.6, 0.05, 0.05, 0.09] : [0.84, 0.17, 0.08, 0.06]), icon: 'heart', fill: solid('#ff5c8a'), name: '하트' },
    )
    return doc
  }
  return doc
}

// 크기를 바꾸면 모든 요소를 새 크기에 비율로 맞춘다(글자 크기·선 굵기는 짧은 변 비율로).
export function resizeDoc(doc, nextSize) {
  const a = sizeOf(doc.size)
  const b = sizeOf(nextSize)
  const kx = b.w / a.w
  const ky = b.h / a.h
  const k = Math.min(b.w, b.h) / Math.min(a.w, a.h)
  return { ...doc, size: nextSize, els: doc.els.map((el) => (keepsShape(el, a) ? moveElement(el, a, b, k) : scaleElement(el, kx, ky, k))) }
}

// 원·도형·스티커·그림·패스·돌아간 요소는 가로세로 따로 늘리면 찌그러지므로 비율을 지킨다(화면을 거의 다 덮는 것은 배경으로 보고 늘린다).
function keepsShape(el, canvas) {
  if (el.type === 'template' || (el.w >= canvas.w * 0.9 && el.h >= canvas.h * 0.9)) return false
  if (el.type === 'line') return Boolean(el.rot) || el.w < canvas.w * 0.9
  return Boolean(el.rot) || ['ellipse', 'shape', 'icon', 'image', 'path'].includes(el.type)
}
// 가운데 자리만 새 캔버스에 맞춰 옮기고 비율은 그대로. 화면 안에 있던 것은 새 화면 안에도 들어오게 줄이고 당긴다.
function moveElement(el, a, b, k) {
  const box = aabb(el)
  const inside = box.x >= -a.w * 0.02 && box.y >= -a.h * 0.02 && box.x + box.w <= a.w * 1.02 && box.y + box.h <= a.h * 1.02
  const s = inside ? Math.min(k, (b.w * 0.96) / box.w, (b.h * 0.96) / box.h) : k
  const next = scaleElement(el, s, s, s)
  let cx = ((el.x + el.w / 2) * b.w) / a.w
  let cy = ((el.y + el.h / 2) * b.h) / a.h
  if (inside) {
    const hw = (box.w * s) / 2
    const hh = (box.h * s) / 2
    cx = Math.min(b.w - hw, Math.max(hw, cx))
    cy = Math.min(b.h - hh, Math.max(hh, cy))
  }
  return { ...next, x: Math.round(cx - next.w / 2), y: Math.round(cy - next.h / 2) }
}

// 돌아간 요소까지 감싸는 반듯한 상자
export function aabb(el) {
  if (!el.rot) return { x: el.x, y: el.y, w: el.w, h: el.h }
  const r = (el.rot * Math.PI) / 180
  const c = Math.abs(Math.cos(r))
  const s = Math.abs(Math.sin(r))
  const w = el.w * c + el.h * s
  const h = el.w * s + el.h * c
  return { x: el.x + (el.w - w) / 2, y: el.y + (el.h - h) / 2, w, h }
}

// 요소를 기준점(0,0)에서 kx·ky배로. 글자·선·모서리는 k배.
export function scaleElement(el, kx, ky, k = Math.min(kx, ky), ox = 0, oy = 0) {
  const next = {
    ...el,
    x: Math.round(ox + (el.x - ox) * kx),
    y: Math.round(oy + (el.y - oy) * ky),
    w: Math.max(4, Math.round(el.w * kx)),
    h: Math.max(4, Math.round(el.h * ky)),
  }
  if (k === 1) return next
  const by = (v) => Math.round(v * k * 10) / 10
  if (el.size) next.size = Math.max(6, by(el.size))
  if (el.radius) next.radius = Math.round(el.radius * k)
  if (el.gap) next.gap = Math.round(el.gap * k)
  if (el.stroke?.width) next.stroke = { ...el.stroke, width: Math.max(0.5, by(el.stroke.width)) }
  if (el.hl) next.hl = { ...el.hl, pad: by(el.hl.pad), radius: by(el.hl.radius) }
  if (el.fx) {
    const part = (p) => ({ ...p, blur: by(p.blur), ...(p.x !== undefined ? { x: by(p.x), y: by(p.y) } : null) })
    next.fx = { shadow: part(el.fx.shadow), glow: part(el.fx.glow), inner: part(el.fx.inner), blur: by(el.fx.blur) }
  }
  return next
}

// ── 저장(IndexedDB) ── 그림이 data URL로 들어가 localStorage(5MB)로는 모자라서 IndexedDB 한 칸에 문서째 넣는다.
const DB_NAME = 'stream-schedule-editor'
const STORE = 'docs'
const KEY = 'current'

let dbPromise = null // 저장할 때마다 새로 열지 않게 한 번 연 것을 계속 쓴다
function openDb() {
  dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE)
    req.onsuccess = () => {
      req.result.onclose = () => {
        dbPromise = null
      }
      resolve(req.result)
    }
    req.onerror = () => {
      dbPromise = null
      reject(req.error)
    }
  })
  return dbPromise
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
      tx.onabort = () => reject(tx.error)
    })
    return true
  } catch {
    return false
  }
}

const num = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d)
const isDataImage = (v) => typeof v === 'string' && v.startsWith('data:image/')

// 예전(v1) 값 옮기기: 색 문자열 → 칠, shadow/blur 숫자 → 효과, strokeColor/strokeWidth → 선, flip → flipX
function migrate(el) {
  const out = { ...el }
  if (typeof el.fill === 'string') out.fill = el.fill2 ? linear(el.fill, el.fill2, el.angle ?? 135) : solid(el.fill)
  if (el.type === 'text' && !el.fill && typeof el.color === 'string') out.fill = solid(el.color)
  if (el.strokeColor !== undefined || el.strokeWidth !== undefined) out.stroke = { color: el.strokeColor || '#ffffff', width: el.strokeWidth || 0, dash: 'solid', join: 'round' }
  if (!el.fx && (typeof el.shadow === 'number' || typeof el.blur === 'number')) {
    out.fx = el.shadow > 0 ? shadowFx(el.shadow) : structuredClone(DEFAULT_FX)
    if (el.blur > 0) out.fx.blur = el.blur
  }
  if (el.flip === true) out.flipX = true
  for (const key of ['fill2', 'angle', 'strokeColor', 'strokeWidth', 'shadow', 'blur', 'flip']) delete out[key]
  if (el.type === 'text') delete out.color
  return out
}

function normalizePoint(p) {
  if (!p || typeof p !== 'object') return null
  const q = { x: num(p.x, 0), y: num(p.y, 0) }
  if (Number.isFinite(p.ix) && Number.isFinite(p.iy)) Object.assign(q, { ix: p.ix, iy: p.iy })
  if (Number.isFinite(p.ox) && Number.isFinite(p.oy)) Object.assign(q, { ox: p.ox, oy: p.oy })
  return q
}

export function normalizeElement(raw, size) {
  if (!raw || !ELEMENT_TYPES.includes(raw.type)) return null
  const el = migrate(raw)
  const fresh = makeElement(el.type, size, el.type === 'shape' ? { kind: el.kind } : {})
  const merged = { ...fresh, ...el }
  for (const key of Object.keys(fresh)) if (typeof fresh[key] === 'number') merged[key] = num(merged[key], fresh[key])
  merged.w = Math.max(4, merged.w)
  merged.h = Math.max(4, merged.h)
  merged.opacity = Math.min(100, Math.max(0, merged.opacity))
  if (typeof merged.id !== 'string') merged.id = newId()
  merged.name = String(merged.name || fresh.name).slice(0, 40)
  merged.blend = normalizeBlend(merged.blend)
  merged.fx = normalizeFx(merged.fx)
  merged.adj = normalizeAdj(merged.adj)
  merged.groupId = typeof merged.groupId === 'string' ? merged.groupId : null
  if ('fill' in fresh) merged.fill = normalizePaint(merged.fill, fresh.fill.color)
  if ('stroke' in fresh) merged.stroke = normalizeStroke(merged.stroke, fresh.stroke.width)
  if (merged.type === 'text') {
    merged.text = String(merged.text ?? '')
    merged.hl = { ...fresh.hl, ...merged.hl }
    merged.hl = { on: merged.hl.on === true, color: color(merged.hl.color, fresh.hl.color), pad: num(merged.hl.pad, 14), radius: num(merged.hl.radius, 10) }
  }
  if (merged.type === 'schedule') {
    for (const key of ['color', 'muted', 'accent', 'cardBg']) merged[key] = color(merged[key], fresh[key])
    merged.columns = Math.min(7, Math.max(1, Math.round(merged.columns)))
    if (!['list', 'grid'].includes(merged.layout)) merged.layout = 'list'
  }
  if (merged.type === 'image') {
    const c = merged.crop && typeof merged.crop === 'object' ? merged.crop : {}
    merged.crop = { zoom: num(c.zoom, 100), x: num(c.x, 50), y: num(c.y, 50) }
  }
  if (merged.type === 'image' && merged.src && !isDataImage(merged.src)) merged.src = ''
  if (merged.type === 'path') merged.pts = (Array.isArray(merged.pts) ? merged.pts : []).slice(0, 4000).map(normalizePoint).filter(Boolean)
  if (merged.type === 'shape' && !SHAPE_KEYS.has(merged.kind)) merged.kind = 'star'
  if (merged.type === 'icon' && !ICONS[merged.icon]) merged.icon = 'star'
  if (merged.type === 'text' && !EDITOR_FONTS.some((f) => f.key === merged.font)) merged.font = 'pretendard'
  return merged
}

export function normalizeDoc(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.els)) return null
  const size = ['wide', 'square', 'portrait', 'story'].includes(raw.size) ? raw.size : 'wide'
  const els = raw.els.slice(0, 400).map((el) => normalizeElement(el, size)).filter(Boolean)
  // 같은 id가 둘이면 하나를 고쳐도 둘 다 바뀌므로 새로 붙인다.
  const seen = new Set()
  for (const el of els) {
    if (seen.has(el.id)) el.id = newId()
    seen.add(el.id)
  }
  const rawBg = raw.bg && typeof raw.bg === 'object' ? raw.bg : {}
  const fallback = emptyDoc(size).bg
  const fill0 = rawBg.fill ? normalizePaint(rawBg.fill, '#ffffff') : typeof rawBg.color === 'string' ? (rawBg.color2 ? linear(rawBg.color, rawBg.color2, rawBg.angle ?? 135) : solid(rawBg.color)) : fallback.fill
  const fill = els.length === 0 && !isDataImage(rawBg.image) && isOldDefaultBg(fill0) ? fallback.fill : fill0
  const bg = {
    fill,
    image: isDataImage(rawBg.image) ? rawBg.image : '',
    dim: Math.min(95, Math.max(0, num(rawBg.dim, 40))),
    imageBlur: Math.min(60, Math.max(0, num(rawBg.imageBlur, 0))),
    imageAdj: normalizeAdj(rawBg.imageAdj),
  }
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

export function backgroundStyle(bg) {
  return { background: cssPaint(bg.fill) }
}

// 프로젝트 파일(.json) 저장·열기
export function docToFile(doc) {
  return new Blob([JSON.stringify({ app: 'fehe-stream-schedule-editor', ...doc })], { type: 'application/json' })
}

export async function docFromFile(file) {
  if (!file) throw new Error('파일을 골라 주세요.')
  if (file.size > 60 * 1024 * 1024) throw new Error('파일이 너무 커요(60MB까지).')
  let raw
  try {
    raw = JSON.parse(await file.text())
  } catch {
    throw new Error('프로젝트 파일(.json)이 아니에요.')
  }
  const doc = normalizeDoc(raw)
  if (!doc) throw new Error('편집기 프로젝트 파일이 아니에요.')
  return doc
}
