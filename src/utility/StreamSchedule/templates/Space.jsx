import { useMemo } from 'react'
import { Avatar, Events, Platforms, SparkleIcon } from './parts'
import { dayClass, seeded } from './util'
import './space.css'

// 요일 별의 높낮이(0~100). 이어 그리면 별자리 모양이 된다.
const OFFSETS = [62, 22, 48, 14, 70, 30, 54]

// 별빛 우주: 별이 흩뿌려진 밤하늘, 고리 달린 행성, 요일을 잇는 별자리 선.
export default function Space({ state, view, mode }) {
  const stars = useMemo(() => {
    const rand = seeded(42)
    return Array.from({ length: 120 }, () => ({
      left: `${rand() * 100}%`,
      top: `${rand() * 100}%`,
      size: rand() < 0.88 ? 2 + rand() * 2 : 4 + rand() * 3,
      opacity: 0.35 + rand() * 0.65,
    }))
  }, [])
  const cols = mode === 'cols'
  const points = OFFSETS.map((o, i) => (cols ? `${i * 100 + 50},${o}` : `${o},${i * 100 + 50}`)).join(' ')

  return (
    <div className="st-layer sp-wrap">
      <div className="sp-sky" aria-hidden="true">
        {stars.map((s, i) => (
          <i key={i} style={{ left: s.left, top: s.top, width: s.size, height: s.size, opacity: s.opacity }} />
        ))}
      </div>
      <div className="sp-planet" aria-hidden="true">
        <i className="sp-ring" />
      </div>
      <i className="sp-shoot" aria-hidden="true" />

      <header className="sp-head">
        <div className="sp-titles">
          <span className="sp-kicker">
            <SparkleIcon className="sp-kicker-star" /> STARLIGHT SCHEDULE
          </span>
          <div className="sp-headline">{state.title}</div>
          <div className="sp-range">
            {view.range}
            {state.timezone && <span> · {state.timezone}</span>}
          </div>
        </div>
        <div className="sp-profile">
          <div className="sp-orbit">
            <Avatar state={state} view={view} className="sp-avatar" />
            <i className="sp-moon" aria-hidden="true" />
          </div>
          <div>
            <div className="sp-name">{state.name}</div>
            {state.handle && <div className="sp-handle">{state.handle}</div>}
          </div>
        </div>
      </header>

      <div className="sp-board">
        <svg
          className="sp-links"
          viewBox={cols ? '0 0 700 100' : '0 0 100 700'}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <polyline
            points={points}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeDasharray="5 6"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <ol className="sp-days">
          {view.days.map((day, i) => (
            <li key={day.key} className={dayClass('sp', day)} style={{ '--o': OFFSETS[i] }}>
              <SparkleIcon className="sp-node" />
              <div className="sp-card">
                <div className="sp-dayhead">
                  <span className="sp-dow">{day.dowKo}</span>
                  <span className="sp-dowen">{day.dowEn}</span>
                  {state.showDates && <span className="sp-date">{day.md}</span>}
                </div>
                {day.off ? (
                  <div className="sp-off">{state.offLabel}</div>
                ) : day.empty ? (
                  <div className="sp-off">미정</div>
                ) : (
                  <Events day={day} p="sp" />
                )}
              </div>
            </li>
          ))}
        </ol>
      </div>

      <footer className="sp-foot">
        {state.notice && <div className="sp-notice">{state.notice}</div>}
        <Platforms view={view} p="sp" />
      </footer>
    </div>
  )
}
