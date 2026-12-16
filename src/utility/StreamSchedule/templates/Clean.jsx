import { Avatar, Events, MoonIcon, Platforms } from './parts'
import { dayClass } from './util'
import './clean.css'

// 클린 카드: 밝은 바탕에 둥근 카드 일곱 장. 어디에 올려도 무난한 기본형.
export default function Clean({ state, view }) {
  return (
    <div className="st-layer c-wrap">
      <header className="c-head">
        <div className="c-titles">
          <span className="c-kicker">
            WEEKLY SCHEDULE <i aria-hidden="true" /> {view.range}
          </span>
          <div className="c-headline">{state.title}</div>
        </div>
        <div className="c-profile">
          <div className="c-who">
            <div className="c-name">{state.name}</div>
            {state.handle && <div className="c-handle">{state.handle}</div>}
          </div>
          <Avatar state={state} view={view} className="c-avatar" />
        </div>
      </header>

      <ol className="c-days">
        {view.days.map((day) => (
          <li key={day.key} className={dayClass('c', day)}>
            <div className="c-dayhead">
              <span className="c-dow">{day.dowKo}</span>
              <span className="c-dowen">{day.dowEn}</span>
              {state.showDates && <span className="c-date">{day.md}</span>}
            </div>
            {day.off ? (
              <div className="c-off">
                <MoonIcon className="c-moon" />
                <span>{state.offLabel}</span>
              </div>
            ) : day.empty ? (
              <div className="c-off c-tbd">미정</div>
            ) : (
              <Events day={day} p="c" />
            )}
            {state.showDates && <span className="c-big" aria-hidden="true">{day.dd}</span>}
          </li>
        ))}
      </ol>

      <footer className="c-foot">
        <div className="c-notice">
          {state.timezone && <b>{state.timezone} 기준</b>}
          <span>{state.notice}</span>
        </div>
        <Platforms view={view} p="c" />
      </footer>
    </div>
  )
}
