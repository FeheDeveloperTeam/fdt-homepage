import { Avatar, Events, Platforms } from './parts'
import { dayClass } from './util'
import './editorial.css'

// 매거진: 명조 큰 제목과 가는 괘선으로 짠 편성표. 넓은 화면에서는 왼쪽 표지 + 오른쪽 표로 나뉜다.
export default function Editorial({ state, view }) {
  return (
    <div className="st-layer ed-wrap">
      <header className="ed-cover">
        <div className="ed-mast">
          <span>THE WEEKLY ON-AIR</span>
          <span>
            VOL.{view.week} · {view.year}
          </span>
        </div>
        <div className="ed-headline st-headline">{state.title}</div>
        <div className="ed-deck">
          {view.range}
          {state.timezone && <> · {state.timezone} 기준</>}
        </div>
        {state.notice && <div className="ed-quote">{state.notice}</div>}
        <figure className="ed-figure">
          <Avatar state={state} view={view} className="ed-avatar" />
          <figcaption>
            <b className="st-name">{state.name}</b>
            {state.handle && <span>{state.handle}</span>}
          </figcaption>
        </figure>
        <div className="ed-stamp" aria-hidden="true">
          <span>ON</span>
          <span>AIR</span>
        </div>
      </header>

      <section className="ed-table">
        <ol className="ed-days st-days">
          {view.days.map((day) => (
            <li key={day.key} className={dayClass('ed', day)}>
              <div className="ed-dayhead">
                <span className="ed-dow">{day.dowEn}</span>
                <span className="ed-dowko">
                  {day.dowKo}요일{state.showDates && <> · {day.md}</>}
                </span>
              </div>
              {day.off ? (
                <div className="ed-off">— {state.offLabel} —</div>
              ) : day.empty ? (
                <div className="ed-off">— 미정 —</div>
              ) : (
                <Events day={day} p="ed" />
              )}
            </li>
          ))}
        </ol>
        <footer className="ed-foot">
          {state.notice && <div className="ed-notice">{state.notice}</div>}
          <Platforms view={view} p="ed" />
        </footer>
      </section>
    </div>
  )
}
