// 프리미엄 편집기의 칠(단색·선형·원형 그라데이션), 선, 효과(그림자·빛·안쪽 그림자·흐림), 보정(밝기·대비…), 혼합 모드.
// 같은 값으로 HTML(CSS)과 SVG 양쪽을 그린다.

export const BLEND_MODES = [
  ['normal', '보통'],
  ['multiply', '곱하기'],
  ['screen', '스크린'],
  ['overlay', '오버레이'],
  ['darken', '어둡게'],
  ['lighten', '밝게'],
  ['color-dodge', '색상 닷지'],
  ['color-burn', '색상 번'],
  ['hard-light', '하드 라이트'],
  ['soft-light', '소프트 라이트'],
  ['difference', '차이'],
  ['exclusion', '제외'],
  ['hue', '색조'],
  ['saturation', '채도'],
  ['color', '색상'],
  ['luminosity', '광도'],
]
const BLEND_KEYS = new Set(BLEND_MODES.map(([k]) => k))

export const solid = (color) => ({ type: 'solid', color, angle: 135, stops: [{ c: color, p: 0 }, { c: '#ffffff', p: 100 }] })
export const linear = (a, b, angle = 135) => ({ type: 'linear', color: a, angle, stops: [{ c: a, p: 0 }, { c: b, p: 100 }] })
export const NONE_PAINT = { type: 'none', color: '#000000', angle: 135, stops: [{ c: '#000000', p: 0 }, { c: '#ffffff', p: 100 }] }

export const DEFAULT_FX = {
  shadow: { on: false, x: 0, y: 12, blur: 28, color: '#000000', alpha: 45 },
  glow: { on: false, blur: 30, color: '#ff4fd8', alpha: 80 },
  inner: { on: false, x: 0, y: 6, blur: 14, color: '#000000', alpha: 40 },
  blur: 0,
}
export const DEFAULT_ADJ = { brightness: 100, contrast: 100, saturate: 100, hue: 0, grayscale: 0, sepia: 0, invert: 0 }
export const ADJ_FIELDS = [
  ['brightness', '밝기', 0, 200, '%'],
  ['contrast', '대비', 0, 200, '%'],
  ['saturate', '채도', 0, 300, '%'],
  ['hue', '색조 회전', -180, 180, '°'],
  ['grayscale', '흑백', 0, 100, '%'],
  ['sepia', '세피아', 0, 100, '%'],
  ['invert', '반전', 0, 100, '%'],
]
// 사진 보정 빠른 설정
export const ADJ_PRESETS = [
  ['원본', DEFAULT_ADJ],
  ['선명하게', { ...DEFAULT_ADJ, contrast: 125, saturate: 130 }],
  ['흑백', { ...DEFAULT_ADJ, grayscale: 100, contrast: 115 }],
  ['빈티지', { ...DEFAULT_ADJ, sepia: 45, contrast: 90, brightness: 105, saturate: 80 }],
  ['차갑게', { ...DEFAULT_ADJ, hue: 15, saturate: 90, brightness: 102 }],
  ['따뜻하게', { ...DEFAULT_ADJ, sepia: 22, saturate: 120 }],
  ['네온', { ...DEFAULT_ADJ, contrast: 130, saturate: 200, brightness: 110 }],
  ['몽환', { ...DEFAULT_ADJ, brightness: 115, contrast: 85, saturate: 120, hue: -12 }],
]

const clamp = (n, lo, hi, d) => (Number.isFinite(Number(n)) ? Math.min(hi, Math.max(lo, Number(n))) : d)
export const isColor = (v) => typeof v === 'string' && v.length < 40 && /^(#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})|rgba?\([\d\s.,%]+\)|transparent)$/i.test(v.trim())
export const color = (v, d) => (isColor(v) ? v.trim() : d)

export function normalizePaint(p, fallback = '#ffffff') {
  if (typeof p === 'string') return solid(color(p, fallback))
  if (!p || typeof p !== 'object') return solid(fallback)
  const type = ['solid', 'linear', 'radial', 'none'].includes(p.type) ? p.type : 'solid'
  let stops = Array.isArray(p.stops) ? p.stops.filter((s) => s && isColor(s.c)).slice(0, 6).map((s) => ({ c: s.c, p: clamp(s.p, 0, 100, 0) })) : []
  if (stops.length < 2) stops = [{ c: color(p.color, fallback), p: 0 }, { c: '#ffffff', p: 100 }]
  return { type, color: color(p.color, fallback), angle: clamp(p.angle, 0, 360, 135), stops }
}

export function normalizeStroke(s, fallbackWidth = 0) {
  const o = s && typeof s === 'object' ? s : {}
  return {
    color: color(o.color, '#ffffff'),
    width: clamp(o.width, 0, 200, fallbackWidth),
    dash: ['solid', 'dashed', 'dotted'].includes(o.dash) ? o.dash : 'solid',
    join: o.join === 'miter' ? 'miter' : 'round',
  }
}

export function normalizeFx(fx) {
  const o = fx && typeof fx === 'object' ? fx : {}
  const part = (key) => {
    const d = DEFAULT_FX[key]
    const v = o[key] && typeof o[key] === 'object' ? o[key] : {}
    return {
      on: v.on === true,
      ...(key !== 'glow' ? { x: clamp(v.x, -300, 300, d.x), y: clamp(v.y, -300, 300, d.y) } : null),
      blur: clamp(v.blur, 0, 300, d.blur),
      color: color(v.color, d.color),
      alpha: clamp(v.alpha, 0, 100, d.alpha),
    }
  }
  return { shadow: part('shadow'), glow: part('glow'), inner: part('inner'), blur: clamp(o.blur, 0, 300, 0) }
}

export function normalizeAdj(adj) {
  const o = adj && typeof adj === 'object' ? adj : {}
  const out = {}
  for (const [key, , lo, hi] of ADJ_FIELDS) out[key] = clamp(o[key], lo, hi, DEFAULT_ADJ[key])
  return out
}

export const normalizeBlend = (b) => (BLEND_KEYS.has(b) ? b : 'normal')

// ── 색 ──
export function withAlpha(c, alpha) {
  const a = Math.max(0, Math.min(100, alpha)) / 100
  const hex = String(c).trim()
  const m = hex.match(/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i)
  if (m) {
    const h = m[1].length < 6 ? m[1].replace(/./g, (x) => x + x) : m[1]
    const n = parseInt(h.slice(0, 6), 16)
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`
  }
  const r = hex.match(/rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/i)
  if (r) return `rgba(${r[1]},${r[2]},${r[3]},${a})`
  return hex
}

// ── CSS ──
const stopList = (stops) => [...stops].sort((a, b) => a.p - b.p).map((s) => `${s.c} ${s.p}%`).join(', ')

export function cssPaint(p) {
  if (!p || p.type === 'none') return 'transparent'
  if (p.type === 'linear') return `linear-gradient(${p.angle}deg, ${stopList(p.stops)})`
  if (p.type === 'radial') return `radial-gradient(closest-side, ${stopList(p.stops)})`
  return p.color
}

// 효과 + 보정을 CSS filter 한 줄로. (안쪽 그림자는 box-shadow라 따로)
export function filterOf(el) {
  const parts = []
  const adj = el.adj
  if (adj) {
    if (adj.brightness !== 100) parts.push(`brightness(${adj.brightness}%)`)
    if (adj.contrast !== 100) parts.push(`contrast(${adj.contrast}%)`)
    if (adj.saturate !== 100) parts.push(`saturate(${adj.saturate}%)`)
    if (adj.hue) parts.push(`hue-rotate(${adj.hue}deg)`)
    if (adj.grayscale) parts.push(`grayscale(${adj.grayscale}%)`)
    if (adj.sepia) parts.push(`sepia(${adj.sepia}%)`)
    if (adj.invert) parts.push(`invert(${adj.invert}%)`)
  }
  const fx = el.fx
  if (fx) {
    if (fx.blur > 0) parts.push(`blur(${fx.blur}px)`)
    if (fx.glow?.on) {
      const c = withAlpha(fx.glow.color, fx.glow.alpha)
      parts.push(`drop-shadow(0 0 ${fx.glow.blur * 0.5}px ${c})`, `drop-shadow(0 0 ${fx.glow.blur}px ${c})`)
    }
    if (fx.shadow?.on) parts.push(`drop-shadow(${fx.shadow.x}px ${fx.shadow.y}px ${fx.shadow.blur}px ${withAlpha(fx.shadow.color, fx.shadow.alpha)})`)
  }
  return parts.length ? parts.join(' ') : undefined
}

export function innerShadowOf(el) {
  const i = el.fx?.inner
  return i?.on ? `inset ${i.x}px ${i.y}px ${i.blur}px ${withAlpha(i.color, i.alpha)}` : undefined
}

// ── SVG ──
// CSS 각도(0deg = 위쪽, 시계 방향)를 objectBoundingBox 좌표로
export function gradientVector(angle) {
  const r = (angle * Math.PI) / 180
  const sx = Math.sin(r) / 2
  const cy = Math.cos(r) / 2
  return { x1: 0.5 - sx, y1: 0.5 + cy, x2: 0.5 + sx, y2: 0.5 - cy }
}

// SVG 칠 값: 그라데이션이면 defs에 넣을 정보와 url(#id)
export function svgPaint(p, id) {
  if (!p || p.type === 'none') return { fill: 'none', def: null }
  if (p.type === 'solid') return { fill: p.color, def: null }
  return { fill: `url(#${id})`, def: { id, paint: p } }
}

// 「동그라미」 점선은 길이 0인 조각을 둥근 끝으로 그리는 것이라, 선 끝이 평평하면 아무것도 안 보인다.
export const capFor = (dash, cap) => (dash === 'dotted' ? 'round' : cap || 'round')

export const dashArray = (dash, width) => (dash === 'dashed' ? `${width * 3} ${width * 2}` : dash === 'dotted' ? `0.01 ${width * 2}` : undefined)
