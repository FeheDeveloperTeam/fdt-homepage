import { Avatar, Events, Platforms } from './parts'
import { dayClass } from './util'
import './aurora.css'

// 오로라 글래스: 번지는 빛 위에 반투명 유리 카드. 얇은 큰 숫자와 그라데이션 제목.
export default function Aurora({ state, view }) {
  return (
    <div className="st-layer au-wrap">
      <header className="au-head">
        <div className="au-titles">
          <span className="au-kicker">THIS WEEK ON STREAM</span>
          <div className="au-headline">{state.title}</div>
          <div className="au-range">
            {view.range}
            {state.timezone && <span>{state.timezone}</span>}
          </div>
        </div>
        <div className="au-profile">
          <div className="au-ring">
            <Avatar state={state} view={view} className="au-avatar" />
          </div>
          <div className="au-name">{state.name}</div>
          {state.handle && <div className="au-handle">{state.handle}</div>}
        </div>
      </header>

      <ol className="au-days">
        {view.days.map((day) => (
          <li key={day.key} className={dayClass('au', day)}>
            <div className="au-dayhead">
              <span className="au-dow">
                {day.dowEn}
                <b>{day.dowKo}</b>
              </span>
              <span className="au-num">{state.showDates ? day.dd : day.dowKo}</span>
            </div>
            {day.off ? (
              <div className="au-off">{state.offLabel}</div>
            ) : day.empty ? (
              <div className="au-off">미정</div>
            ) : (
              <Events day={day} p="au" />
            )}
          </li>
        ))}
      </ol>

      <footer className="au-foot">
        {state.notice && <div className="au-notice">{state.notice}</div>}
        <Platforms view={view} p="au" />
      </footer>
    </div>
  )
}
