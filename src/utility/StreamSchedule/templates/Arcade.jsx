import { Avatar } from './parts'
import { dayClass } from './util'
import './arcade.css'

// 직접 찍은 도트 그림. X = 바탕색, o = 밝은 부분
const SPRITES = {
  heart: ['.XX...XX.', 'XoXX.XXXX', 'XoXXXXXXX', 'XXXXXXXXX', '.XXXXXXX.', '..XXXXX..', '...XXX...', '....X....'],
  star: ['....X....', '...XXX...', '...XoX...', 'XXXXoXXXX', '.XXXXXXX.', '..XXXXX..', '..XX.XX..', '.XX...XX.'],
  coin: ['..XXXX..', '.XooooX.', 'XooXXooX', 'XooXXooX', 'XooXXooX', 'XooXXooX', '.XooooX.', '..XXXX..'],
  potion: ['...XX...', '...oo...', '..XooX..', '.XooooX.', 'XoXXXXXX', 'XXXXXXXX', 'XXXXXXXX', '.XXXXXX.'],
}

function Sprite({ name, className }) {
  const rows = SPRITES[name]
  const w = rows[0].length
  return (
    <svg className={className} viewBox={`0 0 ${w} ${rows.length}`} shapeRendering="crispEdges" aria-hidden="true">
      {rows.flatMap((row, y) =>
        [...row].map((c, x) =>
          c === '.' ? null : <rect key={`${x}-${y}`} x={x} y={y} width="1.02" height="1.02" fill={c === 'o' ? '#ffffff' : 'currentColor'} opacity={c === 'o' ? 0.85 : 1} />,
        ),
      )}
    </svg>
  )
}

const pad = (n, len) => String(n).padStart(len, '0')

// 아케이드 하이스코어: 브라운관 화면 속 점수판. 줄마다 다른 색, 점선 이음, 도트 그림.
export default function Arcade({ state, view }) {
  const onDays = view.days.filter((d) => !d.off && !d.empty).length
  const shows = view.days.reduce((n, d) => n + d.events.length, 0)
  return (
    <div className="st-layer ac-wrap">
      <div className="ac-screen">
        <i className="ac-glow" aria-hidden="true" />
        <Sprite name="heart" className="ac-sprite ac-sprite--a" />
        <Sprite name="star" className="ac-sprite ac-sprite--b" />
        <Sprite name="coin" className="ac-sprite ac-sprite--c" />
        <Sprite name="potion" className="ac-sprite ac-sprite--d" />

        <div className="ac-score" aria-hidden="true">
          <span>
            <b>1UP</b>
            {pad(shows * 1000, 6)}
          </span>
          <span className="ac-hi">
            <b>HI-SCORE</b>
            {view.year}
            {pad(view.week, 2)}
          </span>
          <span>
            <b>STAGE</b>
            {view.range}
          </span>
        </div>

        <div className="ac-headline st-headline">{state.title}</div>

        <div className="ac-player">
          <Avatar state={state} view={view} className="ac-avatar" />
          <span className="ac-player-label">PLAYER 1</span>
          <b className="st-name">{state.name}</b>
          {state.handle && <span className="ac-handle">{state.handle}</span>}
        </div>

        <div className="ac-table">
          <div className="ac-thead" aria-hidden="true">
            <span>DAY</span>
            <span>TIME</span>
            <span>STAGE</span>
          </div>
          <ol className="ac-days st-days">
            {view.days.map((day, i) => (
              <li key={day.key} className={dayClass('ac', day)} style={{ '--row': `var(--c${i + 1})` }}>
                <div className="ac-dayhead">
                  <b>{day.dowEn}</b>
                  {state.showDates && <span>{day.md}</span>}
                </div>
                {day.off || day.empty ? (
                  <div className="ac-off">
                    <span>{day.off ? `GAME OVER · ${state.offLabel}` : 'COMING SOON · 미정'}</span>
                  </div>
                ) : (
                  <ul className="ac-events" data-count={day.events.length}>
                    {day.events.map((e) => (
                      <li key={e.id} className="ac-ev" data-tag={e.tagKey}>
                        <span className="ac-time">{e.time || '--:--'}</span>
                        <span className="ac-title">{e.title}</span>
                        <i className="ac-dots" aria-hidden="true" />
                        {e.tagLabel && <span className="ac-tag">{e.tagLabel}</span>}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ol>
        </div>

        <footer className="ac-foot">
          <div className="ac-coin">
            <b>INSERT COIN</b>
            <span>CREDIT {pad(onDays, 2)}</span>
          </div>
          {state.notice && <p className="ac-notice">{state.notice}</p>}
          {view.platforms.length > 0 && (
            <ul className="ac-platforms">
              {view.platforms.map((pf) => (
                <li key={pf.id}>
                  <span>{pf.label}</span>
                  {pf.text}
                </li>
              ))}
            </ul>
          )}
        </footer>
        <i className="ac-scan" aria-hidden="true" />
      </div>
    </div>
  )
}
