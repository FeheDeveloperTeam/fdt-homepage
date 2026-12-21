// 도형·패스 그리기. 모두 요소 상자(w×h px) 안의 SVG 경로 문자열을 만든다.

export const SHAPE_KINDS = [
  ['triangle', '삼각형'],
  ['diamond', '마름모'],
  ['polygon', '다각형'],
  ['star', '별'],
  ['burst', '폭발'],
  ['heart', '하트'],
  ['speech', '말풍선'],
  ['arrow', '화살표'],
  ['cross', '십자'],
  ['ring', '고리'],
  ['parallelogram', '평행사변형'],
  ['banner', '리본'],
]
export const SHAPE_KEYS = new Set(SHAPE_KINDS.map(([k]) => k))

const f = (n) => Math.round(n * 100) / 100
const poly = (pts) => `M${pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}Z`

function radial(w, h, count, radiusAt, start = -Math.PI / 2) {
  const pts = []
  for (let i = 0; i < count; i++) {
    const a = start + (i * 2 * Math.PI) / count
    const r = radiusAt(i)
    pts.push([w / 2 + Math.cos(a) * r * (w / 2), h / 2 + Math.sin(a) * r * (h / 2)])
  }
  return pts
}

const ellipsePath = (cx, cy, rx, ry, reverse = false) =>
  `M${f(cx - rx)} ${f(cy)}a${f(rx)} ${f(ry)} 0 1 ${reverse ? 0 : 1} ${f(rx * 2)} 0a${f(rx)} ${f(ry)} 0 1 ${reverse ? 0 : 1} ${f(-rx * 2)} 0Z`

// el: { kind, sides, points, inner } → { d, evenOdd }
export function shapePath(el, w, h) {
  const inner = (el.inner ?? 45) / 100
  switch (el.kind) {
    case 'triangle':
      return { d: poly([[w / 2, 0], [w, h], [0, h]]) }
    case 'diamond':
      return { d: poly([[w / 2, 0], [w, h / 2], [w / 2, h], [0, h / 2]]) }
    case 'polygon':
      return { d: poly(radial(w, h, Math.max(3, Math.min(12, el.sides || 6)), () => 1)) }
    case 'star': {
      const n = Math.max(3, Math.min(24, el.points || 5))
      return { d: poly(radial(w, h, n * 2, (i) => (i % 2 ? inner : 1))) }
    }
    case 'burst': {
      const n = Math.max(6, Math.min(32, el.points || 14))
      return { d: poly(radial(w, h, n * 2, (i) => (i % 2 ? Math.max(0.35, inner + 0.25) + Math.sin(i * 1.7) * 0.04 : 1 - (i % 4 === 0 ? 0 : 0.06)))) }
    }
    case 'heart':
      return {
        d: `M${f(w * 0.5)} ${f(h)}C${f(w * 0.18)} ${f(h * 0.74)} 0 ${f(h * 0.5)} 0 ${f(h * 0.28)}C0 ${f(h * 0.1)} ${f(w * 0.14)} 0 ${f(w * 0.29)} 0C${f(w * 0.39)} 0 ${f(w * 0.46)} ${f(h * 0.06)} ${f(w * 0.5)} ${f(h * 0.14)}C${f(w * 0.54)} ${f(h * 0.06)} ${f(w * 0.61)} 0 ${f(w * 0.71)} 0C${f(w * 0.86)} 0 ${f(w)} ${f(h * 0.1)} ${f(w)} ${f(h * 0.28)}C${f(w)} ${f(h * 0.5)} ${f(w * 0.82)} ${f(h * 0.74)} ${f(w * 0.5)} ${f(h)}Z`,
      }
    case 'speech': {
      const bh = h * 0.78
      const r = Math.min(w, bh) * 0.2
      return {
        d: `M${f(r)} 0H${f(w - r)}Q${f(w)} 0 ${f(w)} ${f(r)}V${f(bh - r)}Q${f(w)} ${f(bh)} ${f(w - r)} ${f(bh)}H${f(w * 0.42)}L${f(w * 0.2)} ${f(h)}L${f(w * 0.25)} ${f(bh)}H${f(r)}Q0 ${f(bh)} 0 ${f(bh - r)}V${f(r)}Q0 0 ${f(r)} 0Z`,
      }
    }
    case 'arrow': {
      const t = (el.inner ?? 45) / 100
      const head = Math.min(w * 0.45, h)
      return { d: poly([[0, h * (0.5 - t / 2)], [w - head, h * (0.5 - t / 2)], [w - head, 0], [w, h / 2], [w - head, h], [w - head, h * (0.5 + t / 2)], [0, h * (0.5 + t / 2)]]) }
    }
    case 'cross': {
      const tx = w * (inner * 0.7)
      const ty = h * (inner * 0.7)
      const x0 = (w - tx) / 2
      const y0 = (h - ty) / 2
      return { d: poly([[x0, 0], [x0 + tx, 0], [x0 + tx, y0], [w, y0], [w, y0 + ty], [x0 + tx, y0 + ty], [x0 + tx, h], [x0, h], [x0, y0 + ty], [0, y0 + ty], [0, y0], [x0, y0]]) }
    }
    case 'ring':
      return { d: `${ellipsePath(w / 2, h / 2, w / 2, h / 2)}${ellipsePath(w / 2, h / 2, (w / 2) * inner, (h / 2) * inner, true)}`, evenOdd: true }
    case 'parallelogram':
      return { d: poly([[w * 0.25, 0], [w, 0], [w * 0.75, h], [0, h]]) }
    case 'banner':
      return { d: poly([[0, 0], [w, 0], [w - h * 0.35, h / 2], [w, h], [0, h], [h * 0.35, h / 2]]) }
    default:
      return { d: poly([[0, 0], [w, 0], [w, h], [0, h]]) }
  }
}

// ── 패스(펜·붓) ──
// 점은 요소 상자 기준 0~1 비율: { x, y, ix, iy, ox, oy } (ix·iy = 들어오는 손잡이, ox·oy = 나가는 손잡이, 없으면 꺾인 점)
export function pathD(pts, closed, w, h) {
  if (!pts?.length) return ''
  const X = (v) => f(v * w)
  const Y = (v) => f(v * h)
  let d = `M${X(pts[0].x)} ${Y(pts[0].y)}`
  const seg = (a, b) => {
    const c1x = a.ox ?? a.x
    const c1y = a.oy ?? a.y
    const c2x = b.ix ?? b.x
    const c2y = b.iy ?? b.y
    if (c1x === a.x && c1y === a.y && c2x === b.x && c2y === b.y) return `L${X(b.x)} ${Y(b.y)}`
    return `C${X(c1x)} ${Y(c1y)} ${X(c2x)} ${Y(c2y)} ${X(b.x)} ${Y(b.y)}`
  }
  for (let i = 1; i < pts.length; i++) d += seg(pts[i - 1], pts[i])
  if (closed && pts.length > 2) d += `${seg(pts.at(-1), pts[0])}Z`
  return d
}

// 문서 좌표(px)의 점들 → 상자(x,y,w,h)와 0~1 비율 점
export function fitPath(absPts, minSize = 4) {
  const xs = []
  const ys = []
  for (const p of absPts) {
    xs.push(p.x, p.ix ?? p.x, p.ox ?? p.x)
    ys.push(p.y, p.iy ?? p.y, p.oy ?? p.y)
  }
  let x0 = Math.min(...xs)
  let x1 = Math.max(...xs)
  let y0 = Math.min(...ys)
  let y1 = Math.max(...ys)
  if (x1 - x0 < minSize) {
    const c = (x0 + x1) / 2
    x0 = c - minSize / 2
    x1 = c + minSize / 2
  }
  if (y1 - y0 < minSize) {
    const c = (y0 + y1) / 2
    y0 = c - minSize / 2
    y1 = c + minSize / 2
  }
  const w = x1 - x0
  const h = y1 - y0
  const nx = (v) => (v - x0) / w
  const ny = (v) => (v - y0) / h
  const pts = absPts.map((p) => {
    const q = { x: nx(p.x), y: ny(p.y) }
    if (p.ix !== undefined && p.ix !== null) Object.assign(q, { ix: nx(p.ix), iy: ny(p.iy) })
    if (p.ox !== undefined && p.ox !== null) Object.assign(q, { ox: nx(p.ox), oy: ny(p.oy) })
    return q
  })
  return { x: x0, y: y0, w, h, pts }
}

// 점 index 뒤의 선 한가운데에 점 하나를 끼운다(모양은 그대로, 곡선은 드 카스텔조로 나눔).
export function insertPoint(pts, index) {
  const a = pts[index]
  const bi = (index + 1) % pts.length
  const b = pts[bi]
  const mid = (p, q) => ({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 })
  const curved = a.ox !== undefined || b.ix !== undefined
  const c1 = { x: a.ox ?? a.x, y: a.oy ?? a.y }
  const c2 = { x: b.ix ?? b.x, y: b.iy ?? b.y }
  const [p01, p12, p23] = [mid(a, c1), mid(c1, c2), mid(c2, b)]
  const [l, r] = [mid(p01, p12), mid(p12, p23)]
  const m = mid(l, r)
  const out = pts.map((p, i) => {
    if (!curved) return p
    if (i === index) return { ...p, ox: p01.x, oy: p01.y }
    if (i === bi) return { ...p, ix: p23.x, iy: p23.y }
    return p
  })
  out.splice(index + 1, 0, curved ? { x: m.x, y: m.y, ix: l.x, iy: l.y, ox: r.x, oy: r.y } : mid(a, b))
  return out
}
// 그 선의 한가운데 자리(점 끼우기 손잡이를 둘 곳)
export function segmentMid(pts, index) {
  const p = insertPoint(pts, index)[index + 1]
  return { x: p.x, y: p.y }
}

// 붓으로 그린 점을 줄이고(Ramer–Douglas–Peucker) 부드러운 곡선 손잡이(Catmull-Rom)를 붙인다.
function simplify(points, eps) {
  if (points.length < 3) return points
  const [a, b] = [points[0], points.at(-1)]
  let max = 0
  let index = 0
  const dx = b.x - a.x
  const dy = b.y - a.y
  const len = Math.hypot(dx, dy) || 1
  for (let i = 1; i < points.length - 1; i++) {
    const d = Math.abs(dy * points[i].x - dx * points[i].y + b.x * a.y - b.y * a.x) / len
    if (d > max) {
      max = d
      index = i
    }
  }
  if (max <= eps) return [a, b]
  return [...simplify(points.slice(0, index + 1), eps).slice(0, -1), ...simplify(points.slice(index), eps)]
}

export function smoothStroke(raw, eps = 1.5, tension = 0.5) {
  const pts = simplify(raw, eps)
  if (pts.length < 3) return pts.map((p) => ({ x: p.x, y: p.y }))
  return pts.map((p, i) => {
    const prev = pts[i - 1] ?? p
    const next = pts[i + 1] ?? p
    const tx = ((next.x - prev.x) * tension) / 3
    const ty = ((next.y - prev.y) * tension) / 3
    const q = { x: p.x, y: p.y }
    if (i > 0) Object.assign(q, { ix: p.x - tx, iy: p.y - ty })
    if (i < pts.length - 1) Object.assign(q, { ox: p.x + tx, oy: p.y + ty })
    return q
  })
}

// 이미지 마스크(모양 자르기). SVG를 data URL로 만들어 mask-image에 쓴다(크기에 맞춰 늘어남).
export const MASKS = [
  ['none', '없음'],
  ['rounded', '둥근 사각'],
  ['circle', '원'],
  ['triangle', '삼각형'],
  ['diamond', '마름모'],
  ['hexagon', '육각형'],
  ['star', '별'],
  ['heart', '하트'],
  ['blob', '물방울'],
  ['arch', '아치'],
]
export function maskUrl(kind) {
  let d
  if (kind === 'circle') d = ellipsePath(50, 50, 50, 50)
  else if (kind === 'triangle') d = shapePath({ kind: 'triangle' }, 100, 100).d
  else if (kind === 'diamond') d = shapePath({ kind: 'diamond' }, 100, 100).d
  else if (kind === 'hexagon') d = shapePath({ kind: 'polygon', sides: 6 }, 100, 100).d
  else if (kind === 'star') d = shapePath({ kind: 'star', points: 5, inner: 48 }, 100, 100).d
  else if (kind === 'heart') d = shapePath({ kind: 'heart' }, 100, 100).d
  else if (kind === 'blob') d = 'M52 2C74 2 98 16 98 44C98 70 84 98 54 98C24 98 2 82 2 54C2 26 28 2 52 2Z'
  else if (kind === 'arch') d = 'M0 100V50A50 50 0 0 1 100 50V100Z'
  else return null
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${d}"/></svg>`
  return `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}")`
}
