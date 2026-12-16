import { Avatar } from './parts'
import { dayClass } from './util'
import './inventory.css'

// 방송 분류 → 테두리 색 단계. 하루의 색은 그날 방송 중 가장 높은 단계를 따른다.
const GRADE_OF = {
  tourney: 4, special: 4,
  collab: 3, scrim: 3,
  rank: 2, newgame: 2, content: 2,
  game: 1, music: 1, art: 1, watch: 1, talk: 1, custom: 1,
}
const GRADES = ['common', 'uncommon', 'rare', 'epic', 'legendary']

function gradeOf(day) {
  const n = Math.max(0, ...day.events.map((e) => GRADE_OF[e.tagKey] ?? 0))
  return GRADES[n]
}

// 아이템 인벤토리: 요일마다 아이템 칸 하나. 방송 분류에 따라 테두리 색이 바뀐다.
export default function Inventory({ state, view }) {
  return (
    <div className="st-layer iv-wrap">
      <header className="iv-head">
        <div className="iv-titles">
          <div className="iv-kicker">
            <i aria-hidden="true" />
            INVENTORY · {view.range}
            {state.timezone && ` · ${state.timezone}`}
            <i aria-hidden="true" />
          </div>
          <div className="iv-headline st-headline">{state.title}</div>
        </div>
        <div className="iv-char">
          <div className="iv-portrait">
            <Avatar state={state} view={view} className="iv-avatar" />
          </div>
          <div className="iv-char-info">
            <b className="st-name">{state.name}</b>
            {state.handle && <span>{state.handle}</span>}
          </div>
        </div>
      </header>

      <ol className="iv-days st-days">
        {view.days.map((day) => {
          const blank = day.off || day.empty
          const grade = blank ? null : gradeOf(day)
          return (
            <li key={day.key} className={dayClass('iv', day)} data-grade={grade}>
              <div className="iv-top">
                <div className="iv-slot">
                  <span>{day.dowKo}</span>
                  {state.showDates && <small>{day.md}</small>}
                </div>
                <div className="iv-item">
                  <b className="iv-item-name">{day.off ? '빈 슬롯' : day.empty ? '미정' : `${day.dowKo}요일`}</b>
                  <span className="iv-grade">{day.dowEn}</span>
                </div>
              </div>
              {blank ? (
                <div className="iv-off">{day.off ? state.offLabel : '미정'}</div>
              ) : (
                <ul className="iv-events" data-count={day.events.length}>
                  {day.events.map((e) => (
                    <li key={e.id} className="iv-ev" data-tag={e.tagKey}>
                      {e.time && <span className="iv-time">{e.time}</span>}
                      <span className="iv-title">{e.title}</span>
                      {e.tagLabel && <span className="iv-tag">+ {e.tagLabel}</span>}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          )
        })}
      </ol>

      <footer className="iv-foot">
        {state.notice && (
          <div className="iv-notice">
            <b>아이템 설명</b>
            <span>{state.notice}</span>
          </div>
        )}
        {view.platforms.length > 0 && (
          <div className="iv-where">
            <b>획득처</b>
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
      </footer>
    </div>
  )
}
