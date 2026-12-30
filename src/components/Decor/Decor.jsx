// 메인 사이트 곳곳에서 쓰는 장식. 뜻이 없는 그림이라 모두 aria-hidden이다.

const PUFFS = [
  [20, 118, 78], [130, 92, 66], [232, 124, 58], [330, 104, 74], [452, 78, 82], [572, 114, 62],
  [672, 128, 54], [770, 96, 76], [888, 70, 88], [1016, 108, 66], [1120, 126, 56], [1218, 98, 72],
  [1336, 80, 80], [1452, 116, 62], [1556, 100, 74],
]

// 밤하늘에 흩뿌린 별 [x, y, 크기]. 씨앗이 고정된 난수라 그릴 때마다 자리가 같다.
let seed = 7
const rand = () => {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
const SKY = Array.from({ length: 100 }, () => [rand() * 1600, rand() * 1000, 0.6 + rand() ** 3 * 2.2])

// 메인 사이트 화면 뒤에 고정되는 밤하늘
export function NightSky() {
  return (
    <svg className="fdt-sky" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {SKY.map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} fill={i % 11 ? '#cfe6fa' : '#f08838'} opacity={i % 4 ? 0.4 : 0.8} />
      ))}
    </svg>
  )
}

export function Clouds({ color, flip = false, className = '' }) {
  return (
    <svg
      className={`fdt-clouds ${flip ? 'fdt-clouds--flip' : ''} ${className}`}
      viewBox="0 -20 1600 210"
      preserveAspectRatio="xMidYMax slice"
      fill={color}
      aria-hidden="true"
    >
      {PUFFS.map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} />)}
      <rect y="124" width="1600" height="70" />
    </svg>
  )
}

export function Star({ size = 20, color = 'currentColor', className = '', style }) {
  return (
    <svg className={`fdt-star ${className}`} style={style} viewBox="-10 -10 20 20" width={size} height={size} fill={color} aria-hidden="true">
      <path d="M0-10C1.2-2.6 2.6-1.2 10 0 2.6 1.2 1.2 2.6 0 10-1.2 2.6-2.6 1.2-10 0-2.6-1.2-1.2-2.6 0-10Z" />
    </svg>
  )
}
