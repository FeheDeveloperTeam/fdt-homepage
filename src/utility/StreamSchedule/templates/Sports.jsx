import { OffWhy, Platforms, Time } from './parts'
import { dayClass } from './util'
import { DepthBack } from './Depth'
import './sports.css'

// 스포츠 템플릿: 축구(매치데이 포스터, 잔디 줄무늬와 경기장 선), 야구(구장 전광판, 타순처럼 1~7번), 농구(나무 코트, 샷클락 숫자).
// 세 가지는 뼈대(머리·요일 줄·아래 공지)가 같고 글귀·장식·CSS만 다르다(sports.css의 .st-soccer·.st-baseball·.st-basketball).
const LABELS = {
  soccer: { kicker: 'MATCHDAY', team: 'HOME', off: 'NO MATCH', tbd: 'TBD', notice: '공지' },
  baseball: { kicker: 'WEEKLY LINEUP', team: 'HOME TEAM', off: 'OFF DAY', tbd: '미정', notice: 'NOTICE' },
  basketball: { kicker: 'GAME DAY', team: 'PLAYER', off: 'DAY OFF', tbd: 'TBD', notice: 'NOTICE' },
}

function SportLayout({ sport, state, view }) {
  const L = LABELS[sport]
  return (
    <div className="st-layer sp-wrap">
      <header className="sp-head">
        <div className="sp-titles">
          <div className="sp-kicker">
            <span>{L.kicker}</span>
            <b>
              {view.range}
              {state.timezone && ` · ${state.timezone}`}
            </b>
          </div>
          <div className="sp-headline st-headline">{state.title}</div>
        </div>
        <div className="sp-team">
          <span>{L.team}</span>
          <b className="st-name">{state.name}</b>
          {state.handle && <em>{state.handle}</em>}
        </div>
      </header>

      <ol className="sp-days st-days">
        {view.days.map((day, i) => (
          <li key={day.key} className={dayClass('sp', day)}>
            <div className="sp-date">
              <i className="sp-no">{i + 1}</i>
              <b>{day.dowKo}</b>
              <span>
                {day.dowEn}
                {state.showDates && ` ${day.md}`}
              </span>
            </div>
            {day.off ? (
              <div className="sp-off">
                <b>{L.off}</b>
                <span>{state.offLabel}</span>
                <OffWhy day={day} p="sp" />
              </div>
            ) : day.empty ? (
              <div className="sp-off">
                <b>{L.tbd}</b>
                <span>미정</span>
              </div>
            ) : (
              <ul className="sp-events" data-count={day.events.length}>
                {day.events.map((e) => (
                  <li key={e.id} className="sp-ev" data-tag={e.tagKey}>
                    <Time e={e} p="sp" />
                    <span className="sp-title">{e.title}</span>
                    {e.tagLabel && <span className="sp-tag">{e.tagLabel}</span>}
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ol>

      {(state.notice || view.platforms.length > 0) && (
        <footer className="sp-foot">
          {state.notice ? (
            <div className="sp-notice">
              <b>{L.notice}</b>
              <span>{state.notice}</span>
            </div>
          ) : (
            <span />
          )}
          <Platforms view={view} p="sp" />
        </footer>
      )}
    </div>
  )
}

export function Soccer(props) {
  return <SportLayout sport="soccer" {...props} />
}

export function Baseball(props) {
  return <SportLayout sport="baseball" {...props} />
}

export function Basketball(props) {
  return <SportLayout sport="basketball" {...props} />
}

const r1 = (n) => Math.round(n * 10) / 10

// 경기장 선. 일정 칸 바깥(가장자리·캐릭터 뒤)으로 보이는 부분이 「경기장 위」라는 걸 알려 준다.
// 골대·바스켓 쪽은 캐릭터 반대편에 둔다.
function Markings({ layout, w, h, side }) {
  const u = Math.min(w, h) / 1080
  const sw = r1(5 * u)
  const far = side === 'right' ? 0 : w
  const dir = side === 'right' ? 1 : -1
  if (layout === 'soccer') {
    const box = { w: Math.min(w * 0.16, 330 * u), h: h * 0.62 }
    const small = { w: box.w * 0.38, h: h * 0.3 }
    const spotX = far + dir * box.w * 0.72
    return (
      <svg className="sp-lines" viewBox={`0 0 ${w} ${h}`} width={w} height={h} aria-hidden="true">
        <line x1={r1(w / 2)} y1="0" x2={r1(w / 2)} y2={h} strokeWidth={sw} />
        <circle cx={r1(w / 2)} cy={r1(h / 2)} r={r1(h * 0.2)} strokeWidth={sw} />
        <circle className="sp-spot" cx={r1(w / 2)} cy={r1(h / 2)} r={r1(9 * u)} />
        <rect x={r1(dir < 0 ? w - box.w : 0)} y={r1((h - box.h) / 2)} width={r1(box.w)} height={r1(box.h)} strokeWidth={sw} />
        <rect x={r1(dir < 0 ? w - small.w : 0)} y={r1((h - small.h) / 2)} width={r1(small.w)} height={r1(small.h)} strokeWidth={sw} />
        <circle className="sp-spot" cx={r1(spotX)} cy={r1(h / 2)} r={r1(8 * u)} />
        <path d={`M${r1(far + dir * box.w)} ${r1(h / 2 - h * 0.11)}A${r1(h * 0.2)} ${r1(h * 0.2)} 0 0 ${dir < 0 ? 0 : 1} ${r1(far + dir * box.w)} ${r1(h / 2 + h * 0.11)}`} strokeWidth={sw} />
      </svg>
    )
  }
  if (layout === 'basketball') {
    const key = { w: Math.min(w * 0.2, 400 * u), h: h * 0.34 }
    const arc = h * 0.46
    return (
      <svg className="sp-lines" viewBox={`0 0 ${w} ${h}`} width={w} height={h} aria-hidden="true">
        <rect className="sp-paint" x={r1(dir < 0 ? w - key.w : 0)} y={r1((h - key.h) / 2)} width={r1(key.w)} height={r1(key.h)} strokeWidth={sw} />
        <path d={`M${r1(far)} ${r1(h / 2 - arc)}A${r1(arc)} ${r1(arc)} 0 0 ${dir < 0 ? 0 : 1} ${r1(far)} ${r1(h / 2 + arc)}`} strokeWidth={sw} />
        <path d={`M${r1(far + dir * key.w)} ${r1(h / 2 - key.h / 2)}A${r1(key.h / 2)} ${r1(key.h / 2)} 0 0 ${dir < 0 ? 0 : 1} ${r1(far + dir * key.w)} ${r1(h / 2 + key.h / 2)}`} strokeWidth={sw} />
        <line x1={r1(w / 2)} y1="0" x2={r1(w / 2)} y2={h} strokeWidth={sw} />
        <circle cx={r1(w / 2)} cy={r1(h / 2)} r={r1(h * 0.17)} strokeWidth={sw} />
      </svg>
    )
  }
  return null
}

// 스포츠 템플릿 바탕: 경기장 선 + 빛과 깊이(Depth.jsx)
export function SportBack(props) {
  return (
    <>
      <div className="st-backdrop" aria-hidden="true">
        <Markings {...props} />
      </div>
      <DepthBack {...props} />
    </>
  )
}
