import { Avatar } from './parts'
import { dayClass } from './util'
import './inventory.css'

// 방송 분류 → 아이템 등급. 하루의 등급은 그날 방송 중 가장 높은 등급을 따른다.
const GRADE_OF = {
  tourney: 4, special: 4,
  collab: 3, scrim: 3,
  rank: 2, newgame: 2, content: 2,
  game: 1, music: 1, art: 1, watch: 1, talk: 1, custom: 1,
}
const GRADES = [
  { id: 'common', ko: '일반', flavor: '평범해 보여도 오늘만 얻을 수 있다.' },
  { id: 'uncommon', ko: '고급', flavor: '함께 보면 효과가 두 배가 된다.' },
  { id: 'rare', ko: '희귀', flavor: '놓치면 다시 구하기 어려운 방송.' },
  { id: 'epic', ko: '영웅', flavor: '여럿이 모일수록 강해지는 시간.' },
  { id: 'legendary', ko: '전설', flavor: '두고두고 이야기될 전설의 방송.' },
]

function gradeOf(day) {
  const n = Math.max(0, ...day.events.map((e) => GRADE_OF[e.tagKey] ?? 0))
  return GRADES[n]
}

// 아이템 인벤토리: 요일마다 아이템 툴팁 한 장. 등급에 따라 테두리·이름 색이 바뀐다.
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
            <em>Lv.{view.week} 스트리머</em>
          </div>
        </div>
      </header>

      <ol className="iv-days st-days">
        {view.days.map((day) => {
          const blank = day.off || day.empty
          const grade = blank ? null : gradeOf(day)
          return (
            <li key={day.key} className={dayClass('iv', day)} data-grade={grade?.id}>
              <div className="iv-top">
                <div className="iv-slot">
                  <span>{day.dowKo}</span>
                  {state.showDates && <small>{day.md}</small>}
                </div>
                <div className="iv-item">
                  <b className="iv-item-name">{day.off ? '빈 슬롯' : day.empty ? '미확인 아이템' : `${day.dowKo}요일의 방송`}</b>
                  <span className="iv-grade">{grade ? `${grade.ko} · ${grade.id.toUpperCase()}` : day.dowEn}</span>
                </div>
              </div>
              {blank ? (
                <div className="iv-off">{day.off ? state.offLabel : '???'}</div>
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
              <div className="iv-flavor" aria-hidden="true">
                <p>{day.off ? '잠시 비어 있는 칸. 다음 주에 다시 채워진다.' : day.empty ? '아직 감정되지 않은 아이템.' : grade.flavor}</p>
                <span>{day.off ? '재충전 중' : '시청자 귀속 · 거래 불가'}</span>
              </div>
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
