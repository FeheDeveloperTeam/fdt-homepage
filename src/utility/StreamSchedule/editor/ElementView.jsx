import ScheduleImage from '../templates/ScheduleImage'
import { sizeOf } from '../scheduleData'
import { ICONS, fillOf, fontOf, resolveTokens } from './editorDoc'

// 요소 하나의 겉모습. 편집 화면과 PNG 저장이 같은 그림을 쓰도록 상호작용은 넣지 않는다.
const shadowOf = (n, color = '0 0 0') => (n > 0 ? `0 ${n * 0.4}px ${n * 1.2}px rgb(${color} / ${Math.min(0.6, 0.15 + n / 200)})` : 'none')


function ScheduleBlock({ el, state, view }) {
  const font = fontOf(el.font)
  const grid = el.layout === 'grid'
  const days = view.days
  return (
    <div
      className={`fx-sched is-${el.layout}`}
      style={{
        fontFamily: font.family,
        fontSize: el.size,
        color: el.color,
        gap: el.gap,
        '--ed-accent': el.accent,
        '--ed-muted': el.muted,
        '--ed-card': el.cardBg,
        '--ed-radius': `${el.radius}px`,
        ...(grid ? { gridTemplateColumns: `repeat(${el.columns}, minmax(0, 1fr))` } : { gridTemplateRows: `repeat(${days.length}, minmax(0, 1fr))` }),
      }}
    >
      {days.map((d) => (
        <div key={d.key} className={`fx-day${d.off ? ' is-off' : ''}${d.empty ? ' is-empty' : ''}`}>
          <div className="fx-day-head">
            <b>{d.dowKo}</b>
            {el.showDate && state.showDates && <span>{d.md}</span>}
          </div>
          <div className="fx-day-body">
            {d.off ? (
              <span className="fx-off">{state.offLabel || '휴방'}</span>
            ) : d.empty ? (
              <span className="fx-off">미정</span>
            ) : (
              d.events.map((e) => (
                <div key={e.id} className="fx-ev">
                  {e.time && <span className="fx-time">{e.time}</span>}
                  <span className="fx-title">{e.title}</span>
                  {el.showTags && e.tagLabel && <span className="fx-tag">{e.tagLabel}</span>}
                </div>
              ))
            )}
          </div>
        </div>
      ))}
    </div>
  )
}

export default function ElementView({ el, state, view, docSize, editing = false }) {
  switch (el.type) {
    case 'text': {
      const font = fontOf(el.font)
      return (
        <div
          className="fx-text"
          style={{
            fontFamily: font.family,
            fontSize: el.size,
            fontWeight: el.weight,
            fontStyle: el.italic ? 'italic' : 'normal',
            color: el.color,
            textAlign: el.align,
            lineHeight: el.lineHeight / 100,
            letterSpacing: `${el.letterSpacing / 100}em`,
            WebkitTextStroke: el.strokeWidth > 0 ? `${el.strokeWidth}px ${el.strokeColor}` : undefined,
            paintOrder: 'stroke fill',
            textShadow: el.shadow > 0 ? `0 ${el.shadow * 0.15}px ${el.shadow * 0.5}px rgb(0 0 0 / ${Math.min(0.85, 0.25 + el.shadow / 120)})` : 'none',
            visibility: editing ? 'hidden' : undefined,
          }}
        >
          {resolveTokens(el.text, state, view)}
        </div>
      )
    }
    case 'rect':
    case 'ellipse':
      return (
        <div
          className="fx-shape"
          style={{
            background: fillOf(el),
            borderRadius: el.type === 'ellipse' ? '50%' : el.radius,
            border: el.strokeWidth > 0 ? `${el.strokeWidth}px solid ${el.strokeColor}` : 'none',
            boxShadow: shadowOf(el.shadow),
            filter: el.blur > 0 ? `blur(${el.blur}px)` : undefined,
          }}
        />
      )
    case 'icon':
      return (
        <svg className="fx-icon" viewBox="0 0 24 24" preserveAspectRatio="none" style={{ filter: el.shadow > 0 ? `drop-shadow(${shadowOf(el.shadow).replace(/^0 /, '0px ')})` : undefined }}>
          <path d={ICONS[el.icon]?.d || ICONS.star.d} fill={el.fill} />
        </svg>
      )
    case 'image':
      if (!el.src) {
        return (
          <div className="fx-placeholder">
            <span>{el.placeholder ? '자캐·그림 자리' : '그림'}</span>
            <small>오른쪽 「그림 올리기」</small>
          </div>
        )
      }
      return (
        <img
          className="fx-img"
          src={el.src}
          alt=""
          draggable="false"
          style={{
            objectFit: el.fit,
            borderRadius: el.radius,
            transform: el.flip ? 'scaleX(-1)' : undefined,
            filter: el.shadow > 0 ? `drop-shadow(0 ${el.shadow * 0.3}px ${el.shadow * 0.8}px rgb(0 0 0 / 0.45))` : undefined,
          }}
        />
      )
    case 'schedule':
      return <ScheduleBlock el={el} state={state} view={view} />
    case 'template': {
      const sz = sizeOf(docSize)
      return (
        <div className="fx-tpl" style={{ borderRadius: el.radius, boxShadow: shadowOf(el.shadow) }}>
          <div style={{ transform: `scale(${el.w / sz.w}, ${el.h / sz.h})`, transformOrigin: '0 0' }}>
            <ScheduleImage state={{ ...state, char: '' }} templateId={el.templateId} size={docSize} />
          </div>
        </div>
      )
    }
    default:
      return null
  }
}
