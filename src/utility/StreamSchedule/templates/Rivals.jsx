import { useMemo } from 'react'
import { OffWhy, Platforms, Time } from './parts'
import { dayClass } from './util'
import { DepthBack } from './Depth'
import './rivals.css'

// 라이벌 듀얼: 로블록스 FPS 「RIVALS」 팬 방송용. 게임의 로고·그림은 쓰지 않고, 이음매마다 + 표시가 있는 타일 블록 경기장,
// 파란 하늘, 흰 테두리를 두른 빨간 상대라는 분위기만 직접 그린다.
// 요일 칸은 경기장 블록 한 장이다. 가로형에서 자캐가 없으면 4×2로 놓고, 비는 마지막 칸으로 경기장과 상대가 보인다.
export default function Rivals({ state, view }) {
  return (
    <div className="st-layer rv-wrap">
      <header className="rv-head">
        <div className="rv-titles">
          <div className="rv-kicker">
            <span>WEEKLY DUELS</span>
            <b>
              {view.range}
              {state.timezone && ` · ${state.timezone}`}
            </b>
          </div>
          <div className="rv-headline st-headline">{state.title}</div>
        </div>
        <div className="rv-id">
          <b className="st-name">{state.name}</b>
          {state.handle && <span>{state.handle}</span>}
        </div>
      </header>

      <ol className="rv-days st-days">
        {view.days.map((day) => (
          <li key={day.key} className={dayClass('rv', day)}>
            <div className="rv-date">
              <b>{day.dowKo}</b>
              <span>
                {day.dowEn}
                {state.showDates && ` ${day.md}`}
              </span>
            </div>
            {day.off || day.empty ? (
              <div className="rv-off">
                <b>{day.off ? 'NO DUEL' : 'TBD'}</b>
                <span>{day.off ? state.offLabel : '미정'}</span>
                <OffWhy day={day} p="rv" />
              </div>
            ) : (
              <ul className="rv-events" data-count={day.events.length}>
                {day.events.map((e) => (
                  <li key={e.id} className="rv-ev" data-tag={e.tagKey}>
                    <Time e={e} p="rv" />
                    <span className="rv-title">{e.title}</span>
                    {e.tagLabel && <span className="rv-tag">{e.tagLabel}</span>}
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ol>

      {(state.notice || view.platforms.length > 0) && (
        <footer className="rv-foot">
          {state.notice ? (
            <div className="rv-notice">
              <b>NOTICE</b>
              <span>{state.notice}</span>
            </div>
          ) : (
            <span />
          )}
          <Platforms view={view} p="rv" />
        </footer>
      )}
    </div>
  )
}

/* ── 경기장 ──
   타일 한 칸 = 1. x는 화면 안쪽(일정 쪽)이 +, y는 위, z는 앞으로 멀어지는 거리. 카메라 높이 CAM에서 본 원근으로 투영한다. */
const CAM = 1.35
const r1 = (n) => Math.round(n * 10) / 10

// 블록: [x0, x1, 높이, z0, z1]. 먼 것부터 그린다.
const BLOCKS = {
  beside: [
    [-9, -3, 4, 14, 16],
    [2, 10, 5, 14, 16],
    [-1.5, 1, 2, 13, 15],
    [-8, -2.6, 4, 7, 11],
    [2.8, 9, 3, 8, 11],
    [0.9, 1.9, 1, 8.5, 9.5],
    [3.3, 9, 6, 4, 6],
    [-7, -1.9, 1, 4.6, 5.6],
  ],
  open: [
    [-14, -5, 5, 14, 16],
    [-3.5, 0.5, 3, 14, 16],
    [2.2, 8, 4, 13, 15],
    [-12, -3.4, 4, 7, 11],
    [1.9, 6, 2, 8, 10],
    [-2.6, -1.6, 1, 8, 9],
  ],
}

// 빨간 상대: x·y·z는 발 위치, pose는 aim(조준)·jump(뛰어오르며 조준), face는 보는 쪽(1 = 화면 안쪽)
const FOES = {
  left: [
    { x: 2.75, y: 3.1, z: 9, pose: 'jump', face: -1 },
    { x: -2.75, y: 4, z: 9, pose: 'aim', face: 1 },
  ],
  top: [
    { x: -2.75, y: 1, z: 5, pose: 'aim', face: 1 },
    { x: 3.75, y: 1.7, z: 7, pose: 'jump', face: -1 },
  ],
  wide: [
    { x: -0.95, y: 0, z: 7, pose: 'aim', face: 1 },
    { x: 1.1, y: 0.75, z: 9, pose: 'jump', face: -1 },
  ],
}

function cameraOf({ w, h, side, col }) {
  const u = Math.min(w, h) / 1080
  const dir = side === 'right' ? -1 : 1
  if (side === 'top') return { f: 780 * u, vx: w / 2, vy: col * 0.66, dir }
  // 캐릭터 칸이 좁으면 원근도 같이 줄여, 양옆 블록과 상대가 칸 안에 들어오게 한다
  if (side) return { f: col * 1.2, vx: side === 'right' ? w - col * 0.5 : col * 0.5, vy: h * 0.55, dir }
  if (w > h) return { f: 860 * u, vx: w * 0.86, vy: h * 0.7, dir }
  return { f: 700 * u, vx: w * 0.72, vy: h * 0.42, dir }
}

function buildArena(geo) {
  const cam = cameraOf(geo)
  const P = ([x, y, z]) => `${r1(cam.vx + (cam.dir * cam.f * x) / z)} ${r1(cam.vy - (cam.f * (y - CAM)) / z)}`
  const quad = (pts) => `M${pts.map(P).join('L')}Z`

  // 면 하나: at(a, b)가 면 위 좌표를 공간 좌표로 바꾼다. 이음매와 + 표시도 두께가 있는 면이라 멀수록 가늘어진다.
  const face = (kind, at, [a0, a1], [b0, b1], haze) => {
    const strip = (a, b, c, d) => quad([at(a, b), at(c, b), at(c, d), at(a, d)])
    let seams = ''
    let marks = ''
    const S = 0.014
    for (let a = Math.ceil(a0); a <= a1; a += 1) seams += strip(Math.max(a0, a - S), b0, Math.min(a1, a + S), b1)
    for (let b = Math.ceil(b0); b <= b1; b += 1) seams += strip(a0, Math.max(b0, b - S), a1, Math.min(b1, b + S))
    for (let a = Math.floor(a0) + 1; a < a1; a += 1) {
      for (let b = Math.floor(b0) + 1; b < b1; b += 1) marks += strip(a - 0.13, b - 0.035, a + 0.13, b + 0.035) + strip(a - 0.035, b - 0.13, a + 0.035, b + 0.13)
    }
    // 벽은 바닥에 가까운 줄일수록 그늘지게
    const rows = []
    if (kind !== 'floor' && kind !== 'top') {
      for (let b = b0; b < b1; b += 1) rows.push({ d: strip(a0, b, a1, Math.min(b1, b + 1)), o: r1(Math.max(0, 0.3 - b * 0.1) * 10) / 10 })
    }
    return { kind, d: strip(a0, b0, a1, b1), rows, seams, marks, haze }
  }

  // 바닥은 세로로 긴 스토리에서도 맨 아래까지 덮이게 발밑(0.4)부터 시작한다
  const faces = [face('floor', (a, b) => [a, 0, b], [-16, 16], [0.4, 17], 0)]
  for (const [x0, x1, y1, z0, z1] of geo.side ? BLOCKS.beside : BLOCKS.open) {
    const haze = r1(Math.max(0, (z0 - 5) / 9) * 10) / 25
    if (x0 > 0) faces.push(face('side', (a, b) => [x0, b, a], [z0, z1], [0, y1], haze))
    else if (x1 < 0) faces.push(face('side', (a, b) => [x1, b, a], [z0, z1], [0, y1], haze))
    if (y1 < CAM) faces.push(face('top', (a, b) => [a, y1, b], [x0, x1], [z0, z1], haze))
    faces.push(face('front', (a, b) => [a, b, z0], [x0, x1], [0, y1], haze))
  }

  const list = geo.side === 'top' ? FOES.top : geo.side ? FOES.left : geo.w > geo.h ? FOES.wide : []
  const foes = list.map((p) => ({
    ...p,
    sx: r1(cam.vx + (cam.dir * cam.f * p.x) / p.z),
    sy: r1(cam.vy - (cam.f * (p.y - CAM)) / p.z),
    k: Math.round((cam.f * 2) / p.z / 0.2) / 1000, // 그림 높이 200 = 타일 2칸
    face: p.face * cam.dir,
  }))
  return { cam, faces, foes }
}

// 네모난 몸의 상대. 발 가운데가 (0,0), 키 200. 같은 모양을 흰 테두리로 한 번, 빨간색으로 한 번 그린다.
// 팔다리는 [시작 x, y, 끝 x, y]의 굵은 막대다.
const POSES = {
  aim: { legs: [[-10, -78, -34, -14], [12, -78, 38, -14]], arms: [[-24, -122, 8, -104], [8, -104, 44, -118], [24, -124, 54, -120]], lean: 5 },
  jump: { legs: [[-10, -80, -40, -48], [-40, -48, -56, -16], [12, -80, 40, -62], [40, -62, 34, -26]], arms: [[-26, -126, -58, -146], [22, -124, 54, -122]], lean: -7 },
}
const GUN = 'M42 -134h74v7h-26v11h-20l-5 20h-15l4 -20h-12Z'

function Body({ pose, className }) {
  const p = POSES[pose]
  return (
    <g className={className}>
      {p.legs.map(([x1, y1, x2, y2], i) => (
        <line key={`l${i}`} x1={x1} y1={y1} x2={x2} y2={y2} data-w="leg" />
      ))}
      <g transform={`rotate(${p.lean} 0 -80)`}>
        <rect x="-29" y="-142" width="58" height="66" rx="9" />
        <rect x="-23" y="-194" width="46" height="46" rx="13" />
        <rect x="-10" y="-152" width="20" height="14" />
      </g>
      {p.arms.map(([x1, y1, x2, y2], i) => (
        <line key={`a${i}`} x1={x1} y1={y1} x2={x2} y2={y2} data-w="arm" />
      ))}
    </g>
  )
}

function Foe({ foe }) {
  return (
    <g transform={`translate(${foe.sx} ${foe.sy}) scale(${foe.k * foe.face} ${foe.k})`}>
      {foe.pose === 'aim' && <ellipse className="rv-foe-shadow" cx="4" cy="0" rx="64" ry="9" />}
      <Body pose={foe.pose} className="rv-foe is-line" />
      <Body pose={foe.pose} className="rv-foe" />
      <path className="rv-gun" d={GUN} />
    </g>
  )
}

export function RivalsBack(props) {
  const { w, h, side, col } = props
  const { cam, faces, foes } = useMemo(() => buildArena({ w, h, side, col }), [w, h, side, col])
  const at = `${r1(cam.vx)}px ${r1(cam.vy)}px`
  const u = Math.min(w, h) / 1080
  return (
    <>
      <div className="st-backdrop" aria-hidden="true">
        <div className="rv-sky" style={{ background: `linear-gradient(to bottom, var(--sky1), var(--sky2) ${r1(cam.vy)}px)` }} />
        <div className="rv-clouds" style={{ left: r1(cam.vx - 700 * u), top: r1(cam.vy - 520 * u), width: r1(1400 * u), height: r1(420 * u), filter: `blur(${r1(16 * u)}px)` }} />
        {/* 게임 화면처럼 카메라를 살짝 기울인다 */}
        <div className="rv-arena" style={{ transformOrigin: at, transform: `rotate(${cam.dir * -3.5}deg)` }}>
          <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h}>
            {faces.map((f, i) => (
              <g key={i} className={`rv-face is-${f.kind}`}>
                <path className="rv-tile" d={f.d} />
                {f.rows.map((row, k) => row.o > 0 && <path key={k} className="rv-dim" d={row.d} opacity={row.o} />)}
                <path className="rv-seam" d={f.seams} />
                <path className="rv-plus" d={f.marks} />
                {f.haze > 0 && <path className="rv-haze" d={f.d} opacity={f.haze} />}
              </g>
            ))}
          </svg>
          {foes.map((foe, i) => (
            <div key={i} className="rv-bounce" style={{ background: `radial-gradient(${r1(330 * foe.k)}px ${r1(260 * foe.k)}px at ${foe.sx}px ${r1(foe.sy - 90 * foe.k)}px, var(--foe), transparent)` }} />
          ))}
          <svg className="rv-foes" viewBox={`0 0 ${w} ${h}`} width={w} height={h}>
            {foes.map((foe, i) => (
              <Foe key={i} foe={foe} />
            ))}
          </svg>
        </div>
      </div>
      <DepthBack {...props} />
    </>
  )
}
