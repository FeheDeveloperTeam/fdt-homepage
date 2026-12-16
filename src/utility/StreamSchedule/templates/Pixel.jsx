import { Avatar, Events, Platforms } from './parts'
import { dayClass } from './util'
import './pixel.css'

// 픽셀 RPG: 도트 글꼴과 계단식 테두리 창. 방송하는 날 수만큼 차오르는 HP 막대가 붙는다.
export default function Pixel({ state, view }) {
  const onDays = view.days.filter((d) => !d.off && !d.empty).length
  return (
    <div className="st-layer px-wrap">
      <header className="px-head">
        <div className="px-box px-hero">
          <div className="px-portrait">
            <Avatar state={state} view={view} className="px-avatar" />
          </div>
          <div className="px-stats">
            <div className="px-name">
              {state.name} <span>LV.{view.week}</span>
            </div>
            {state.handle && <div className="px-handle">{state.handle}</div>}
            <div className="px-bar">
              <span>HP</span>
              <i style={{ '--fill': `${(onDays / 7) * 100}%` }} />
              <b>
                {onDays}/7
              </b>
            </div>
          </div>
        </div>
        <div className="px-box px-quest">
          <div className="px-label">QUEST LOG · {view.range}</div>
          <div className="px-headline">{state.title}</div>
        </div>
      </header>

      <ol className="px-days">
        {view.days.map((day) => (
          <li key={day.key} className={`px-box ${dayClass('px', day)}`}>
            <div className="px-dayhead">
              <span className="px-dow">{day.dowEn}</span>
              <span className="px-dowko">{day.dowKo}</span>
              {state.showDates && <span className="px-date">{day.md}</span>}
            </div>
            {day.off ? (
              <div className="px-off">
                <span className="px-rest">REST</span>
                <span>{state.offLabel}</span>
              </div>
            ) : day.empty ? (
              <div className="px-off">
                <span className="px-rest">???</span>
                <span>미정</span>
              </div>
            ) : (
              <Events day={day} p="px" />
            )}
            {state.showDates && <span className="px-big" aria-hidden="true">{day.dd}</span>}
          </li>
        ))}
      </ol>

      <footer className="px-foot">
        {state.notice && (
          <div className="px-box px-notice">
            <span className="px-cursor" aria-hidden="true">▶</span>
            {state.notice}
          </div>
        )}
        <Platforms view={view} p="px" />
      </footer>
    </div>
  )
}
