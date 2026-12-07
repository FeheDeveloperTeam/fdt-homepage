import './CardEffect.css'

// GIF 템플릿 미리보기용 움직이는 장식(봇 welcomeCard.js EFFECTS를 CSS로 비슷하게).
// kind: sakura | snow | party | stars, layer: back(글자 뒤) | front(글자 앞, 조금만), density: 개수 비율,
// scale: 크기 배율(작은 테마 타일에서는 크게 해야 보임)
const COLORS = {
  sakura: ['#ff8fab', '#ffffff', '#ff6f91', '#ffc2d1'],
  snow: ['#ffffff'],
  party: ['#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff', '#c77dff', '#ff9f43'],
  stars: ['#ffffff', '#ffffff', '#ffd166'],
}
const COUNT = { sakura: 16, snow: 24, party: 20, stars: 18 }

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
      size: kind === 'snow' ? 0.5 + r() * 0.9 : kind === 'stars' ? 0.8 + r() * 1.6 : 1 + r() * 1.1,
      dur: (kind === 'party' ? 2.6 : kind === 'stars' ? 1.6 : 4) + r() * 2.4,
      delay: -r() * 6,
      sway: (r() * 2 - 1) * 4,
      color: colors[i % colors.length],
      shape: i % 3,
    }
  })
}

export default function CardEffect({ kind, layer = 'back', density = 1, scale = 1 }) {
  if (!kind) return null
  const items = particlesOf(kind, layer, density)
  return (
    <div className={`card-fx card-fx--${kind} card-fx--${layer}`} aria-hidden="true">
      {items.map((p, i) => (
        <i
          key={i}
          className={`card-fx-p card-fx-p--${p.shape}`}
          style={{
            left: p.left,
            top: kind === 'stars' ? p.top : undefined,
            '--size': `${(p.size * scale).toFixed(2)}cqw`,
            '--dur': `${p.dur.toFixed(2)}s`,
            '--delay': `${p.delay.toFixed(2)}s`,
            '--sway': `${p.sway.toFixed(1)}cqw`,
            '--color': p.color,
          }}
        />
      ))}
      {kind === 'stars' && layer === 'back' && <b className="card-fx-shoot" />}
    </div>
  )
}
