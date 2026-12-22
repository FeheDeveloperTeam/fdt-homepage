import { useMemo } from 'react'
import { Events, OffWhy, Platforms } from './parts'
import { dayClass, seeded } from './util'
import './nature.css'

// 계절·자연 템플릿(사계절 · 바다 · 숲과 이슬)이 같이 쓰는 일정 칸과, 화면 전체에 까는 그림(backdrop).
// SVG 안에 그라데이션(url(#id))은 쓰지 않는다 — PNG로 저장할 때 참조가 끊겨 검게 나온다. 넓은 그라데이션은 CSS 배경(div),
// 작은 음영은 모양을 겹쳐 칠한다.
// 그림은 실제 사물 모양을 SVG로 직접 그린다(벚꽃잎은 끝이 갈라진 다섯 장, 단풍은 다섯 갈래, 이슬은 빛이 아래쪽에 모이는 물방울).
// 빛 번짐·유리 효과 같은 흔한 장식은 쓰지 않는다. 위치는 seeded 난수라 늘 같은 모양으로 그려진다.

const r1 = (n) => Math.round(n * 10) / 10

// ───────────────────────── 일정 칸 ─────────────────────────

// 카드 위에 얹는 작은 계절 소품(꽃잎·눈·나뭇잎). 글자를 가리지 않게 카드 위 가장자리에만 두고, 카드에 그림자를 떨어뜨려 놓여 있게 한다.
// (예전의 카드 위 이슬 방울은 스티커처럼 떠 보여 뺐다 — 이슬은 잎 위에만 맺힌다.)
function Perch({ kind, index }) {
  const rand = seeded(index * 977 + kind.length * 31)
  if (kind === 'season-winter') {
    return (
      <svg className="nt-snowcap" viewBox="0 0 400 24" preserveAspectRatio="none" aria-hidden="true">
        <path d={`M0 24V12C18 ${4 + rand() * 4} 40 ${3 + rand() * 3} 70 8S120 ${2 + rand() * 3} 160 7 230 ${1 + rand() * 4} 280 8 350 ${2 + rand() * 4} 400 10V24Z`} />
      </svg>
    )
  }
  if (kind === 'season-spring' && index % 3 !== 0) {
    return (
      <svg className="nt-perch-petal" viewBox="-20 -24 40 30" aria-hidden="true" style={{ left: `${62 + rand() * 30}%`, transform: `rotate(${r1(rand() * 80 - 40)}deg)` }}>
        <path d="M0 4C-12-3-11-16-3-21L0-17 3-21C11-16 12-3 0 4Z" />
      </svg>
    )
  }
  if (kind === 'season-autumn' && (index === 1 || index === 4)) {
    return (
      <svg className="nt-perch-leaf" viewBox="-1.1 -1.1 2.2 2.6" aria-hidden="true" style={{ transform: `rotate(${index === 1 ? 24 : -32}deg)` }}>
        <path d={index === 1 ? MAPLE : GINKGO} className={index === 1 ? 'is-maple' : 'is-ginkgo'} />
      </svg>
    )
  }
  return null
}

export default function Nature({ state, view, tpl, framed }) {
  const kind = `${tpl.layout}-${tpl.palette}`
  return (
    <div className={`st-layer nt-wrap${framed ? ' is-framed' : ''}`}>
      <header className="nt-head">
        <div className="nt-titles">
          <div className="nt-range">
            {view.range}
            {state.timezone && <span>{state.timezone}</span>}
          </div>
          <div className="nt-headline st-headline">{state.title}</div>
        </div>
        <div className="nt-who">
          <b className="nt-name st-name">{state.name}</b>
          {state.handle && <span className="nt-handle">{state.handle}</span>}
        </div>
      </header>

      <div className="nt-sheet">
      <ol className="nt-days st-days">
        {view.days.map((day) => (
          <li key={day.key} className={dayClass('nt', day)}>
            <Perch kind={kind} index={day.index} />
            <div className="nt-date">
              <b>{day.dowKo}</b>
              {state.showDates && <span>{day.md}</span>}
            </div>
            <div className="nt-body">
              {day.off ? (
                <>
                  <p className="nt-off">{state.offLabel}</p>
                  <OffWhy day={day} p="nt" />
                </>
              ) : day.empty ? (
                <p className="nt-off">미정</p>
              ) : (
                <Events day={day} p="nt" />
              )}
            </div>
          </li>
        ))}
      </ol>

      {(state.notice || view.platforms.length > 0) && (
        <footer className="nt-foot">
          {state.notice && <p className="nt-notice">{state.notice}</p>}
          <Platforms view={view} p="nt" />
        </footer>
      )}
      </div>
    </div>
  )
}

// ───────────────────────── 그림 부품 ─────────────────────────

// 단풍잎(가운데 아래 0,0.42가 잎자루 자리, 위 끝 0,-1). 넓은 다섯 갈래에 갈래마다 톱니가 둘씩.
const MAPLE = 'M0 0.42L0.1 0.5L0.36 0.4L0.66 0.56L0.6 0.32L0.94 0.16L0.8 0.05L1.02 -0.24L0.74 -0.21L0.8 -0.44L0.54 -0.31L0.4 -0.3L0.42 -0.6L0.25 -0.56L0 -1.02L-0.25 -0.56L-0.42 -0.6L-0.4 -0.3L-0.54 -0.31L-0.8 -0.44L-0.74 -0.21L-1.02 -0.24L-0.8 0.05L-0.94 0.16L-0.6 0.32L-0.66 0.56L-0.36 0.4L-0.1 0.5Z'

// 은행잎: 부채꼴에 가운데가 살짝 갈라진 모양, 아래로 짧은 꼭지
const GINKGO = 'M0 0.95L0.03 0.2C0.5 0.1 0.95-0.35 0.9-0.8 0.55-0.98 0.2-0.95 0.06-0.82L0-0.62-0.06-0.82C-0.2-0.95-0.55-0.98-0.9-0.8-0.95-0.35-0.5 0.1-0.03 0.2Z'

// 끝이 갈라진 벚꽃잎(가운데에서 위로 길이 L, 폭 W)
const petal = (L, W) =>
  `M0 0C${r1(-W)} ${r1(-L * 0.35)} ${r1(-W * 0.8)} ${r1(-L * 0.95)} ${r1(-W * 0.2)} ${r1(-L)}L0 ${r1(-L * 0.84)} ${r1(W * 0.2)} ${r1(-L)}C${r1(W * 0.8)} ${r1(-L * 0.95)} ${r1(W)} ${r1(-L * 0.35)} 0 0Z`

// 길쭉한 잎(밑동 0,0에서 +x 방향으로 길이 L, 폭 W)
const leaf = (L, W) =>
  `M0 0C${r1(L * 0.22)} ${r1(-W)} ${r1(L * 0.7)} ${r1(-W * 0.95)} ${r1(L)} 0C${r1(L * 0.7)} ${r1(W * 0.95)} ${r1(L * 0.22)} ${r1(W)} 0 0Z`

// 흩날리는 꽃잎·낙엽이 제목 줄 글자 뒤에 오지 않게: 위쪽 22%는 캐릭터 칸(또는 오른쪽 귀퉁이) 안에만 둔다.
function clearOfTitle({ w, h, side, col }) {
  return (p) => {
    if (p.y > h * 0.22) return true
    if (side === 'left') return p.x < col * 0.92
    if (side === 'right') return p.x > w - col * 0.92
    if (side === 'top') return p.y < h * 0.3
    return p.x > w - Math.min(w * 0.2, 300)
  }
}

function bez(p, t) {
  const u = 1 - t
  return [
    u * u * u * p[0][0] + 3 * u * u * t * p[1][0] + 3 * u * t * t * p[2][0] + t * t * t * p[3][0],
    u * u * u * p[0][1] + 3 * u * u * t * p[1][1] + 3 * u * t * t * p[2][1] + t * t * t * p[3][1],
  ]
}
const curve = (p) => `M${r1(p[0][0])} ${r1(p[0][1])}C${p.slice(1).map((q) => `${r1(q[0])} ${r1(q[1])}`).join(' ')}`

// 그림을 둘 귀퉁이. 자캐 화면이면 캐릭터 칸 위(머리 위 이름 뒤), 아니면 오른쪽 위 작은 귀퉁이
// (일정 칸 머리의 이름 블록이 그만큼 비켜 선다 — nature.css의 .nt-wrap:not(.is-framed)).
function cornerOf({ w, side, col }) {
  if (side === 'left') return { x: 0, dir: 1, span: col }
  if (side === 'right') return { x: w, dir: -1, span: col }
  if (side === 'top') return { x: 0, dir: 1, span: w * 0.62 }
  return { x: w, dir: -1, span: Math.min(w * 0.2, 300) }
}

// 캐릭터 칸 아래 바깥 귀퉁이(캐릭터 옆으로 살짝 보이는 자리). 가로로 나눈 자캐 화면에서만.
function footOf({ w, h, side }) {
  if (side === 'left') return { x: 0, y: h, dir: 1 }
  if (side === 'right') return { x: w, y: h, dir: -1 }
  return null
}

// 물방울 하나(잎 위 이슬). 빛이 위 왼쪽에서 들어와 아래쪽 안이 밝아지고 가장자리가 어둡다. 그림자는 오른쪽 아래로.
function Drop({ x, y, r }) {
  return (
    <g transform={`translate(${r1(x)} ${r1(y)})`}>
      <ellipse className="bd-drop-shadow" cx={r1(r * 0.28)} cy={r1(r * 0.42)} rx={r1(r * 1.02)} ry={r1(r * 0.82)} />
      <ellipse className="bd-drop-rim" cx="0" cy="0" rx={r1(r * 1.04)} ry={r1(r * 0.94)} />
      <ellipse className="bd-drop-body" cx="0" cy={r1(r * 0.06)} rx={r1(r * 0.86)} ry={r1(r * 0.76)} />
      <ellipse className="bd-drop-glow" cx="0" cy={r1(r * 0.42)} rx={r1(r * 0.6)} ry={r1(r * 0.34)} />
      <ellipse className="bd-drop-hi" cx={r1(-r * 0.36)} cy={r1(-r * 0.4)} rx={r1(r * 0.24)} ry={r1(r * 0.16)} transform={`rotate(-30 ${r1(-r * 0.36)} ${r1(-r * 0.4)})`} />
    </g>
  )
}

// ───────────────────────── 사계절 ─────────────────────────

function springArt({ w, h, side, col }) {
  const rand = seeded(11)
  const c = cornerOf({ w, side, col })
  // 가지는 위 가장자리를 따라 뻗고, 잔가지 하나가 바깥 가장자리를 따라 내려온다(머리 위 이름을 가리지 않게 귀퉁이를 두른다).
  const unit0 = Math.min(w, h) / 1080
  const L = c.span * 0.95
  const X = (dx) => c.x + c.dir * dx
  const main = [[X(-30), 34 * unit0], [X(L * 0.35), -6 * unit0], [X(L * 0.65), 34 * unit0], [X(L), 14 * unit0]]
  const drop = Math.min(h * 0.42, 420 * unit0)
  const twigs = [
    [bez(main, 0.12), [X(30 * unit0), drop * 0.35], [X(4 * unit0), drop * 0.65], [X(36 * unit0), drop]],
    [bez(main, 0.6), [X(L * 0.66), 60 * unit0], [X(L * 0.74), 70 * unit0], [X(L * 0.8), 64 * unit0]],
  ]
  const flowers = []
  const along = (p, ts, size) => ts.forEach((t) => {
    const [x, y] = bez(p, t)
    flowers.push({ x: x + (rand() - 0.5) * 30, y: y + (rand() - 0.5) * 26, s: size * (0.75 + rand() * 0.5), rot: rand() * 72, bud: rand() < 0.18 })
  })
  const unit = Math.min(w, h) / 1080
  along(main, [0.08, 0.2, 0.3, 0.45, 0.55, 0.68, 0.8, 0.92, 1], 34 * unit)
  along(twigs[0], [0.3, 0.5, 0.7, 0.86, 1], 30 * unit)
  along(twigs[1], [0.6, 1], 26 * unit)
  const fall = Array.from({ length: Math.round((w * h) / 62000) }, () => ({
    x: rand() * w,
    y: rand() * h,
    s: (9 + rand() * 12) * Math.max(unit, 0.8),
    rot: rand() * 360,
    o: 0.5 + rand() * 0.45,
  })).filter(clearOfTitle({ w, h, side, col }))
  return { main, twigs, flowers, fall, unit }
}

function SpringScene(props) {
  const art = useMemo(() => springArt(props), [props])
  const { w, h } = props
  return (
    <svg className="bd-svg" viewBox={`0 0 ${w} ${h}`} width={w} height={h}>
      {art.fall.map((f, i) => (
        <path key={`f${i}`} className="bd-fall" d={petal(f.s, f.s * 0.62)} opacity={r1(f.o)} transform={`translate(${r1(f.x)} ${r1(f.y)}) rotate(${r1(f.rot)})`} />
      ))}
      <path className="bd-branch" d={curve(art.main)} strokeWidth={r1(9 * art.unit + 3)} />
      {art.twigs.map((t, i) => (
        <path key={`t${i}`} className="bd-branch" d={curve(t)} strokeWidth={r1(5 * art.unit + 2)} />
      ))}
      {art.flowers.map((f, i) =>
        f.bud ? (
          <ellipse key={`b${i}`} className="bd-bud" cx={r1(f.x)} cy={r1(f.y)} rx={r1(f.s * 0.32)} ry={r1(f.s * 0.42)} transform={`rotate(${r1(f.rot)} ${r1(f.x)} ${r1(f.y)})`} />
        ) : (
          <g key={`b${i}`} transform={`translate(${r1(f.x)} ${r1(f.y)}) rotate(${r1(f.rot)})`}>
            {[0, 72, 144, 216, 288].map((a) => (
              <g key={a} transform={`rotate(${a})`}>
                <path className="bd-petal" d={petal(f.s, f.s * 0.6)} />
                <path className="bd-petal-base" d={petal(f.s * 0.42, f.s * 0.3)} />
              </g>
            ))}
            {[0, 60, 120, 180, 240, 300].map((a) => (
              <circle key={a} className="bd-stamen" cx={r1(Math.cos((a * Math.PI) / 180) * f.s * 0.22)} cy={r1(Math.sin((a * Math.PI) / 180) * f.s * 0.22)} r={r1(f.s * 0.05 + 0.6)} />
            ))}
            <circle className="bd-heart" r={r1(f.s * 0.12)} />
          </g>
        ),
      )}
    </svg>
  )
}

function summerArt({ w, h, side, col }) {
  const rand = seeded(23)
  const c = cornerOf({ w, side, col })
  const unit = Math.min(w, h) / 1080
  const foot = footOf({ w, h, side })
  // 바깥 위 귀퉁이에 큰 송이, 위 가장자리에서 반쯤 보이는 작은 송이, 캐릭터 칸 아래 바깥 귀퉁이에 송이 하나
  const big = Math.min(c.span * 0.3, 190 * unit + 30)
  const clusters = [
    { x: c.x + c.dir * big * 0.35, y: big * 0.25, R: big },
    { x: c.x + c.dir * c.span * 0.72, y: -big * 0.35, R: big * 0.62 },
    ...(foot ? [{ x: foot.x + foot.dir * 30 * unit, y: foot.y + 10 * unit, R: 150 * unit + 20 }] : []),
  ]
  const leaves = clusters.flatMap((cl) =>
    [0, 1, 2].map((k) => ({
      x: cl.x,
      y: cl.y,
      L: cl.R * (1.45 + rand() * 0.35),
      W: cl.R * 0.42,
      rot: (cl.y > h / 2 ? -150 : 30) + k * 55 + rand() * 20,
    })),
  )
  const florets = clusters.flatMap((cl) => {
    const n = Math.round(cl.R * 0.55)
    return Array.from({ length: n }, (_, i) => {
      const rr = cl.R * Math.sqrt((i + 0.5) / n)
      const a = i * 2.39996 + rand() * 0.3
      return { x: cl.x + Math.cos(a) * rr, y: cl.y + Math.sin(a) * rr * 0.92, s: cl.R * (0.2 + rand() * 0.07), rot: rand() * 90, tone: Math.floor(rand() * 3) }
    })
  })
  return { leaves, florets }
}

function SummerScene(props) {
  const art = useMemo(() => summerArt(props), [props])
  const { w, h } = props
  const pet = (s) => `M0 0C${r1(s * 0.55)} ${r1(-s * 0.15)} ${r1(s * 0.55)} ${r1(-s * 0.85)} 0 ${r1(-s)}C${r1(-s * 0.55)} ${r1(-s * 0.85)} ${r1(-s * 0.55)} ${r1(-s * 0.15)} 0 0Z`
  return (
    <svg className="bd-svg" viewBox={`0 0 ${w} ${h}`} width={w} height={h}>
      {art.leaves.map((l, i) => (
        <g key={`l${i}`} transform={`translate(${r1(l.x)} ${r1(l.y)}) rotate(${r1(l.rot)})`}>
          <path className="bd-leaf" d={leaf(l.L, l.W)} />
          <path className="bd-vein" d={`M0 0L${r1(l.L * 0.96)} 0`} />
        </g>
      ))}
      {art.florets.map((f, i) => (
        <g key={`h${i}`} className={`bd-floret t${f.tone}`} transform={`translate(${r1(f.x)} ${r1(f.y)}) rotate(${r1(f.rot)})`}>
          {[0, 90, 180, 270].map((a) => (
            <path key={a} d={pet(f.s)} transform={`rotate(${a})`} />
          ))}
          <circle className="bd-eye" r={r1(f.s * 0.12)} />
        </g>
      ))}
    </svg>
  )
}

function autumnArt({ w, h, side, col }) {
  const rand = seeded(37)
  const c = cornerOf({ w, side, col })
  const unit = Math.min(w, h) / 1080
  // 귀퉁이 가지에 달린 단풍 몇 장
  const L = c.span * 0.92
  const X = (dx) => c.x + c.dir * dx
  const twig = [[X(-20), 16 * unit], [X(L * 0.35), -4 * unit], [X(L * 0.7), 26 * unit], [X(L), 10 * unit]]
  const hang = [0.06, 0.2, 0.36, 0.52, 0.7, 0.86, 1].map((t, i) => {
    const [x, y] = bez(twig, t)
    // 바깥 귀퉁이 쪽은 크게, 안쪽으로 갈수록 작게
    return { x, y: y + 4, s: (52 - t * 18 + rand() * 14) * unit + 8, rot: 180 + (rand() - 0.5) * 70, tone: i % 3 }
  })
  const fall = Array.from({ length: Math.round((w * h) / 150000) + 4 }, (_, i) => ({
    x: rand() * w,
    y: rand() * h,
    s: (24 + rand() * 26) * Math.max(unit, 0.8),
    rot: rand() * 360,
    ginkgo: i % 3 === 2,
    tone: Math.floor(rand() * 3),
  })).filter(clearOfTitle({ w, h, side, col }))
  return { twig, hang, fall }
}

function AutumnScene(props) {
  const art = useMemo(() => autumnArt(props), [props])
  const { w, h } = props
  const leafEl = (l, key) => (
    <g key={key} transform={`translate(${r1(l.x)} ${r1(l.y)}) rotate(${r1(l.rot)}) scale(${r1(l.s)})`}>
      <path className={l.ginkgo ? 'bd-ginkgo' : `bd-maple t${l.tone}`} d={l.ginkgo ? GINKGO : MAPLE} />
      {!l.ginkgo && <path className="bd-maple-vein" d="M0 0.95L0 0.3L0-0.9M0 0.3L0.9-0.2M0 0.3L-0.9-0.2M0 0.3L0.58 0.5M0 0.3L-0.58 0.5" />}
    </g>
  )
  return (
    <svg className="bd-svg" viewBox={`0 0 ${w} ${h}`} width={w} height={h}>
      {art.fall.map((l, i) => leafEl(l, `f${i}`))}
      <path className="bd-branch" d={curve(art.twig)} strokeWidth="7" />
      {art.hang.map((l, i) => leafEl(l, `h${i}`))}
    </svg>
  )
}

function winterArt({ w, h, side, col }) {
  const rand = seeded(53)
  const unit = Math.min(w, h) / 1080
  const c = cornerOf({ w, side, col })
  const dots = Array.from({ length: Math.round((w * h) / 26000) }, () => ({ x: rand() * w, y: rand() * h, r: (1.5 + rand() * rand() * 6) * Math.max(unit, 0.8), o: 0.35 + rand() * 0.6 }))
  const flakes = Array.from({ length: 7 }, () => ({ x: rand() * w, y: rand() * h, s: (16 + rand() * 22) * Math.max(unit, 0.8), rot: rand() * 60 }))
  // 눈 쌓인 바닥: 낮은 언덕 두 겹
  const g = h - 26 * unit
  const hill = (lift, seed) => {
    const rr = seeded(seed)
    const pts = Array.from({ length: 7 }, (_, i) => [(w * i) / 6, g - lift - rr() * 22 * unit])
    let d = `M0 ${h}L0 ${r1(pts[0][1])}`
    for (let i = 1; i < pts.length; i += 1) {
      const [px, py] = pts[i - 1]
      const [x, y] = pts[i]
      d += `C${r1(px + (x - px) / 2)} ${r1(py)} ${r1(px + (x - px) / 2)} ${r1(y)} ${r1(x)} ${r1(y)}`
    }
    return `${d}L${w} ${h}Z`
  }
  // 초승달: 캐릭터 칸 바깥쪽 위
  const moon = { x: c.x + c.dir * Math.min(c.span * 0.82, c.span - 60 * unit), y: 120 * unit + (side === 'top' ? 20 : 0), r: 46 * unit + 8 }
  return { dots, flakes, back: hill(22 * unit, 5), front: hill(0, 9), moon }
}

function WinterScene(props) {
  const art = useMemo(() => winterArt(props), [props])
  const { w, h } = props
  const m = art.moon
  return (
    <svg className="bd-svg" viewBox={`0 0 ${w} ${h}`} width={w} height={h}>
      <path className="bd-moon" d={`M${r1(m.x)} ${r1(m.y - m.r)}A${r1(m.r)} ${r1(m.r)} 0 1 0 ${r1(m.x)} ${r1(m.y + m.r)}A${r1(m.r * 0.78)} ${r1(m.r * 0.78)} 0 1 1 ${r1(m.x)} ${r1(m.y - m.r)}Z`} transform={`rotate(-28 ${r1(m.x)} ${r1(m.y)})`} />
      {art.dots.map((d, i) => (
        <circle key={`d${i}`} className="bd-snow" cx={r1(d.x)} cy={r1(d.y)} r={r1(d.r)} opacity={r1(d.o)} />
      ))}
      {art.flakes.map((f, i) => (
        <g key={`k${i}`} className="bd-flake" transform={`translate(${r1(f.x)} ${r1(f.y)}) rotate(${r1(f.rot)}) scale(${r1(f.s / 10)})`}>
          {[0, 60, 120].map((a) => (
            <path key={a} transform={`rotate(${a})`} d="M0-10V10M0-6.5L-2.6-9M0-6.5L2.6-9M0 6.5L-2.6 9M0 6.5L2.6 9M0-3L-1.6-4.6M0-3L1.6-4.6M0 3L-1.6 4.6M0 3L1.6 4.6" />
          ))}
        </g>
      ))}
      <path className="bd-ground-back" d={art.back} />
      <path className="bd-ground" d={art.front} />
    </svg>
  )
}

export function SeasonBackdrop(props) {
  const { palette, w, h, side, col } = props
  const geo = useMemo(() => ({ w, h, side, col }), [w, h, side, col])
  return (
    <div className="st-backdrop" aria-hidden="true">
      <Ambient kind={`season-${palette}`} geo={geo} />
      {palette === 'spring' && <SpringScene {...geo} />}
      {palette === 'summer' && <SummerScene {...geo} />}
      {palette === 'autumn' && <AutumnScene {...geo} />}
      {palette === 'winter' && <WinterScene {...geo} />}
    </div>
  )
}

// ───────────────────────── 바다 ─────────────────────────

// 수평선 높이(노을·밤바다)
const horizonOf = ({ h, side }) => (side === 'top' ? 560 : h * 0.4)

function seaDayArt({ w, h, side, col }) {
  const rand = seeded(71)
  const unit = Math.min(w, h) / 1080
  // 물속 빛 그물: 두 방향으로 흔들리는 선을 엇갈려 그린다
  const lines = []
  const gap = 78 * Math.max(unit, 0.75)
  for (let fam = 0; fam < 2; fam += 1) {
    const span = fam ? w : h
    const len = fam ? h : w
    for (let k = -1; k * gap < span + gap; k += 1) {
      const p1 = rand() * 6
      const p2 = rand() * 6
      const base = k * gap + rand() * gap * 0.4
      let d = ''
      const f1 = 52 + rand() * 18
      for (let s = 0; s <= len + 30; s += 16) {
        const off = base + Math.sin(s / f1 + p1) * gap * 0.3 + Math.sin(s / 29 + p2) * gap * 0.07
        const [x, y] = fam ? [off, s] : [s, off]
        d += `${d ? 'L' : 'M'}${r1(x)} ${r1(y)}`
      }
      lines.push({ d, wdt: r1((2 + rand() * 3.5) * Math.max(unit, 0.8)), o: r1(0.14 + rand() * 0.16) })
    }
  }
  // 모래사장: 캐릭터 칸 아래(자캐 화면) 또는 왼쪽 아래 귀퉁이
  const beside = side === 'left' || side === 'right'
  const sandW = beside ? col + 160 * unit : Math.min(w * 0.34, 560)
  const sandTop = h - (beside ? 230 : 150) * unit
  const edge = []
  const n = 9
  for (let i = 0; i <= n; i += 1) {
    const t = i / n
    const x = side === 'right' ? w - t * sandW : t * sandW
    edge.push([x, sandTop + t * t * 160 * unit + Math.sin(t * 9 + 1) * 10 * unit])
  }
  return { lines, edge }
}

function shore(edge, h, lift = 0) {
  let d = `M${r1(edge[0][0])} ${r1(edge[0][1] - lift)}`
  for (let i = 1; i < edge.length; i += 1) {
    const [px, py] = edge[i - 1]
    const [x, y] = edge[i]
    d += `Q${r1(px)} ${r1(py - lift)} ${r1((px + x) / 2)} ${r1((py + y) / 2 - lift)}`
  }
  const last = edge[edge.length - 1]
  return { open: `${d}L${r1(last[0])} ${r1(last[1] - lift)}`, closed: `${d}L${r1(last[0])} ${r1(last[1] - lift)}L${r1(last[0])} ${h + 10}L${r1(edge[0][0])} ${h + 10}Z` }
}

function SeaDay(props) {
  const art = useMemo(() => seaDayArt(props), [props])
  const { w, h } = props
  const sand = shore(art.edge, h)
  const wet = shore(art.edge, h, -26)
  const foam = shore(art.edge, h, 6)
  const foam2 = shore(art.edge, h, 34)
  return (
    <>
      <div className="bd-water" />
      <svg className="bd-svg" viewBox={`0 0 ${w} ${h}`} width={w} height={h}>
      {art.lines.map((l, i) => (
        <path key={i} className="bd-caustic" d={l.d} strokeWidth={l.wdt} opacity={l.o} />
      ))}
      <path className="bd-foam" d={foam2.open} strokeWidth="5" opacity="0.5" />
      <path className="bd-wet" d={sand.closed} />
      <path className="bd-sand" d={wet.closed} />
      <path className="bd-foam" d={foam.open} strokeWidth="7" />
      </svg>
    </>
  )
}

function seaSkyArt({ w, h, side, col }, night) {
  const rand = seeded(night ? 97 : 83)
  const unit = Math.min(w, h) / 1080
  const hz = horizonOf({ h, side })
  const c = cornerOf({ w, side, col })
  // 해·달은 캐릭터 칸 위쪽(자캐 화면) 또는 오른쪽
  const cx = side === 'top' ? w * 0.78 : side ? c.x + c.dir * c.span * 0.5 : w * 0.76
  // 밤바다의 달은 자캐 화면이면 머리 뒤에 크게(머리를 두른 둥근 빛처럼), 아니면 하늘 오른쪽에
  const R = night ? (side ? 150 : 60) * unit + 10 : 96 * unit + 10
  const cy = night ? (side ? 340 * unit : Math.min(hz * 0.42, 210 * unit + 40)) : hz - R * 0.35
  const strokes = []
  for (let y = hz + 10; y < h; y += 9 + rand() * 7) {
    const depth = (y - hz) / (h - hz)
    const spread = R * (0.8 + depth * 2.2)
    const n = 1 + Math.floor(rand() * 3)
    for (let k = 0; k < n; k += 1) {
      const mid = cx + (rand() - 0.5) * spread * 1.6
      const len = (14 + rand() * 60) * unit * (1 - depth * 0.35) + 6
      strokes.push({ x1: mid - len / 2, x2: mid + len / 2, y, o: r1((0.85 - depth * 0.65) * (0.6 + rand() * 0.4) * 100) / 100, wdt: r1((2 + rand() * 3) * Math.max(unit, 0.8)) })
    }
  }
  const ripples = Array.from({ length: Math.round(w / 40) }, () => {
    const y = hz + 20 + rand() * (h - hz)
    const x = rand() * w
    return { x, y, len: (20 + rand() * 50) * unit + 6 }
  })
  const stars = night ? Array.from({ length: Math.round((w * hz) / 16000) }, () => ({ x: rand() * w, y: rand() * hz * 0.92, r: r1(0.8 + rand() * rand() * 2.2), o: r1(0.3 + rand() * 0.6) })) : []
  return { hz, cx, cy, R, strokes, ripples, stars }
}

function SeaSky({ night, ...props }) {
  const art = useMemo(() => seaSkyArt(props, night), [props, night])
  const { w, h } = props
  return (
    <>
    <div className="bd-sky" style={{ height: r1(art.hz + 1) }} />
    <svg className="bd-svg" viewBox={`0 0 ${w} ${h}`} width={w} height={h}>
      {art.stars.map((s, i) => (
        <circle key={`s${i}`} className="bd-star" cx={r1(s.x)} cy={r1(s.y)} r={s.r} opacity={s.o} />
      ))}
      {night ? (
        <g>
          <circle className="bd-sun" cx={r1(art.cx)} cy={r1(art.cy)} r={r1(art.R)} />
          <circle className="bd-crater" cx={r1(art.cx - art.R * 0.3)} cy={r1(art.cy - art.R * 0.18)} r={r1(art.R * 0.2)} />
          <circle className="bd-crater" cx={r1(art.cx + art.R * 0.28)} cy={r1(art.cy + art.R * 0.3)} r={r1(art.R * 0.13)} />
          <circle className="bd-crater" cx={r1(art.cx + art.R * 0.12)} cy={r1(art.cy - art.R * 0.42)} r={r1(art.R * 0.09)} />
        </g>
      ) : (
        <circle className="bd-sun" cx={r1(art.cx)} cy={r1(art.cy)} r={r1(art.R)} />
      )}
    </svg>
    <div className="bd-sea" style={{ top: r1(art.hz), height: r1(h - art.hz) }} />
    <svg className="bd-svg" viewBox={`0 0 ${w} ${h}`} width={w} height={h}>
      <path className="bd-horizon" d={`M0 ${r1(art.hz)}H${w}`} />
      {art.ripples.map((r, i) => (
        <path key={`r${i}`} className="bd-ripple" d={`M${r1(r.x)} ${r1(r.y)}h${r1(r.len)}`} />
      ))}
      {art.strokes.map((s, i) => (
        <path key={`g${i}`} className="bd-glint" d={`M${r1(s.x1)} ${r1(s.y)}H${r1(s.x2)}`} strokeWidth={s.wdt} opacity={s.o} />
      ))}
    </svg>
    </>
  )
}

export function SeaBackdrop(props) {
  const { palette, w, h, side, col } = props
  const geo = useMemo(() => ({ w, h, side, col }), [w, h, side, col])
  return (
    <div className="st-backdrop" aria-hidden="true">
      {palette === 'noon' ? <SeaDay {...geo} /> : <SeaSky {...geo} night={palette === 'night'} />}
      <Ambient kind={`sea-${palette}`} geo={geo} />
    </div>
  )
}

// ───────────────────────── 숲과 이슬 ─────────────────────────

function forestArt({ w, h, side, col }, palette) {
  const rand = seeded(palette === 'moss' ? 131 : 117)
  const unit = Math.min(w, h) / 1080
  const c = cornerOf({ w, side, col })
  // 귀퉁이를 두르는 잎: 위 가장자리를 따라 두 장, 바깥 가장자리를 따라 두 장(머리 위 이름은 가운데라 가리지 않는다).
  // 각도는 왼쪽 위 귀퉁이 기준(0 = 오른쪽, 90 = 아래). 오른쪽이면 좌우를 뒤집는다.
  const top = Math.min(c.span * 0.9, 560 * unit + 60)
  const sideLen = Math.min(h * 0.38, 420 * unit + 40)
  const flip = (a, dir) => (dir > 0 ? a : 180 - a)
  const foot = footOf({ w, h, side })
  const groups = [
    { x: c.x - c.dir * 24 * unit, y: -24 * unit, leaves: [[-3, top], [13, top * 0.78], [72, sideLen * 0.8], [87, sideLen]].map(([a, L]) => [flip(a, c.dir), L]) },
    ...(foot ? [{ x: foot.x - foot.dir * 24 * unit, y: h + 24 * unit, leaves: [[-86, sideLen * 0.9], [-70, sideLen * 0.7], [-10, sideLen * 0.75]].map(([a, L]) => [flip(a, foot.dir), L]) }] : []),
  ]
  const leaves = []
  const drops = []
  groups.forEach((g) => {
    for (let i = 0; i < g.leaves.length; i += 1) {
      const rot = g.leaves[i][0] + (rand() - 0.5) * 6
      const L = g.leaves[i][1] * (0.9 + rand() * 0.2)
      const W = L * (0.2 + rand() * 0.05)
      leaves.push({ x: g.x, y: g.y, rot, L, W, tone: i % 2 })
      // 잎 위 이슬 2~3개(잎 좌표 기준)
      const nd = 2 + Math.floor(rand() * 2)
      for (let k = 0; k < nd; k += 1) {
        const t = 0.35 + rand() * 0.5
        const a = (rot * Math.PI) / 180
        const along = L * t
        const across = (rand() - 0.5) * W * 0.9 * Math.sin(Math.PI * t)
        drops.push({ x: g.x + Math.cos(a) * along - Math.sin(a) * across, y: g.y + Math.sin(a) * along + Math.cos(a) * across, r: (5 + rand() * rand() * 13) * Math.max(unit, 0.8) })
      }
    }
  })
  return { leaves, drops }
}

function fogArt({ w, h }) {
  const rand = seeded(149)
  const unit = Math.min(w, h) / 1080
  const layers = [0, 1, 2].map((k) => {
    const base = h - (170 - k * 55) * unit
    const trees = []
    for (let x = -40; x < w + 60; x += (54 + rand() * 60) * unit * (1 + k * 0.25)) {
      const th = (150 + rand() * 170) * unit * (0.7 + k * 0.25)
      trees.push({ x, y: base - rand() * 30 * unit, th, tw: th * (0.34 + rand() * 0.08) })
    }
    return { k, base, trees }
  })
  return { layers, unit }
}

// 전나무 한 그루(아래 가운데 x,y, 높이 th, 폭 tw): 층층이 처진 가지
function pine(t) {
  const tiers = 5
  let d = `M${r1(t.x)} ${r1(t.y - t.th)}`
  const right = []
  const left = []
  for (let i = 1; i <= tiers; i += 1) {
    const yy = t.y - t.th + (t.th * 0.9 * i) / tiers
    const half = (t.tw / 2) * (i / tiers) * (0.82 + (i % 2) * 0.08)
    right.push(`L${r1(t.x + half)} ${r1(yy)}L${r1(t.x + half * 0.42)} ${r1(yy - t.th * 0.04)}`)
    left.unshift(`L${r1(t.x - half * 0.42)} ${r1(yy - t.th * 0.04)}L${r1(t.x - half)} ${r1(yy)}`)
  }
  d += right.join('')
  d += `L${r1(t.x + t.tw * 0.04)} ${r1(t.y + 400)}L${r1(t.x - t.tw * 0.04)} ${r1(t.y + 400)}`
  d += left.join('')
  return `${d}Z`
}

function ForestLeaves({ palette, ...props }) {
  const art = useMemo(() => forestArt(props, palette), [props, palette])
  const { w, h } = props
  return (
    <svg className="bd-svg" viewBox={`0 0 ${w} ${h}`} width={w} height={h}>
      {art.leaves.map((l, i) => (
        <g key={`l${i}`} transform={`translate(${r1(l.x)} ${r1(l.y)}) rotate(${r1(l.rot)})`}>
          {/* 잎 한 장을 두 빛깔로: 아래 반쪽은 짙게, 위 반쪽은 빛을 받아 밝게 */}
          <path className={`bd-leaf-dark t${l.tone}`} d={leaf(l.L, l.W)} />
          <path className={`bd-leaf-light t${l.tone}`} d={`M0 0C${r1(l.L * 0.22)} ${r1(-l.W)} ${r1(l.L * 0.7)} ${r1(-l.W * 0.95)} ${r1(l.L)} 0Z`} />
          <path className="bd-midrib" d={`M0 0Q${r1(l.L * 0.5)} ${r1(-l.W * 0.06)} ${r1(l.L * 0.97)} 0`} />
          {[0.22, 0.38, 0.54, 0.7].map((t) => (
            <path key={t} className="bd-veinlet" d={`M${r1(l.L * t)} 0Q${r1(l.L * (t + 0.08))} ${r1(-l.W * 0.35)} ${r1(l.L * (t + 0.16))} ${r1(-l.W * 0.62)}M${r1(l.L * t)} 0Q${r1(l.L * (t + 0.08))} ${r1(l.W * 0.35)} ${r1(l.L * (t + 0.16))} ${r1(l.W * 0.62)}`} />
          ))}
        </g>
      ))}
      {art.drops.map((d, i) => (
        <Drop key={`d${i}`} x={d.x} y={d.y} r={d.r} />
      ))}
    </svg>
  )
}

function FogForest(props) {
  const art = useMemo(() => fogArt(props), [props])
  const { w, h } = props
  // 먼 줄부터 나무 한 줄 → 그 위에 안개(아래로 갈수록 짙은 CSS 그라데이션) 순서로 쌓는다
  return art.layers.map((layer) => {
    const fogTop = layer.base - (layer.k < 2 ? 60 : 90) * art.unit
    return (
      <div key={layer.k} className="bd-fog-layer">
        <svg className="bd-svg" viewBox={`0 0 ${w} ${h}`} width={w} height={h} style={layer.k < 2 ? { filter: `blur(${r1((2 - layer.k) * 1.6 * art.unit + 0.4)}px)` } : undefined}>
          {layer.trees.map((t, i) => (
            <path key={i} className={`bd-pine k${layer.k}`} d={pine(t)} />
          ))}
        </svg>
        <div className="bd-fog" style={{ top: r1(fogTop), height: r1(h - fogTop) }} />
      </div>
    )
  })
}

export function ForestBackdrop(props) {
  const { palette, w, h, side, col } = props
  const geo = useMemo(() => ({ w, h, side, col }), [w, h, side, col])
  return (
    <div className="st-backdrop" aria-hidden="true">
      <Ambient kind={`forest-${palette}`} geo={geo} />
      {palette === 'fog' ? <FogForest {...geo} /> : <ForestLeaves {...geo} palette={palette} />}
    </div>
  )
}

// ───────────────────────── 빛과 깊이 ─────────────────────────
// 평면 그림을 화면에 「얹어 놓은」 느낌이 나지 않게, 사진처럼 앞뒤 깊이와 한 방향 빛을 둔다.
//  · 먼 곳(맨 뒤): 초점이 나간 옅은 덩어리(--far). 캐릭터와 일정 칸이 그 앞에 서 있는 것처럼 보인다.
//  · 빛: 그림이 모인 바깥 위 귀퉁이에서 들어온다. 바탕은 그쪽이 밝고(--light) 반대쪽 아래가 살짝 그늘진다(--shade).
//    카드 그림자도 같은 방향으로 떨어진다(nature.css의 --lx).
//  · 앞(맨 위, NatureFront): 위에 드리운 가지·잎의 그늘과 그 사이 햇빛 조각이 캐릭터와 일정 칸 위로 흐리게 지나가고,
//    캐릭터 발치 귀퉁이에는 렌즈 가까이 있어 초점이 나간 잎·꽃잎이 걸친다.
//    (입자 무늬(그레인)는 PNG가 압축되지 않아 파일이 서너 배로 커져 넣지 않는다.)
// 흐림은 div의 CSS filter: blur라 PNG 저장에도 그대로 나온다. 흐린 조각은 자기 크기만 한 div에 담아 계산을 줄인다.

const FX = {
  'season-spring': { dapple: 'blossom', near: 'petals', far: 'blob' },
  'season-summer': { dapple: 'leaf', near: 'hydrangea', far: 'blob' },
  'season-autumn': { dapple: 'maple', near: 'maple', far: 'blob' },
  'season-winter': { near: 'snow', far: 'lights' },
  'forest-morning': { dapple: 'leaf', near: 'leaf', far: 'leafy' },
  'forest-moss': { dapple: 'leaf', near: 'leaf', far: 'leafy' },
  'forest-fog': { near: 'fog' },
}

const unitOf = ({ w, h }) => Math.min(w, h) / 1080

function farArt(geo, style, seed) {
  const { w, h, side, col } = geo
  const rand = seeded(seed)
  const unit = unitOf(geo)
  const beside = side === 'left' || side === 'right'
  const n = style === 'lights' ? 30 : 15
  const blobs = Array.from({ length: n }, (_, i) => {
    // 절반은 캐릭터 칸 안(캐릭터 뒤가 깊어 보이게), 나머지는 화면 전체
    const x = i % 2 === 0 && beside ? (side === 'left' ? rand() * col : w - rand() * col) : rand() * w
    const r = style === 'lights' ? (5 + rand() * 15) * unit : (80 + rand() * 150) * unit
    return { x, y: rand() * h, rx: r * (style === 'leafy' ? 1.8 : 1), ry: r, rot: rand() * 180, o: r1(0.3 + rand() * 0.55) }
  })
  return { blobs, blur: r1((style === 'lights' ? 4 : 36) * unit + 1) }
}

function Ambient({ kind, geo }) {
  const fx = FX[kind] || {}
  const c = cornerOf(geo)
  const far = useMemo(() => (fx.far ? farArt(geo, fx.far, kind.length * 13 + 5) : null), [geo, fx.far, kind])
  const { w, h } = geo
  return (
    <>
      <div className="bd-light" style={{ background: `radial-gradient(135% 100% at ${c.dir > 0 ? 0 : 100}% 0%, var(--light), transparent 62%)` }} />
      <div className="bd-deep" style={{ background: `linear-gradient(to bottom ${c.dir > 0 ? 'right' : 'left'}, transparent 48%, var(--shade))` }} />
      {far && (
        <div className="bd-far" style={{ filter: `blur(${far.blur}px)` }}>
          <svg className="bd-svg" viewBox={`0 0 ${w} ${h}`} width={w} height={h}>
            {far.blobs.map((b, i) => (
              <ellipse key={i} className="bd-far-blob" cx={r1(b.x)} cy={r1(b.y)} rx={r1(b.rx)} ry={r1(b.ry)} opacity={b.o} transform={`rotate(${r1(b.rot)} ${r1(b.x)} ${r1(b.y)})`} />
            ))}
          </svg>
        </div>
      )}
    </>
  )
}

// 위에 드리운 가지·잎의 그늘(빛이 들어오는 귀퉁이에서 멀어질수록 드물게)과 그 사이 햇빛 조각
function dappleArt(geo, style, seed) {
  const { w, h, side } = geo
  const rand = seeded(seed)
  const unit = unitOf(geo)
  const c = cornerOf(geo)
  const RX = side === 'top' ? w : w * 0.86
  const RY = side === 'top' ? h * 0.4 : h * 0.62
  const shapes = []
  for (let i = 0; i < 160 && shapes.length < 24; i += 1) {
    const u = rand()
    const v = rand()
    const d = Math.hypot(u, v)
    if (d > 1 || rand() < d * 0.85) continue
    shapes.push({ x: c.x + c.dir * u * RX, y: v * RY, s: (55 + rand() * 105) * unit * (1 - d * 0.35), rot: rand() * 360 })
  }
  // 햇빛 조각은 캐릭터 칸에만(일정 카드 위에 떨어지면 얼룩처럼 보인다). 자캐 없이면 그림이 모인 귀퉁이 둘레에만.
  const beside = side === 'left' || side === 'right'
  const spanX = beside ? geo.col / RX : side === 'top' ? 1 : 0.22
  const spanY = side === 'top' ? 0.9 : beside ? 1 : 0.3
  const flecks = []
  for (let i = 0; i < 120 && flecks.length < 9; i += 1) {
    const u = rand() * spanX
    const v = rand() * spanY
    if (Math.hypot(u / spanX, v / spanY) > 1) continue
    const rx = (14 + rand() * 30) * unit
    flecks.push({ x: c.x + c.dir * u * RX, y: v * RY, rx, ry: rx * (0.5 + rand() * 0.2), rot: rand() * 40 - 20 })
  }
  return { shapes, flecks, blur: r1(9 * unit + 2), unit }
}

function DappleShape({ s, style }) {
  if (style === 'blossom') {
    return [0, 1, 2, 3].map((k) => <circle key={k} cx={r1(Math.cos(k * 1.7) * s.s * 0.26)} cy={r1(Math.sin(k * 1.7) * s.s * 0.22)} r={r1(s.s * 0.2)} />)
  }
  if (style === 'maple') return <path d={MAPLE} transform={`scale(${r1(s.s * 0.45)})`} />
  return <path d={leaf(r1(s.s * 1.6), r1(s.s * 0.38))} />
}

// 렌즈 가까이 있어 초점이 나간 것들(캐릭터 발치 귀퉁이, 자캐 없이면 그림이 모인 위 귀퉁이)
function anchorOf({ w, h, side }) {
  if (side === 'left') return { x: 0, y: h, ix: 1, iy: -1 }
  if (side === 'right') return { x: w, y: h, ix: -1, iy: -1 }
  if (side === 'top') return { x: 0, y: 0, ix: 1, iy: 1 }
  return { x: w, y: 0, ix: -1, iy: 1 }
}

function nearArt(geo, style, seed) {
  const { w, h, side, col } = geo
  const rand = seeded(seed)
  const a = anchorOf(geo)
  // 자캐 없이면 위 귀퉁이(이름 블록 옆)라 작게, 귀퉁이에 바짝 붙인다
  const tight = !side
  const u = unitOf(geo) * (tight ? 0.62 : 1)
  const reachK = tight ? 0.6 : 1
  const P = (dx, dy) => [a.x + a.ix * dx * reachK * u, a.y + a.iy * dy * reachK * u]
  const theta = (Math.atan2(a.iy * 0.9, a.ix) * 180) / Math.PI
  const items = []
  const add = (shape, [x, y], o) => items.push({ shape, x, y, rot: rand() * 360, ...o })
  if (style === 'leaf') {
    add('leaf', P(-30, -20), { rot: theta - 16, L: 430 * u, W: 100 * u, blur: 10 * u, tone: 0 })
    add('leaf', P(70, -36), { rot: theta + 24, L: 300 * u, W: 66 * u, blur: 4.5 * u, tone: 1, drop: 0.62 })
  } else if (style === 'petals') {
    ;[[70, 90, 108, 9], [190, 40, 86, 7.5], [40, 240, 96, 10], [280, 160, 44, 2.6], [140, 350, 38, 2.2], [360, 70, 34, 2]].forEach(([dx, dy, s, b]) => add('petal', P(dx, dy), { s: s * u, blur: b * u }))
  } else if (style === 'maple') {
    add('maple', P(80, 90), { s: 150 * u, blur: 9 * u, tone: 0 })
    add('ginkgo', P(240, 60), { s: 70 * u, blur: 3.2 * u })
    add('maple', P(110, 270), { s: 58 * u, blur: 2.4 * u, tone: 2 })
  } else if (style === 'hydrangea') {
    add('hleaf', P(-24, -24), { rot: theta - 10, L: 400 * u, W: 120 * u, blur: 10 * u })
    for (let i = 0; i < 10; i += 1) {
      const ang = i * 2.39996
      const rr = 115 * Math.sqrt((i + 0.5) / 10)
      add('floret', P(95 + Math.cos(ang) * rr, 95 + Math.sin(ang) * rr), { s: 48 * u, blur: 6.5 * u, tone: i % 3 })
    }
  } else if (style === 'snow') {
    const beside = side === 'left' || side === 'right'
    for (let i = 0; i < 11; i += 1) {
      const r = (7 + rand() * rand() * 26) * u
      const x = beside ? (side === 'left' ? rand() * col : w - rand() * col) : rand() * w
      const y = beside ? rand() * h : rand() < 0.5 ? rand() * h * 0.14 : h * (0.9 + rand() * 0.1)
      // 자캐 없이면 제목 줄을 피해 위쪽 눈송이는 오른쪽 귀퉁이에만
      const xx = !beside && y < h * 0.5 ? w * (0.82 + rand() * 0.18) : x
      add('snow', [xx, y], { r, blur: r * 0.5, o: r1(0.5 + rand() * 0.4) })
    }
  }
  return items
}

function NearItem({ it }) {
  // 그림 한 조각을 자기 크기만 한 상자에 담는다(흐림 여유 포함)
  const reach = it.L ?? (it.s ?? it.r) * 1.3
  const R = reach + it.blur * 3 + 4
  const t = `translate(${r1(R)} ${r1(R)}) rotate(${r1(it.rot)})`
  let body
  if (it.shape === 'leaf') {
    body = (
      <g transform={t}>
        <path className={`bd-leaf-dark t${it.tone}`} d={leaf(it.L, it.W)} />
        <path className={`bd-leaf-light t${it.tone}`} d={`M0 0C${r1(it.L * 0.22)} ${r1(-it.W)} ${r1(it.L * 0.7)} ${r1(-it.W * 0.95)} ${r1(it.L)} 0Z`} />
        <path className="bd-midrib" d={`M0 0Q${r1(it.L * 0.5)} ${r1(-it.W * 0.06)} ${r1(it.L * 0.97)} 0`} />
        {it.drop && <Drop x={it.L * it.drop} y={-it.W * 0.3} r={it.W * 0.2} />}
      </g>
    )
  } else if (it.shape === 'hleaf') {
    body = (
      <g transform={t}>
        <path className="bd-leaf" d={leaf(it.L, it.W)} />
        <path className="bd-vein" d={`M0 0L${r1(it.L * 0.96)} 0`} />
      </g>
    )
  } else if (it.shape === 'petal') {
    body = (
      <g transform={t}>
        <path className="bd-petal" d={petal(it.s, it.s * 0.62)} />
        <path className="bd-petal-base" d={petal(it.s * 0.45, it.s * 0.3)} />
      </g>
    )
  } else if (it.shape === 'maple' || it.shape === 'ginkgo') {
    body = (
      <g transform={`${t} scale(${r1(it.s)})`}>
        <path className={it.shape === 'ginkgo' ? 'bd-ginkgo' : `bd-maple t${it.tone}`} d={it.shape === 'ginkgo' ? GINKGO : MAPLE} />
        {it.shape === 'maple' && <path className="bd-maple-vein" d="M0 0.95L0 0.3L0-0.9M0 0.3L0.9-0.2M0 0.3L-0.9-0.2" />}
      </g>
    )
  } else if (it.shape === 'floret') {
    const s = it.s
    const pet = `M0 0C${r1(s * 0.55)} ${r1(-s * 0.15)} ${r1(s * 0.55)} ${r1(-s * 0.85)} 0 ${r1(-s)}C${r1(-s * 0.55)} ${r1(-s * 0.85)} ${r1(-s * 0.55)} ${r1(-s * 0.15)} 0 0Z`
    body = (
      <g className={`bd-floret t${it.tone}`} transform={t}>
        {[0, 90, 180, 270].map((ang) => <path key={ang} d={pet} transform={`rotate(${ang})`} />)}
      </g>
    )
  } else {
    body = <circle className="bd-snow" cx={r1(R)} cy={r1(R)} r={r1(it.r)} />
  }
  return (
    <div className="fx-near" style={{ left: r1(it.x - R), top: r1(it.y - R), width: r1(R * 2), height: r1(R * 2), filter: `blur(${r1(it.blur)}px)`, opacity: it.o }}>
      <svg viewBox={`0 0 ${r1(R * 2)} ${r1(R * 2)}`} width={r1(R * 2)} height={r1(R * 2)}>
        {body}
      </svg>
    </div>
  )
}

export function NatureFront({ layout, palette, w, h, side, col }) {
  const kind = `${layout}-${palette}`
  const fx = FX[kind] || {}
  const geo = useMemo(() => ({ w, h, side, col }), [w, h, side, col])
  const dapple = useMemo(() => (fx.dapple ? dappleArt(geo, fx.dapple, kind.length * 31 + 7) : null), [geo, fx.dapple, kind])
  const near = useMemo(() => (fx.near && fx.near !== 'fog' ? nearArt(geo, fx.near, kind.length * 17 + 3) : []), [geo, fx.near, kind])
  const c = cornerOf(geo)
  const beside = side === 'left' || side === 'right'
  return (
    <div className="st-front" aria-hidden="true">
      <div className="fx-wash" style={{ background: `radial-gradient(120% 90% at ${c.dir > 0 ? 0 : 100}% 0%, var(--light), transparent 58%)` }} />
      {dapple && (
        <>
          <div className="fx-dapple" style={{ filter: `blur(${dapple.blur}px)` }}>
            <svg className="bd-svg" viewBox={`0 0 ${w} ${h}`} width={w} height={h}>
              {dapple.shapes.map((s, i) => (
                <g key={i} className="fx-shade" transform={`translate(${r1(s.x)} ${r1(s.y)}) rotate(${r1(s.rot)})`}>
                  <DappleShape s={s} style={fx.dapple} />
                </g>
              ))}
            </svg>
          </div>
          <div className="fx-flecks" style={{ filter: `blur(${r1(dapple.blur * 0.6)}px)` }}>
            <svg className="bd-svg" viewBox={`0 0 ${w} ${h}`} width={w} height={h}>
              {dapple.flecks.map((f, i) => (
                <ellipse key={i} className="fx-fleck" cx={r1(f.x)} cy={r1(f.y)} rx={r1(f.rx)} ry={r1(f.ry)} transform={`rotate(${r1(f.rot)} ${r1(f.x)} ${r1(f.y)})`} />
              ))}
            </svg>
          </div>
        </>
      )}
      {fx.near === 'fog' && beside && (
        <div className="fx-fog" style={{ left: side === 'left' ? 0 : r1(w - col * 1.2), width: r1(col * 1.2), top: r1(h * 0.74), height: r1(h * 0.26), WebkitMaskImage: `linear-gradient(to ${side === 'left' ? 'right' : 'left'}, #000 55%, transparent)`, maskImage: `linear-gradient(to ${side === 'left' ? 'right' : 'left'}, #000 55%, transparent)` }} />
      )}
      {near.map((it, i) => (
        <NearItem key={i} it={it} />
      ))}
    </div>
  )
}
