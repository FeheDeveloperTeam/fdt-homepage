import './CardEffect.css'

// GIF 템플릿 미리보기용 움직이는 장식(봇 welcomeCard.js EFFECTS를 CSS로 비슷하게).
// kind: sakura | snow | party | stars | constellation | balloon, layer: back(글자 뒤) | front(글자 앞, 조금만), density: 개수 비율,
// scale: 크기 배율(작은 테마 타일에서는 크게 해야 보임)
const COLORS = {
  sakura: ['#ff8fab', '#ffffff', '#ff6f91', '#ffc2d1'],
  snow: ['#ffffff'],
  party: ['#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff', '#c77dff', '#ff9f43'],
  stars: ['#ffffff', '#ffffff', '#ffd166'],
  constellation: ['#ffffff', '#ffffff', '#bfe6ff'],
  balloon: ['#ffb3c8', '#a8e6cf', '#ffe08a', '#c9b6ff', '#9fd3ff', '#ffc49b'],
}
const COUNT = { sakura: 16, snow: 24, party: 20, stars: 18, constellation: 14, balloon: 6 }
// 제자리에서 반짝이는 종류(나머지는 위에서 떨어지거나 아래에서 떠오름)
const TWINKLE = new Set(['stars', 'constellation'])

// 고양이 별자리(봇 welcomeCard.js CAT_STARS·CAT_LINES와 같은 모양, 0~100 좌표)
const CAT = {
  le: [10, 2], lo: [2, 48], lc: [16, 84], ch: [50, 98], rc: [84, 84], ro: [98, 48], re: [90, 2],
  ri: [66, 26], li: [34, 26], nose: [50, 66], wl1: [-10, 56], wl2: [-8, 80], wr1: [110, 56], wr2: [108, 80],
}
const CAT_OUTLINE = ['le', 'lo', 'lc', 'ch', 'rc', 'ro', 're', 'ri', 'li', 'le']
const CAT_WHISKERS = [['nose', 'wl1'], ['nose', 'wl2'], ['nose', 'wr1'], ['nose', 'wr2']]

function CatConstellation() {
  const pt = (k) => CAT[k].join(' ')
  return (
    <svg className="card-fx-cat" viewBox="-14 -6 128 112">
      <path className="card-fx-cat-line" pathLength="1" d={`M${CAT_OUTLINE.map(pt).join(' L')}`} />
      {CAT_WHISKERS.map(([a, b]) => (
        <path key={b} className="card-fx-cat-line is-whisker" pathLength="1" d={`M${pt(a)} L${pt(b)}`} />
      ))}
      {Object.entries(CAT).map(([k, [x, y]]) => (
        <circle key={k} className="card-fx-cat-star" cx={x} cy={y} r="1.8" />
      ))}
      {[[32, 50], [68, 50]].map(([x, y]) => (
        <circle key={x} className="card-fx-cat-eye" cx={x} cy={y} r="2.8" />
      ))}
    </svg>
  )
}

// 고양이 얼굴 풍선(봇 drawCatBalloon을 단순하게)
function CatBalloon({ color }) {
  return (
    <svg viewBox="-30 -36 60 110">
      <path d="M0 33 C 6 48, -6 58, 2 72" fill="none" stroke="rgba(120,100,150,0.55)" strokeWidth="1.4" />
      <path d="M-22 -8 L-19 -33 L-6 -22 Z M22 -8 L19 -33 L6 -22 Z" fill={color} />
      <ellipse cx="0" cy="0" rx="25" ry="26" fill={color} />
      <ellipse cx="-11" cy="-12" rx="5" ry="2.6" fill="rgba(255,255,255,0.7)" transform="rotate(-35 -11 -12)" />
      <path d="M-12 1 q3 -4 6 0 M6 1 q3 -4 6 0 M-4 6 q2 3 4 0 q2 3 4 0" fill="none" stroke="#5a4060" strokeWidth="1.8" strokeLinecap="round" />
      <ellipse cx="-14" cy="6" rx="3.5" ry="2.2" fill="rgba(255,120,160,0.45)" />
      <ellipse cx="14" cy="6" rx="3.5" ry="2.2" fill="rgba(255,120,160,0.45)" />
      <path d="M-3 26 L3 26 L0 31 Z" fill={color} />
    </svg>
  )
}

// 화면을 새로 그려도 자리가 바뀌지 않게 고정 씨앗 난수
function seeded(seed) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

function particlesOf(kind, layer, density) {
  const rand = seeded(kind.length * 97 + (layer === 'front' ? 13 : 0))
  const total = Math.max(3, Math.round((COUNT[kind] ?? 16) * density * (layer === 'front' ? 0.3 : 1)))
  const colors = COLORS[kind] ?? COLORS.snow
  return Array.from({ length: total }, (_, i) => {
    const r = () => rand()
    return {
      left: `${(r() * 100).toFixed(1)}%`,
      top: `${(r() * 100).toFixed(1)}%`,
      size: kind === 'snow' ? 0.5 + r() * 0.9 : TWINKLE.has(kind) ? 0.8 + r() * 1.6 : kind === 'balloon' ? 5 + r() * 3 : 1 + r() * 1.1,
      dur: (kind === 'party' ? 2.6 : TWINKLE.has(kind) ? 1.6 : kind === 'balloon' ? 7 : 4) + r() * 2.4,
      delay: -r() * 6,
      sway: (r() * 2 - 1) * 4,
      color: colors[i % colors.length],
      shape: i % 3,
    }
  })
}

export default function CardEffect({ kind, layer = 'back', density = 1, scale = 1 }) {
  if (!kind) return null
  // 풍선은 글자 앞으로 지나가지 않는다(글자를 가리지 않게)
  if (kind === 'balloon' && layer === 'front') return null
  const items = particlesOf(kind, layer, density)
  return (
    <div className={`card-fx card-fx--${kind} card-fx--${layer}`} aria-hidden="true">
      {kind === 'constellation' && layer === 'back' && <CatConstellation />}
      {items.map((p, i) => (
        <i
          key={i}
          className={`card-fx-p card-fx-p--${p.shape}`}
          style={{
            left: p.left,
            top: TWINKLE.has(kind) ? p.top : undefined,
            '--size': `${(p.size * scale).toFixed(2)}cqw`,
            '--dur': `${p.dur.toFixed(2)}s`,
            '--delay': `${p.delay.toFixed(2)}s`,
            '--sway': `${p.sway.toFixed(1)}cqw`,
            '--color': p.color,
          }}
        >
          {kind === 'balloon' && <CatBalloon color={p.color} />}
        </i>
      ))}
      {TWINKLE.has(kind) && layer === 'back' && <b className="card-fx-shoot" />}
    </div>
  )
}
