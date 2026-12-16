import { Avatar } from './parts'
import { dayClass, seeded } from './util'
import './quest.css'

// 찢어진 종이 가장자리. 요일마다 모양이 다르지만 늘 같은 모양으로 그린다.
function tornEdge(seed) {
  const rand = seeded(seed)
  const j = (n) => (rand() * n).toFixed(2)
  const pts = []
  const steps = 12
  for (let i = 0; i <= steps; i += 1) pts.push(`${((i / steps) * 100).toFixed(2)}% ${j(1.4)}%`)
  for (let i = 1; i <= steps; i += 1) pts.push(`${(100 - +j(1.6)).toFixed(2)}% ${((i / steps) * 100).toFixed(2)}%`)
  for (let i = steps - 1; i >= 0; i -= 1) pts.push(`${((i / steps) * 100).toFixed(2)}% ${(100 - +j(2.2)).toFixed(2)}%`)
  for (let i = steps - 1; i >= 1; i -= 1) pts.push(`${j(1.6)}% ${((i / steps) * 100).toFixed(2)}%`)
  return `polygon(${pts.join(', ')})`
}

const EDGES = Array.from({ length: 7 }, (_, i) => tornEdge(101 + i * 37))
const TILTS = [-1.4, 0.9, -0.6, 1.3, -1.1, 0.7, -0.8]

// 의뢰 게시판: 나무 판자 위에 압정으로 꽂은 양피지 의뢰서. 판타지 RPG 길드 분위기.
export default function Quest({ state, view }) {
  return (
    <div className="st-layer qs-wrap">
      <i className="qs-vignette" aria-hidden="true" />
      <header className="qs-head">
        <div className="qs-sign">
          <i className="qs-nail qs-nail--l" aria-hidden="true" />
          <i className="qs-nail qs-nail--r" aria-hidden="true" />
          <span className="qs-kicker">
            모험가 길드 의뢰 게시판 · {view.range}
            {state.timezone && ` · ${state.timezone}`}
          </span>
          <div className="qs-headline st-headline">{state.title}</div>
        </div>
        <div className="qs-client">
          <i className="qs-pin" aria-hidden="true" />
          <Avatar state={state} view={view} className="qs-avatar" />
          <div className="qs-client-info">
            <span>의뢰인</span>
            <b className="st-name">{state.name}</b>
            {state.handle && <em>{state.handle}</em>}
          </div>
        </div>
      </header>

      <ol className="qs-days st-days">
        {view.days.map((day, i) => (
          <li key={day.key} className={dayClass('qs', day)} style={{ '--tilt': `${TILTS[i]}deg` }}>
            <div className="qs-paper" style={{ clipPath: EDGES[i] }}>
              <div className="qs-dayhead">
                <span className="qs-no">의뢰 №{day.index + 1}</span>
                <b>{day.dowKo}요일</b>
                {state.showDates && <span className="qs-date">{day.md}</span>}
              </div>
              {day.off ? (
                <div className="qs-off">
                  <span className="qs-stamp">{state.offLabel}</span>
                  <p>오늘은 길드 휴무</p>
                </div>
              ) : day.empty ? (
                <div className="qs-off">
                  <p>의뢰 접수 대기 중</p>
                </div>
              ) : (
                <ul className="qs-events" data-count={day.events.length}>
                  {day.events.map((e) => (
                    <li key={e.id} className="qs-ev" data-tag={e.tagKey}>
                      {e.time && <span className="qs-time">{e.time}</span>}
                      <span className="qs-title">{e.title}</span>
                      {e.tagLabel && <span className="qs-tag">{e.tagLabel}</span>}
                    </li>
                  ))}
                </ul>
              )}
              {!day.off && !day.empty && (
                <div className="qs-reward" aria-hidden="true">
                  보상 · 즐거움 +{day.events.length * 100}
                </div>
              )}
            </div>
            <i className="qs-pin" aria-hidden="true" />
          </li>
        ))}
      </ol>

      <footer className="qs-foot">
        {state.notice && (
          <div className="qs-notice">
            <b>공지</b>
            <span>{state.notice}</span>
          </div>
        )}
        {view.platforms.length > 0 && (
          <ul className="qs-platforms">
            {view.platforms.map((pf) => (
              <li key={pf.id}>
                <span>{pf.label}</span>
                {pf.text}
              </li>
            ))}
          </ul>
        )}
      </footer>
    </div>
  )
}
