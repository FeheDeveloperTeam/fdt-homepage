import { Avatar, Events, Platforms } from './parts'
import { dayClass } from './util'
import './hanji.css'

function Cloud({ className }) {
  return (
    <svg className={className} viewBox="0 0 160 80" aria-hidden="true">
      <path
        d="M8 62c0-12 10-20 22-18 2-14 16-22 29-16 6-14 26-18 37-6 14-6 30 2 32 16 14 0 24 10 24 24H8Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M44 44c0-8 10-10 13-3 2 5-4 9-8 6M86 34c2-9 14-9 15-1 1 6-6 9-10 5M122 46c3-7 13-5 12 2-1 5-7 6-9 2" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

// 한지: 미색 종이와 이중 테두리, 붓글씨 같은 제목, 이름을 새긴 붉은 낙관. 요일은 한자(月火水…)로.
export default function Hanji({ state, view }) {
  const seal = state.name.trim() || '방송'
  return (
    <div className="st-layer hj-wrap">
      <i className="hj-frame" aria-hidden="true" />
      <Cloud className="hj-cloud hj-cloud--a" />
      <Cloud className="hj-cloud hj-cloud--b" />

      <header className="hj-head">
        <div className="hj-titles">
          <span className="hj-kicker">
            {view.year}년 {view.month}월 · 방송 일정
          </span>
          <div className="hj-headline">{state.title}</div>
          <div className="hj-range">
            {view.range}
            {state.timezone && <> · {state.timezone} 기준</>}
          </div>
        </div>
        <div className="hj-sign">
          <Avatar state={state} view={view} className="hj-avatar" />
          <div className="hj-seal" style={{ fontSize: seal.length > 4 ? '0.8em' : seal.length > 3 ? '0.95em' : '1.1em' }}>
            <span>{seal.slice(0, 6)}</span>
          </div>
        </div>
      </header>

      <ol className="hj-days">
        {view.days.map((day) => (
          <li key={day.key} className={dayClass('hj', day)}>
            <div className="hj-dayhead">
              <span className="hj-hanja">{day.dowHanja}</span>
              <span className="hj-dowko">
                {day.dowKo}요일
                {state.showDates && <b>{day.md}</b>}
              </span>
            </div>
            {day.off ? (
              <div className="hj-off">
                <span className="hj-rest">休</span>
                <span>{state.offLabel}</span>
              </div>
            ) : day.empty ? (
              <div className="hj-off">
                <span>미정</span>
              </div>
            ) : (
              <Events day={day} p="hj" />
            )}
          </li>
        ))}
      </ol>

      <footer className="hj-foot">
        {state.notice && <div className="hj-notice">{state.notice}</div>}
        <Platforms view={view} p="hj" />
      </footer>
    </div>
  )
}
