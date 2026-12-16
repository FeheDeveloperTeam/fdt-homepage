import { Avatar } from './parts'
import { dayClass } from './util'
import './arcade.css'

const pad = (n, len) => String(n).padStart(len, '0')

// 아케이드 하이스코어: 브라운관 화면 속 점수판. 줄마다 다른 색, 점선 이음, 도트 글꼴.
export default function Arcade({ state, view }) {
  return (
    <div className="st-layer ac-wrap">
      <div className="ac-screen">

        <div className="ac-score" aria-hidden="true">
          <span>
            <b>WEEK</b>
            {pad(view.week, 2)}
          </span>
          <span className="ac-hi">
            <b>DATE</b>
            {view.range}
          </span>
          <span>
            <b>TIME</b>
            {state.timezone || 'KST'}
          </span>
        </div>

        <div className="ac-headline st-headline">{state.title}</div>

        <div className="ac-player">
          <Avatar state={state} view={view} className="ac-avatar" />
          <b className="st-name">{state.name}</b>
          {state.handle && <span className="ac-handle">{state.handle}</span>}
        </div>

        <div className="ac-table">
          <div className="ac-thead" aria-hidden="true">
            <span>DAY</span>
            <span>TIME</span>
            <span>STAGE</span>
          </div>
          <ol className="ac-days st-days">
            {view.days.map((day, i) => (
              <li key={day.key} className={dayClass('ac', day)} style={{ '--row': `var(--c${i + 1})` }}>
                <div className="ac-dayhead">
                  <b>{day.dowEn}</b>
                  {state.showDates && <span>{day.md}</span>}
                </div>
                {day.off || day.empty ? (
                  <div className="ac-off">
                    <span>{day.off ? `GAME OVER · ${state.offLabel}` : 'COMING SOON · 미정'}</span>
                  </div>
                ) : (
                  <ul className="ac-events" data-count={day.events.length}>
                    {day.events.map((e) => (
                      <li key={e.id} className="ac-ev" data-tag={e.tagKey}>
                        <span className="ac-time">{e.time || '--:--'}</span>
                        <span className="ac-title">{e.title}</span>
                        <i className="ac-dots" aria-hidden="true" />
                        {e.tagLabel && <span className="ac-tag">{e.tagLabel}</span>}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ol>
        </div>

        <footer className="ac-foot">
          {state.notice && <p className="ac-notice">{state.notice}</p>}
          {view.platforms.length > 0 && (
            <ul className="ac-platforms">
              {view.platforms.map((pf) => (
                <li key={pf.id}>
                  <span>{pf.label}</span>
                  {pf.text}
                </li>
              ))}
            </ul>
          )}
        </footer>
        <i className="ac-scan" aria-hidden="true" />
      </div>
    </div>
  )
}
