import { Avatar, Events, Platforms } from './parts'
import { dayClass } from './util'
import './ticket.css'

// 티켓: 하루 한 장씩 뜯어 쓰는 입장권. 절취선과 반원 홈, 바코드, 휴방 날에는 CLOSED 도장.
export default function Ticket({ state, view }) {
  return (
    <div className="st-layer tk-wrap">
      <header className="tk-head">
        <span className="tk-kicker">NOW SHOWING</span>
        <div className="tk-headline st-headline">{state.title}</div>
        <div className="tk-range">{view.range}</div>
        <div className="tk-profile">
          <Avatar state={state} view={view} className="tk-avatar" />
          <div>
            <div className="tk-name st-name">{state.name}</div>
            {state.handle && <div className="tk-handle">{state.handle}</div>}
          </div>
        </div>
        {state.notice && <div className="tk-notice">{state.notice}</div>}
        <Platforms view={view} p="tk" />
      </header>

      <ol className="tk-days st-days">
        {view.days.map((day) => (
          <li key={day.key} className={dayClass('tk', day)}>
            <div className="tk-stub">
              <span className="tk-dow">{day.dowKo}</span>
              <span className="tk-dowen">{day.dowEn}</span>
              {state.showDates && <span className="tk-date">{day.md}</span>}
              <i className="tk-barcode" aria-hidden="true" />
            </div>
            <div className="tk-main">
              <span className="tk-admit">
                ADMIT ONE · NO.{String(day.index + 1).padStart(2, '0')}
                {state.timezone && <> · {state.timezone}</>}
              </span>
              {day.off ? (
                <div className="tk-off">
                  <span className="tk-stamp">CLOSED</span>
                  <span>{state.offLabel}</span>
                </div>
              ) : day.empty ? (
                <div className="tk-off">
                  <span>미정</span>
                </div>
              ) : (
                <Events day={day} p="tk" />
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}
