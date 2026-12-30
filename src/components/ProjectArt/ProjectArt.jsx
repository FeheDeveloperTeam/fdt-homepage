import spring from '../../assets/images/site/schedule-spring.webp'
import pixel from '../../assets/images/site/schedule-pixel.webp'
import ticket from '../../assets/images/site/schedule-ticket.webp'
import esports from '../../assets/images/site/schedule-esports.webp'
import { daysUntil, dLabel, getExam, upcomingAcademicYear } from '../../utility/Suneung/suneungDates'
import styles from './ProjectArt.module.css'

// 프로젝트마다 다른 그림. 옆에 이름과 설명이 글로 있으므로 그림은 aria-hidden으로 둔다.

// 방송 일정표 메이커로 실제로 뽑은 일정표 네 장
export function ScheduleArt() {
  return (
    <div className={styles.sheets} aria-hidden="true">
      {[ticket, pixel, esports, spring].map((src) => (
        <img key={src} src={src} alt="" width="900" height="506" loading="lazy" />
      ))}
    </div>
  )
}

// 공책 한 장에 적은 수능 D-Day. 날짜는 수능 카운트다운 앱과 같은 계산을 쓴다.
export function SuneungArt() {
  const now = Date.now()
  const year = upcomingAcademicYear(now)
  return (
    <div className={styles.note} aria-hidden="true">
      <span className={styles.noteLabel}>{year}학년도 수능</span>
      <span className={styles.noteDay}>{dLabel(daysUntil(getExam(year), now))}</span>
      <svg className={styles.noteRing} viewBox="0 0 300 120" preserveAspectRatio="none" fill="none">
        <path d="M158 9C70 2 8 26 10 62c2 34 66 50 146 48 82-2 136-24 134-56C288 22 214 4 122 14" />
      </svg>
      <span className={styles.noteMemo}>오늘도 한 장 더!</span>
    </div>
  )
}

export function NetworkArt() {
  return (
    <svg className={styles.gauge} viewBox="-160 -160 320 250" fill="none" aria-hidden="true">
      <path d="M-117 68A135 135 0 1 1 117 68" stroke="#173a69" strokeWidth="26" strokeLinecap="round" />
      <path d="M-117 68A135 135 0 0 1 67-117" stroke="#75d5ee" strokeWidth="26" strokeLinecap="round" />
      {Array.from({ length: 11 }, (_, i) => (
        <path key={i} d="M0-104V-90" stroke="#8fb3dc" strokeWidth={i % 5 ? 2 : 5} transform={`rotate(${-120 + i * 24})`} />
      ))}
      <g className={styles.needle}>
        <path d="M-8 0L0-98 8 0Z" fill="#f08838" />
      </g>
      <circle r="17" fill="#f4f9ff" />
      <circle r="7" fill="#f08838" />
      <text y="66" textAnchor="middle" className={styles.gaugeText}>Mbps</text>
    </svg>
  )
}

const C = Math.cos(Math.PI / 6)
const S = 34
const shade = { grass: ['#8edb5c', '#8a5a35', '#6d4427'], water: ['#75d5ee', '#3d92d6', '#2a6fb0'], wood: ['#b98650', '#7c5230', '#643f22'], leaf: ['#5fb548', '#3f8d38', '#33762f'], stone: ['#b8c4d3', '#8695a8', '#6e7d91'] }

function Block({ x, y, z, kind }) {
  const cx = (x - y) * S * C
  const cy = ((x + y) * S) / 2 - z * S
  const [top, left, right] = shade[kind]
  const w = S * C
  const p = (pts) => pts.map(([a, b]) => `${(cx + a).toFixed(1)},${(cy + b).toFixed(1)}`).join(' ')
  return (
    <g>
      <polygon points={p([[0, -S / 2], [w, 0], [0, S / 2], [-w, 0]])} fill={top} />
      <polygon points={p([[-w, 0], [0, S / 2], [0, S * 1.5], [-w, S]])} fill={left} />
      <polygon points={p([[w, 0], [0, S / 2], [0, S * 1.5], [w, S]])} fill={right} />
      {kind === 'grass' && <polygon points={p([[-w, 0], [0, S / 2], [w, 0], [w, 8], [w * 0.66, 14], [w * 0.33, 16], [0, S / 2 + 9], [-w * 0.4, 22], [-w * 0.7, 10], [-w, 9]])} fill="#6bbd43" />}
    </g>
  )
}

// 뒤에서 앞으로 그려야 겹침이 맞는다: 아래층부터, 같은 층은 x+y가 작은 것부터.
const ISLAND = [
  [1, 1, -1, 'stone'], [2, 1, -1, 'stone'], [1, 2, -1, 'stone'], [2, 2, -1, 'stone'],
  ...[0, 1, 2, 3].flatMap((x) => [0, 1, 2, 3].map((y) => [x, y, 0, (x === 3 && y > 0 && y < 3) || (x === 2 && y === 2) ? 'water' : 'grass'])),
  [1, 1, 1, 'wood'], [1, 1, 2, 'wood'], [0, 3, 1, 'stone'],
  ...[0, 1, 2].flatMap((x) => [0, 1, 2].map((y) => [x, y, 3, 'leaf'])), [1, 1, 4, 'leaf'], [1, 0, 4, 'leaf'], [0, 1, 4, 'leaf'],
].sort((a, b) => a[2] - b[2] || a[0] + a[1] - (b[0] + b[1]))

export function WikiArt() {
  return (
    <svg className={styles.island} viewBox="-125 -170 250 320" aria-hidden="true">
      {ISLAND.map(([x, y, z, kind]) => <Block key={`${x}${y}${z}`} x={x} y={y} z={z} kind={kind} />)}
    </svg>
  )
}
