import { Avatar, Events, Platforms } from './parts'
import { dayClass } from './util'
import './pop.css'

// 팝 브루탈: 두꺼운 검은 테두리, 밀린 그림자, 망점, 별 모양 스티커. 시선을 확 끄는 강한 인상.
export default function Pop({ state, view }) {
  return (
    <div className="st-layer pp-wrap">
      <i className="pp-dots" aria-hidden="true" />
      <header className="pp-head">
        <div className="pp-titles">
          <span className="pp-badge">{view.range}</span>
          <div className="pp-headline st-headline">{state.title}</div>
        </div>
        <div className="pp-burst" aria-hidden="true">
          <span>
            ON
            <br />
            AIR!
          </span>
        </div>
        <div className="pp-profile">
          <Avatar state={state} view={view} className="pp-avatar" />
          <div className="pp-label">
            <b className="st-name">{state.name}</b>
            {state.handle && <span>{state.handle}</span>}
          </div>
        </div>
      </header>

      <ol className="pp-days st-days">
        {view.days.map((day) => (
          <li key={day.key} className={dayClass('pp', day)} style={{ '--cc': `var(--c${(day.index % 3) + 1})` }}>
            <div className="pp-dayhead">
              <span className="pp-dow">{day.dowKo}</span>
              <span className="pp-dowen">{day.dowEn}</span>
              {state.showDates && <span className="pp-date">{day.md}</span>}
            </div>
            {day.off ? (
              <div className="pp-off">
                <span>{state.offLabel}</span>
              </div>
            ) : day.empty ? (
              <div className="pp-off pp-off--tbd">
                <span>미정</span>
              </div>
            ) : (
              <Events day={day} p="pp" />
            )}
            {state.showDates && <span className="pp-big" aria-hidden="true">{day.dd}</span>}
          </li>
        ))}
      </ol>

      <footer className="pp-foot">
        {state.notice && (
          <div className="pp-notice">
            <b>NOTICE</b>
            <span>{state.notice}</span>
          </div>
        )}
        <Platforms view={view} p="pp" />
      </footer>
    </div>
  )
}
