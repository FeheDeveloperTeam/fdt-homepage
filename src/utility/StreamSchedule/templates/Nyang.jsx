import { useMemo } from 'react'
import { Avatar, Events, PawIcon, Platforms } from './parts'
import { dayClass, seeded } from './util'
import './nyang.css'

function SleepingCat({ className }) {
  return (
    <svg className={className} viewBox="0 0 120 70" aria-hidden="true">
      <path d="M14 62c-6 0-8-9-2-12 4-14 22-24 44-24 13 0 24 3 31 9l4-12 9 14c9 6 12 14 8 25-1 3-4 4-7 4H14Z" fill="currentColor" />
      <path d="M86 47c3 2 7 2 10 0M98 49c2 1 5 1 7-1" fill="none" style={{ stroke: 'var(--card)' }} strokeWidth="2.4" strokeLinecap="round" />
      <path d="M8 58c-6-2-8-8-4-12" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" />
    </svg>
  )
}

// 냥냥: 고양이 귀가 달린 카드와 프로필, 바닥에 흩어진 발자국. 시간은 생선 모양 배지에.
export default function Nyang({ state, view }) {
  const paws = useMemo(() => {
    const rand = seeded(7)
    return Array.from({ length: 14 }, (_, i) => ({
      left: `${(i % 7) * 14 + rand() * 9}%`,
      top: `${(i < 7 ? 8 : 58) + rand() * 32}%`,
      size: `${1.6 + rand() * 1.6}em`,
      rot: `${rand() * 80 - 40}deg`,
    }))
  }, [])

  return (
    <div className="st-layer ny-wrap">
      <div className="ny-paws" aria-hidden="true">
        {paws.map((p, i) => (
          <PawIcon key={i} className="ny-paw" style={{ left: p.left, top: p.top, width: p.size, transform: `rotate(${p.rot})` }} />
        ))}
      </div>

      <header className="ny-head">
        <div className="ny-titles">
          <span className="ny-kicker">
            <PawIcon className="ny-kicker-paw" /> MEOW SCHEDULE · {view.range}
          </span>
          <div className="ny-headline">{state.title}</div>
        </div>
        <div className="ny-profile">
          <div className="ny-face">
            <i className="ny-ear ny-ear--l" aria-hidden="true" />
            <i className="ny-ear ny-ear--r" aria-hidden="true" />
            <Avatar state={state} view={view} className="ny-avatar" />
          </div>
          <div>
            <div className="ny-name">{state.name}</div>
            {state.handle && <div className="ny-handle">{state.handle}</div>}
          </div>
        </div>
      </header>

      <ol className="ny-days">
        {view.days.map((day) => (
          <li key={day.key} className={dayClass('ny', day)}>
            <div className="ny-dayhead">
              <span className="ny-dow">{day.dowKo}</span>
              {state.showDates && <span className="ny-date">{day.md}</span>}
            </div>
            {day.off ? (
              <div className="ny-off">
                <SleepingCat className="ny-cat" />
                <span>{state.offLabel}</span>
              </div>
            ) : day.empty ? (
              <div className="ny-off">
                <span>미정이다냥</span>
              </div>
            ) : (
              <Events day={day} p="ny" />
            )}
          </li>
        ))}
      </ol>

      <footer className="ny-foot">
        {state.notice && (
          <div className="ny-notice">
            <PawIcon className="ny-notice-paw" />
            <span>{state.notice}</span>
          </div>
        )}
        <Platforms view={view} p="ny" />
      </footer>
    </div>
  )
}
