import { Events, OffWhy, Platforms } from './parts'
import { dayClass } from './util'
import './timeline.css'

// 타임라인: 한 줄로 이어진 선 위에 요일 점. 큰 숫자와 굵은 글자로만 만든 스위스 스타일.
export default function Timeline({ state, view }) {
  return (
    <div className="st-layer tl-wrap">
      <header className="tl-head">
        <div className="tl-titles">
          <span className="tl-kicker">
            WEEK {view.week} <i /> {view.year}
          </span>
          <div className="tl-headline st-headline">{state.title}</div>
        </div>
        <div className="tl-side">
          <div className="tl-profile">
            <div>
              <div className="tl-name st-name">{state.name}</div>
              {state.handle && <div className="tl-handle">{state.handle}</div>}
            </div>
          </div>
          <div className="tl-range">
            {view.range}
            {state.timezone && <span>{state.timezone}</span>}
          </div>
        </div>
      </header>

      <ol className="tl-days st-days">
        {view.days.map((day) => (
          <li key={day.key} className={dayClass('tl', day)}>
            <div className="tl-top">
              <span className="tl-num">{state.showDates ? day.dd : day.dowKo}</span>
              <span className="tl-dow">
                {day.dowEn}
                <b>{day.dowKo}</b>
              </span>
            </div>
            <span className="tl-node" aria-hidden="true" />
            <div className="tl-body">
              {day.off ? (
                <>
                  <div className="tl-off">{state.offLabel}</div>
                  <OffWhy day={day} p="tl" />
                </>
              ) : day.empty ? (
                <div className="tl-off">미정</div>
              ) : (
                <Events day={day} p="tl" />
              )}
            </div>
          </li>
        ))}
      </ol>

      <footer className="tl-foot">
        {state.notice && <div className="tl-notice">{state.notice}</div>}
        <Platforms view={view} p="tl" />
      </footer>
    </div>
  )
}
