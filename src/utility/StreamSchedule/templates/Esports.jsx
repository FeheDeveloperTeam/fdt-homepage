import { Avatar, Platforms } from './parts'
import { dayClass } from './util'
import './esports.css'

// 이스포츠 매치: 리그 중계 그래픽처럼 기울어진 띠, 굵은 기울임 숫자, 대각선 빛줄기.
// 가로형은 두 줄로 네 칸씩 놓고 마지막 칸에 방송 채널을 넣는다.
export default function Esports({ state, view, size }) {
  const wide = size === 'wide'
  return (
    <div className="st-layer es-wrap">
      <div className="es-bg" aria-hidden="true">
        <i className="es-beam es-beam--a" />
        <i className="es-beam es-beam--b" />
        <i className="es-stripes" />
      </div>

      <header className="es-head">
        <div className="es-titles">
          <div className="es-kicker">
            <span>WEEKLY MATCH SCHEDULE</span>
            <b>
              {view.range}
              {state.timezone && ` · ${state.timezone}`}
            </b>
          </div>
          <div className="es-headline st-headline">{state.title}</div>
        </div>
        <div className="es-profile">
          <div className="es-avatar-frame">
            <Avatar state={state} view={view} className="es-avatar" />
          </div>
          <div className="es-id">
            <span className="es-role">STREAMER</span>
            <b className="st-name">{state.name}</b>
            {state.handle && <span className="es-handle">{state.handle}</span>}
          </div>
        </div>
      </header>

      <ol className="es-days st-days">
        {view.days.map((day) => (
          <li key={day.key} className={dayClass('es', day)}>
            <div className="es-dayhead">
              <span className="es-dow">{day.dowEn}</span>
              <span className="es-dowko">
                {day.dowKo}
                {state.showDates && <b>{day.md}</b>}
              </span>
            </div>
            {day.off ? (
              <div className="es-off">
                <b>NO MATCH</b>
                <span>{state.offLabel}</span>
              </div>
            ) : day.empty ? (
              <div className="es-off">
                <b>TBD</b>
                <span>미정</span>
              </div>
            ) : (
              <ul className="es-events" data-count={day.events.length}>
                {day.events.map((e) => (
                  <li key={e.id} className="es-ev" data-tag={e.tagKey}>
                    {e.time && <span className="es-time">{e.time}</span>}
                    <span className="es-title">{e.title}</span>
                    {e.tagLabel && <span className="es-tag">{e.tagLabel}</span>}
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
        {wide && (
          <li className="es-promo">
            <span className="es-promo-label">WATCH LIVE</span>
            {view.platforms.length ? (
              <Platforms view={view} p="es" />
            ) : (
              <b className="es-promo-name">{state.name}</b>
            )}
          </li>
        )}
      </ol>

      {(state.notice || !wide) && (
        <footer className="es-foot">
          {state.notice && (
            <div className="es-notice">
              <b>NOTICE</b>
              <span>{state.notice}</span>
            </div>
          )}
          {!wide && <Platforms view={view} p="es" />}
        </footer>
      )}
    </div>
  )
}
