import { useMemo } from 'react'
import { seeded } from './util'
import './depth.css'

// 게임·방송 템플릿의 빛과 깊이. 단색 바탕 위에 캐릭터와 카드가 「얹혀 있는」 느낌이 나지 않게, 계절·자연 테마(Nature.jsx)와 같은
// 생각으로 앞뒤 깊이와 한 방향 빛을 둔다. 템플릿마다 소재만 다르다(경기장 조명, 횃불, 마법 반짝이, 픽셀, 네온 불빛 …).
//  · DepthBack(맨 뒤, registry의 backdrop): 캐릭터 쪽 위 귀퉁이에서 드는 빛, 반대쪽 아래의 그늘, 캐릭터 뒤 역광,
//    초점이 나간 먼 불빛·빛줄기·먼지(FAR).
//  · DepthFront(맨 위, registry의 front): 빛 쪽에서 번지는 옅은 빛, 렌즈 가까이 있어 크게 흐려진 입자(NEAR).
//  · 카드 그림자는 같은 빛 방향(--lx)으로 떨어진다(depth.css).
// 색은 팔레트 값에서 끌어온다(depth.css의 --dp-a·--dp-b·--dp-light). 흐림은 div의 CSS filter라 PNG 저장에도 그대로 나온다.
// 입자 무늬(그레인)는 PNG가 압축되지 않아 파일이 커져서 넣지 않는다.
const DEPTH = {
  esports: { far: 'beams', near: 'dust', rim: true },
  hud: { far: 'bokeh', near: 'dust', rim: true },
  inventory: { far: 'motes', near: 'sparkle', rim: true },
  quest: { far: 'motes', near: 'embers', rim: true },
  arcade: { far: 'bokeh', near: 'glare' },
  pixel: { far: 'squares', near: 'squares' },
  patch: { far: 'bokeh', near: 'bokeh', rim: true },
  neon: { far: 'bokeh', near: 'bokeh', rim: true },
  broadcast: { far: 'beams', near: 'bokeh', rim: true },
  soccer: { far: 'beams', near: 'sparks', rim: true },
  baseball: { far: 'beams', near: 'dust', rim: true },
  basketball: { far: 'bokeh', near: 'bokeh', rim: true },
  rivals: { near: 'embers', rim: true },
}

const r1 = (n) => Math.round(n * 10) / 10
const unitOf = ({ w, h }) => Math.min(w, h) / 1080

// 빛은 캐릭터 쪽 위 귀퉁이에서 든다(자캐 없이면 오른쪽 위). dir = 1이면 왼쪽에서, -1이면 오른쪽에서.
function lightOf({ w, side, col }) {
  const dir = side === 'left' || side === 'top' ? 1 : -1
  const cx = side === 'left' ? col / 2 : side === 'right' ? w - col / 2 : side === 'top' ? w / 2 : null
  return { dir, x: dir > 0 ? 0 : w, cx }
}

// 렌즈 가까이 있는 것들이 걸치는 귀퉁이: 캐릭터 발치 바깥, 세로형은 왼쪽 위, 자캐 없이면 오른쪽 위
function anchorOf({ w, h, side }) {
  if (side === 'left') return { x: 0, y: h, ix: 1, iy: -1 }
  if (side === 'right') return { x: w, y: h, ix: -1, iy: -1 }
  if (side === 'top') return { x: 0, y: 0, ix: 1, iy: 1 }
  return { x: w, y: 0, ix: -1, iy: 1 }
}

function farArt(geo, style, seed) {
  const { w, h, side, col } = geo
  const rand = seeded(seed)
  const u = unitOf(geo)
  const L = lightOf(geo)
  const beside = side === 'left' || side === 'right'
  // 절반은 캐릭터 칸 뒤(캐릭터가 깊은 곳 앞에 선 것처럼), 나머지는 화면 전체
  const xOf = (i) => (i % 2 === 0 && beside ? (side === 'left' ? rand() * col : w - rand() * col) : rand() * w)
  if (style === 'beams') {
    // 위에서 비스듬히 내려오는 경기장·무대 조명. 빛 쪽 귀퉁이에서 화면 안쪽으로 퍼진다.
    return {
      beams: Array.from({ length: 4 }, (_, i) => ({
        x: L.x + L.dir * (0.04 + i * 0.13 + rand() * 0.05) * w,
        width: (170 + rand() * 150) * u,
        rot: -L.dir * (14 + i * 9 + rand() * 6),
        o: r1(0.55 + rand() * 0.45),
      })),
      blur: r1(26 * u + 2),
      dots: Array.from({ length: 12 }, (_, i) => ({ x: xOf(i), y: rand() * h * 0.55, r: (6 + rand() * 16) * u, o: r1(0.3 + rand() * 0.6), b: i % 3 === 0 })),
      dotBlur: r1(5 * u + 1),
    }
  }
  if (style === 'bokeh') {
    return {
      dots: Array.from({ length: 18 }, (_, i) => ({ x: xOf(i), y: rand() * h, r: (14 + rand() * rand() * 70) * u, o: r1(0.25 + rand() * 0.6), b: i % 3 === 0 })),
      dotBlur: r1(9 * u + 2),
    }
  }
  if (style === 'squares') {
    return {
      squares: Array.from({ length: 12 }, (_, i) => ({ x: xOf(i), y: rand() * h, s: (40 + rand() * 110) * u, o: r1(0.3 + rand() * 0.5), b: i % 3 === 0 })),
      sqBlur: r1(14 * u + 2),
    }
  }
  // motes: 빛줄기 안에 떠 있는 먼지·마력 알갱이. 빛 쪽에 많고 멀수록 드물다.
  const dots = []
  for (let i = 0; i < 200 && dots.length < 34; i += 1) {
    const a = rand()
    const b = rand()
    if (Math.hypot(a, b) > 1 || rand() < Math.hypot(a, b) * 0.7) continue
    dots.push({ x: L.x + L.dir * a * w * 0.7, y: b * h * 0.9, r: (2 + rand() * 5) * u, o: r1(0.35 + rand() * 0.6), b: rand() < 0.3 })
  }
  return { dots, dotBlur: r1(1.6 * u + 0.6) }
}

export function DepthBack({ layout, w, h, side, col }) {
  const fx = DEPTH[layout] || {}
  const geo = useMemo(() => ({ w, h, side, col }), [w, h, side, col])
  const far = useMemo(() => (fx.far ? farArt(geo, fx.far, layout.length * 19 + 11) : null), [geo, fx.far, layout])
  const L = lightOf(geo)
  const u = unitOf(geo)
  return (
    <div className="st-backdrop dp-back" aria-hidden="true">
      <div className="dp-light" style={{ background: `radial-gradient(120% 95% at ${L.dir > 0 ? 0 : 100}% 0%, var(--dp-light), transparent 60%)` }} />
      <div className="dp-deep" style={{ background: `linear-gradient(to bottom ${L.dir > 0 ? 'right' : 'left'}, transparent 45%, var(--dp-shade))` }} />
      {fx.rim && L.cx != null && (
        <div
          className="dp-rim"
          style={{ background: `radial-gradient(${r1(side === 'top' ? w * 0.42 : col * 0.62)}px ${r1(side === 'top' ? 520 * u : h * 0.5)}px at ${r1(L.cx)}px ${r1(side === 'top' ? 380 * u : h * 0.42)}px, var(--dp-a), transparent)` }}
        />
      )}
      {far?.beams && (
        <div className="dp-beams" style={{ filter: `blur(${far.blur}px)` }}>
          {far.beams.map((b, i) => (
            <i key={i} style={{ left: r1(b.x - b.width / 2), width: r1(b.width), height: r1(h * 1.4), transform: `rotate(${r1(b.rot)}deg)`, opacity: b.o }} />
          ))}
        </div>
      )}
      {far?.dots && (
        <div className="dp-far" style={{ filter: `blur(${far.dotBlur}px)` }}>
          <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h}>
            {far.dots.map((d, i) => (
              <circle key={i} className={d.b ? 'dp-b' : 'dp-a'} cx={r1(d.x)} cy={r1(d.y)} r={r1(d.r)} opacity={d.o} />
            ))}
          </svg>
        </div>
      )}
      {far?.squares && (
        <div className="dp-far" style={{ filter: `blur(${far.sqBlur}px)` }}>
          <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h}>
            {far.squares.map((d, i) => (
              <rect key={i} className={d.b ? 'dp-b' : 'dp-a'} x={r1(d.x - d.s / 2)} y={r1(d.y - d.s / 2)} width={r1(d.s)} height={r1(d.s)} opacity={d.o} />
            ))}
          </svg>
        </div>
      )}
    </div>
  )
}

function nearArt(geo, style, seed) {
  const rand = seeded(seed)
  const a = anchorOf(geo)
  // 자캐 없이면 제목 옆 귀퉁이라 작고 귀퉁이에 바짝
  const tight = !geo.side
  const u = unitOf(geo) * (tight ? 0.6 : 1)
  const k = tight ? 0.6 : 1
  const P = (dx, dy) => [a.x + a.ix * dx * k * u, a.y + a.iy * dy * k * u]
  const items = []
  const add = (shape, [x, y], o) => items.push({ shape, x, y, rot: rand() * 360, ...o })
  if (style === 'sparks') {
    ;[[90, 120, 70, 9], [230, 60, 46, 5], [60, 290, 54, 7], [330, 190, 24, 2], [170, 380, 20, 1.8]].forEach(([dx, dy, s, b], i) => add('spark', P(dx, dy), { s: s * u, blur: b * u, tone: i % 2 }))
  } else if (style === 'dust') {
    ;[[110, 110, 60, 14], [260, 70, 26, 6], [70, 260, 34, 8], [300, 230, 12, 2.5]].forEach(([dx, dy, s, b], i) => add('dot', P(dx, dy), { s: s * u, blur: b * u, tone: i % 2 }))
  } else if (style === 'sparkle') {
    ;[[110, 130, 90, 8], [260, 70, 40, 3.5], [70, 300, 52, 5], [340, 220, 22, 1.6]].forEach(([dx, dy, s, b], i) => add('star', P(dx, dy), { s: s * u, blur: b * u, tone: i % 2, rot: i * 11 }))
  } else if (style === 'embers') {
    ;[[100, 110, 22, 7], [220, 200, 12, 3], [60, 260, 16, 5], [320, 90, 8, 1.6], [170, 340, 7, 1.4], [380, 300, 5, 1]].forEach(([dx, dy, s, b]) => add('ember', P(dx, dy), { s: s * u, blur: b * u }))
  } else if (style === 'squares') {
    ;[[110, 120, 130, 16], [270, 60, 56, 6], [60, 290, 70, 9], [330, 230, 26, 2.5]].forEach(([dx, dy, s, b], i) => add('square', P(dx, dy), { s: s * u, blur: b * u, tone: i % 2, rot: 0 }))
  } else if (style === 'bokeh') {
    ;[[120, 120, 120, 18], [290, 60, 54, 8], [60, 300, 70, 10], [340, 250, 26, 3]].forEach(([dx, dy, s, b], i) => add('ring', P(dx, dy), { s: s * u, blur: b * u, tone: i % 2 }))
  }
  return items
}

function NearItem({ it }) {
  const R = it.s * 1.3 + it.blur * 3 + 4
  const t = `translate(${r1(R)} ${r1(R)}) rotate(${r1(it.rot)})`
  const tone = it.tone ? 'dp-b' : 'dp-a'
  const s = r1(it.s)
  let body
  if (it.shape === 'spark') body = <rect className={tone} x={r1(-s)} y={r1(-s * 0.09)} width={r1(s * 2)} height={r1(s * 0.18)} rx={r1(s * 0.09)} transform={t} />
  else if (it.shape === 'star') {
    const q = r1(s * 0.14)
    body = <path className={tone} d={`M0 ${-s}Q${q} ${-q} ${s} 0Q${q} ${q} 0 ${s}Q${-q} ${q} ${-s} 0Q${-q} ${-q} 0 ${-s}Z`} transform={t} />
  } else if (it.shape === 'ember') body = <circle className="dp-ember" r={s} transform={t} />
  else if (it.shape === 'square') body = <rect className={tone} x={r1(-s / 2)} y={r1(-s / 2)} width={s} height={s} transform={t} />
  else if (it.shape === 'ring') {
    body = (
      <g transform={t}>
        <circle className={tone} r={s} opacity="0.4" />
        <circle className="dp-ring" r={r1(s * 0.94)} strokeWidth={r1(s * 0.08)} />
      </g>
    )
  } else body = <circle className={tone} r={s} transform={t} />
  return (
    <div className="dp-near" style={{ left: r1(it.x - R), top: r1(it.y - R), width: r1(R * 2), height: r1(R * 2), filter: `blur(${r1(it.blur)}px)` }}>
      <svg viewBox={`0 0 ${r1(R * 2)} ${r1(R * 2)}`} width={r1(R * 2)} height={r1(R * 2)}>
        {body}
      </svg>
    </div>
  )
}

export function DepthFront({ layout, w, h, side, col }) {
  const fx = DEPTH[layout] || {}
  const geo = useMemo(() => ({ w, h, side, col }), [w, h, side, col])
  const near = useMemo(() => (fx.near && fx.near !== 'glare' ? nearArt(geo, fx.near, layout.length * 23 + 5) : []), [geo, fx.near, layout])
  const L = lightOf(geo)
  return (
    <div className="st-front" aria-hidden="true">
      <div className="dp-wash" style={{ background: `radial-gradient(90% 75% at ${L.dir > 0 ? 0 : 100}% 0%, var(--dp-light), transparent 55%)` }} />
      {fx.near === 'glare' && (
        <div className="dp-glare" style={{ background: `linear-gradient(${L.dir > 0 ? 118 : 242}deg, transparent 22%, var(--dp-light) 30%, transparent 40%, transparent 52%, var(--dp-light) 55%, transparent 60%)` }} />
      )}
      {near.map((it, i) => (
        <NearItem key={i} it={it} />
      ))}
    </div>
  )
}
