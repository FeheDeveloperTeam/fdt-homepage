import { Avatar, Events, HeartIcon, Platforms, SparkleIcon } from './parts'
import { dayClass } from './util'
import './bubble.css'

const DAY_COLORS = ['#ff8fab', '#ffad66', '#ffd25c', '#72d69a', '#66c2ff', '#a38bff', '#ff8fd8']

// 말랑 파스텔: 몽글몽글한 도형, 스티커 같은 제목, 요일마다 다른 색 동그라미.
export default function Bubble({ state, view }) {
  return (
    <div className="st-layer bb-wrap">
      <i className="bb-blob bb-blob--1" aria-hidden="true" />
      <i className="bb-blob bb-blob--2" aria-hidden="true" />
      <i className="bb-blob bb-blob--3" aria-hidden="true" />
      <SparkleIcon className="bb-spark bb-spark--1" />
      <SparkleIcon className="bb-spark bb-spark--2" />
      <SparkleIcon className="bb-spark bb-spark--3" />

      <header className="bb-head">
        <div className="bb-titles">
          <span className="bb-kicker">{view.range}</span>
          <div className="bb-headline">{state.title}</div>
        </div>
        <div className="bb-profile">
          <div className="bb-avatar-wrap">
            <Avatar state={state} view={view} className="bb-avatar" />
            <HeartIcon className="bb-heart" />
          </div>
          <div className="bb-name">{state.name}</div>
          {state.handle && <div className="bb-handle">{state.handle}</div>}
        </div>
      </header>

      <ol className="bb-days">
        {view.days.map((day) => (
          <li key={day.key} className={dayClass('bb', day)} style={{ '--dc': DAY_COLORS[day.dow === 0 ? 6 : day.dow - 1] }}>
            <div className="bb-dayhead">
              <span className="bb-dow">{day.dowKo}</span>
              {state.showDates && <span className="bb-date">{day.md}</span>}
            </div>
            {day.off ? (
              <div className="bb-off">
                <span className="bb-cloud">
                  {state.offLabel}
                  <HeartIcon className="bb-mini-heart" />
                </span>
              </div>
            ) : day.empty ? (
              <div className="bb-off">
                <span className="bb-cloud">미정</span>
              </div>
            ) : (
              <Events day={day} p="bb" />
            )}
            {state.showDates && <span className="bb-big" aria-hidden="true">{day.dd}</span>}
          </li>
        ))}
      </ol>

      <footer className="bb-foot">
        {state.notice && <div className="bb-notice">{state.notice}</div>}
        <Platforms view={view} p="bb" />
      </footer>
    </div>
  )
}
