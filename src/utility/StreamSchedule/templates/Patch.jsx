import { Avatar } from './parts'
import { dayClass } from './util'
import './patch.css'

function Notes({ state, view }) {
  return (
    <>
      {state.notice && (
        <div className="pt-known">
          <b>알려진 문제</b>
          <p>{state.notice}</p>
        </div>
      )}
      {view.platforms.length > 0 && (
        <div className="pt-where">
          <b>접속 경로</b>
          <ul>
            {view.platforms.map((pf) => (
              <li key={pf.id}>
                <span>{pf.label}</span>
                {pf.text}
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  )
}

// 패치 노트: 게임 런처의 업데이트 소식처럼. 휴방은 「서버 점검」, 공지는 「알려진 문제」.
export default function Patch({ state, view, size }) {
  const wide = size === 'wide'
  const live = view.days.filter((d) => !d.off && !d.empty).length
  const shows = view.days.reduce((n, d) => n + d.events.length, 0)
  const maint = view.days.filter((d) => d.off).length
  const version = `${String(view.year).slice(2)}.${String(view.week).padStart(2, '0')}`
  return (
    <div className="st-layer pt-wrap">
      <section className="pt-hero">
        <i className="pt-hero-art" aria-hidden="true" />
        <div className="pt-hero-top">
          <span className="pt-pill">PATCH NOTES</span>
          <span className="pt-range">
            {view.range}
            {state.timezone && ` · ${state.timezone}`}
          </span>
        </div>
        {wide && (
          <dl className="pt-stats" aria-hidden="true">
            <div>
              <dt>방송일</dt>
              <dd>{live}</dd>
            </div>
            <div>
              <dt>업데이트</dt>
              <dd>{shows}</dd>
            </div>
            <div>
              <dt>점검</dt>
              <dd>{maint}</dd>
            </div>
          </dl>
        )}
        <div className="pt-version" aria-hidden="true">
          <small>VER.</small>
          {version}
        </div>
        <div className="pt-headline st-headline">{state.title}</div>
        <div className="pt-dev">
          <Avatar state={state} view={view} className="pt-avatar" />
          <div>
            <span>패치 담당</span>
            <b className="st-name">{state.name}</b>
            {state.handle && <em>{state.handle}</em>}
          </div>
        </div>
      </section>

      <section className="pt-log">
        <div className="pt-log-head" aria-hidden="true">
          <b>이번 주 변경 사항</b>
          <i />
        </div>
        <ol className="pt-days st-days">
          {view.days.map((day) => (
            <li key={day.key} className={dayClass('pt', day)}>
              <div className="pt-dayhead">
                <b>{day.dowKo}요일</b>
                {state.showDates && <span>{day.md}</span>}
              </div>
              <ul className="pt-events" data-count={Math.max(1, day.events.length)}>
                {day.off ? (
                  <li className="pt-ev pt-ev--off">
                    <span className="pt-tag">점검</span>
                    <span className="pt-title">서버 점검 · {state.offLabel}</span>
                  </li>
                ) : day.empty ? (
                  <li className="pt-ev pt-ev--off">
                    <span className="pt-tag">예정</span>
                    <span className="pt-title">추후 공개</span>
                  </li>
                ) : (
                  day.events.map((e) => (
                    <li key={e.id} className="pt-ev" data-tag={e.tagKey}>
                      <span className="pt-tag">{e.tagLabel || '방송'}</span>
                      {e.time && <span className="pt-time">{e.time}</span>}
                      <span className="pt-title">{e.title}</span>
                    </li>
                  ))
                )}
              </ul>
            </li>
          ))}
          {wide && (state.notice || view.platforms.length > 0) && (
            <li className="pt-extra">
              <Notes state={state} view={view} />
            </li>
          )}
        </ol>
      </section>

      {!wide && (state.notice || view.platforms.length > 0) && (
        <footer className="pt-foot">
          <Notes state={state} view={view} />
        </footer>
      )}
    </div>
  )
}
