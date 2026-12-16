import { Avatar, Events, Platforms } from './parts'
import { dayClass } from './util'
import './broadcast.css'

// 온에어 편성표: 방송국 편성표처럼 요일·시간·프로그램·분류 칸, 휴방 날에는 컬러 바, 아래에 자막 띠.
export default function Broadcast({ state, view }) {
  return (
    <div className="st-layer bc-wrap">
      <header className="bc-head">
        <div className="bc-left">
          <span className="bc-lamp">
            <i aria-hidden="true" />
            ON AIR
          </span>
          <div className="bc-headline st-headline">{state.title}</div>
          <div className="bc-sub">
            <b>CH.</b> <span className="st-name">{state.name}</span>
            {state.handle && <span>{state.handle}</span>}
          </div>
        </div>
        <div className="bc-right">
          <div className="bc-screen">
            <Avatar state={state} view={view} className="bc-avatar" />
          </div>
          <div className="bc-range">
            <span>WEEKLY GUIDE</span>
            <b>{view.range}</b>
            {state.timezone && <em>{state.timezone}</em>}
          </div>
        </div>
      </header>

      <section className="bc-table">
        <div className="bc-cols" aria-hidden="true">
          <span>요일</span>
          <span>시간</span>
          <span>프로그램</span>
          <span>분류</span>
        </div>
        <ol className="bc-days st-days">
          {view.days.map((day) => (
            <li key={day.key} className={dayClass('bc', day)}>
              <div className="bc-daycell">
                <span className="bc-dow">{day.dowKo}</span>
                <span className="bc-dowen">
                  {day.dowEn}
                  {state.showDates && <b>{day.md}</b>}
                </span>
              </div>
              {day.off ? (
                <div className="bc-off">
                  <i className="bc-bars" aria-hidden="true" />
                  <span>{state.offLabel}</span>
                  <em>STAND BY</em>
                </div>
              ) : day.empty ? (
                <div className="bc-off">
                  <span>편성 미정</span>
                </div>
              ) : (
                <Events day={day} p="bc" />
              )}
            </li>
          ))}
        </ol>
      </section>

      <footer className="bc-ticker">
        {state.notice && (
          <div className="bc-notice">
            <b>NOTICE</b>
            <span>{state.notice}</span>
          </div>
        )}
        <Platforms view={view} p="bc" />
      </footer>
    </div>
  )
}
