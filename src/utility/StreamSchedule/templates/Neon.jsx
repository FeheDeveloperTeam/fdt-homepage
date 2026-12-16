import { Avatar, Events, Platforms } from './parts'
import { dayClass } from './util'
import './neon.css'

// 네온 사인: 어두운 바탕에 빛나는 선, 원근 격자 바닥, 주사선. 게임·심야 방송 분위기.
export default function Neon({ state, view }) {
  return (
    <div className="st-layer n-wrap">
      <div className="n-floor" aria-hidden="true" />
      <header className="n-head">
        <div className="n-brand">
          <span className="n-onair">
            <i aria-hidden="true" />
            ON AIR
          </span>
          <div className="n-headline">{state.title}</div>
          <div className="n-range">
            {view.range}
            {state.timezone && <span> · {state.timezone}</span>}
          </div>
        </div>
        <div className="n-profile">
          <Avatar state={state} view={view} className="n-avatar" />
          <div>
            <div className="n-name">{state.name}</div>
            {state.handle && <div className="n-handle">{state.handle}</div>}
          </div>
        </div>
      </header>

      <ol className="n-days">
        {view.days.map((day) => (
          <li key={day.key} className={dayClass('n', day)}>
            <div className="n-dayhead">
              <span className="n-dow">{day.dowEn}</span>
              <span className="n-dowko">
                {day.dowKo}
                {state.showDates && <b>{day.md}</b>}
              </span>
            </div>
            {day.off ? (
              <div className="n-off">
                <span className="n-offline">OFFLINE</span>
                <span>{state.offLabel}</span>
              </div>
            ) : day.empty ? (
              <div className="n-off">
                <span className="n-offline">TBA</span>
                <span>미정</span>
              </div>
            ) : (
              <Events day={day} p="n" />
            )}
            {state.showDates && <span className="n-big" aria-hidden="true">{day.dd}</span>}
          </li>
        ))}
      </ol>

      <footer className="n-foot">
        {state.notice && <div className="n-notice">{state.notice}</div>}
        <Platforms view={view} p="n" />
      </footer>
    </div>
  )
}
