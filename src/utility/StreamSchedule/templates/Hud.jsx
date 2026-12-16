import { Avatar, Platforms } from './parts'
import { dayClass } from './util'
import './hud.css'

// 레이더 위 점 자리(요일마다 하나). 방송이 있는 날은 밝게, 쉬는 날은 흐리게 찍힌다.
const BLIPS = [
  [64, 22], [78, 58], [40, 76], [24, 40], [58, 44], [30, 18], [82, 34],
]

// 모서리 괄호 네 개. 배경 여러 겹(크기 지정)으로 그리면 PNG 저장 때 크기가 빠져 칸 전체가 칠해져서 테두리 조각으로 그린다.
function Corners() {
  return (
    <span className="hd-corners" aria-hidden="true">
      <i className="is-tl" />
      <i className="is-tr" />
      <i className="is-bl" />
      <i className="is-br" />
    </span>
  )
}

// 택티컬 HUD: 작전 브리핑 화면. 가는 격자, 모서리 괄호, 레이더, 작전 번호가 붙은 일정 줄.
export default function Hud({ state, view }) {
  const onDays = view.days.filter((d) => !d.off && !d.empty).length
  return (
    <div className="st-layer hd-wrap">
      <i className="hd-grid" aria-hidden="true" />
      <span className="hd-frame" aria-hidden="true">
        <Corners />
      </span>

      <div className="hd-side">
        <div className="hd-titles">
          <div className="hd-kicker">
            <i aria-hidden="true" />
            OPERATION BRIEFING
            <span>WK-{String(view.week).padStart(2, '0')}</span>
          </div>
          <div className="hd-headline st-headline">{state.title}</div>
          <div className="hd-range">
            {view.year}.{view.range}
            {state.timezone && <span>{state.timezone}</span>}
          </div>
        </div>

        <div className="hd-op">
          <Corners />
          <Avatar state={state} view={view} className="hd-avatar" />
          <div className="hd-op-info">
            <span className="hd-label">OPERATOR</span>
            <b className="st-name">{state.name}</b>
            {state.handle && <span className="hd-handle">{state.handle}</span>}
            <span className="hd-signal" aria-hidden="true">
              {Array.from({ length: 7 }, (_, i) => (
                <i key={i} className={i < onDays ? 'is-on' : ''} />
              ))}
              <em>
                {onDays}/7 ACTIVE
              </em>
            </span>
          </div>
        </div>

        <div className="hd-radar" aria-hidden="true">
          <i className="hd-sweep" />
          {view.days.map((d, i) => (
            <i
              key={d.key}
              className={`hd-blip${d.off || d.empty ? ' is-off' : ''}`}
              style={{ left: `${BLIPS[i][0]}%`, top: `${BLIPS[i][1]}%` }}
            />
          ))}
          <span className="hd-radar-label">SCAN · {view.rangeShort}</span>
        </div>

        <footer className="hd-foot">
          {state.notice && (
            <div className="hd-notice">
              <b>NOTICE</b>
              <span>{state.notice}</span>
            </div>
          )}
          <Platforms view={view} p="hd" />
        </footer>
      </div>

      <ol className="hd-days st-days">
        {view.days.map((day) => (
          <li key={day.key} className={dayClass('hd', day)}>
            <span className="hd-opno">OP-{String(day.index + 1).padStart(2, '0')}</span>
            <div className="hd-dayhead">
              <b>{day.dowEn}</b>
              <span>
                {day.dowKo}
                {state.showDates && ` ${day.md}`}
              </span>
            </div>
            {day.off || day.empty ? (
              <div className="hd-off">
                <span>{day.off ? state.offLabel : '미정'}</span>
              </div>
            ) : (
              <ul className="hd-events" data-count={day.events.length}>
                {day.events.map((e) => (
                  <li key={e.id} className="hd-ev" data-tag={e.tagKey}>
                    {e.time && <span className="hd-time">{e.time}</span>}
                    <span className="hd-title">{e.title}</span>
                    {e.tagLabel && <span className="hd-tag">{e.tagLabel}</span>}
                  </li>
                ))}
              </ul>
            )}
            <span className="hd-status">{day.off ? 'STANDBY' : day.empty ? 'PENDING' : 'READY'}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}
