import { Avatar, Events, HeartIcon, Platforms, SparkleIcon, StarIcon } from './parts'
import { dayClass } from './util'
import './planner.css'

// 다이어리: 모눈 노트 위에 마스킹테이프로 붙인 포스트잇, 손글씨, 형광펜 밑줄.
export default function Planner({ state, view }) {
  return (
    <div className="st-layer pl-wrap">
      <div className="pl-holes" aria-hidden="true" />
      <StarIcon className="pl-doodle pl-d1" />
      <HeartIcon className="pl-doodle pl-d2" />
      <SparkleIcon className="pl-doodle pl-d3" />

      <header className="pl-head">
        <div className="pl-titles">
          <span className="pl-kicker">my weekly planner · {view.range}</span>
          <div className="pl-headline st-headline">
            <span>{state.title}</span>
          </div>
        </div>
        <div className="pl-polaroid">
          <i className="pl-tape pl-tape--photo" aria-hidden="true" />
          <Avatar state={state} view={view} className="pl-avatar" />
          <div className="pl-name st-name">{state.name}</div>
          {state.handle && <div className="pl-handle">{state.handle}</div>}
        </div>
      </header>

      <ol className="pl-days st-days">
        {view.days.map((day) => (
          <li key={day.key} className={dayClass('pl', day)} style={{ '--note': `var(--n${(day.index % 4) + 1})` }}>
            <i className="pl-tape" aria-hidden="true" />
            <div className="pl-dayhead">
              <span className="pl-dow">{day.dowKo}</span>
              {state.showDates && <span className="pl-date">{day.md}</span>}
            </div>
            {day.off ? (
              <div className="pl-off">
                <span className="pl-zzz">z z Z</span>
                <span>{state.offLabel}</span>
              </div>
            ) : day.empty ? (
              <div className="pl-off">
                <span>미정 ?</span>
              </div>
            ) : (
              <Events day={day} p="pl" />
            )}
          </li>
        ))}
      </ol>

      <footer className="pl-foot">
        {state.notice && (
          <div className="pl-notice">
            <b>memo.</b> {state.notice}
          </div>
        )}
        <Platforms view={view} p="pl" />
      </footer>
    </div>
  )
}
