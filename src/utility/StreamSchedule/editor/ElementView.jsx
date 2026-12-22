import ScheduleImage from '../templates/ScheduleImage'
import { sizeOf } from '../scheduleData'
import { ICONS, fontOf, resolveTokens, textStyle } from './editorDoc'
import { capFor, cssPaint, dashArray, filterOf, gradientVector, innerShadowOf, svgPaint } from './paint'
import { maskUrl, pathD, shapePath } from './shapes'

// 요소 하나의 겉모습. 편집 화면과 PNG 저장이 같은 그림을 쓰도록 상호작용은 넣지 않는다.
// 바깥 .fx-fxwrap이 효과(그림자·빛·흐림)와 보정(밝기·대비…)을 맡는다.

export function GradientDef({ id, paint }) {
  const stops = [...paint.stops].sort((a, b) => a.p - b.p).map((s, i) => <stop key={i} offset={`${s.p}%`} stopColor={s.c} />)
  if (paint.type === 'radial') {
    return (
      <radialGradient id={id} cx="0.5" cy="0.5" r="0.5">
        {stops}
      </radialGradient>
    )
  }
  const v = gradientVector(paint.angle)
  return (
    <linearGradient id={id} x1={v.x1} y1={v.y1} x2={v.x2} y2={v.y2}>
      {stops}
    </linearGradient>
  )
}

// 일정이 많은 날도 칸 밖으로 잘리지 않게, 가장 빽빽한 날이 들어갈 만큼 글자를 줄이는 비율(0.4~1)
const widthEm = (text) => [...text].reduce((n, ch) => n + (ch === ' ' ? 0.3 : /[\u1100-\uffdc]/.test(ch) ? 0.92 : 0.62), 0)
function fitScale(el, days) {
  if (el.autoFit === false) return 1
  const grid = el.layout === 'grid'
  const rows = grid ? Math.ceil(days.length / el.columns) : days.length
  const cellH = (el.h - el.gap * (rows - 1)) / rows
  const cellW = grid ? (el.w - el.gap * (el.columns - 1)) / el.columns : el.w
  const need = (k) => {
    const em = el.size * k
    const inner = Math.max(1, cellW / em - 1.6)
    const heights = days.map((d) => {
      const n = Math.max(1, d.events.length)
      if (!grid) return 0.7 + Math.max(el.showDate ? 2.1 : 1.3, n * 1.25 + (n - 1) * 0.15)
      const events = d.events.reduce((sum, e) => sum + (e.time || e.end ? 1.35 : 0) + Math.ceil(widthEm(e.title) / inner + 0.04) * 1.25 + (el.showTags && e.tagLabel ? 1.15 : 0), 0)
      return 1.6 + 1.45 + 0.5 + Math.max(1.25, events + (n - 1) * 0.15)
    })
    return Math.max(...heights) * em
  }
  for (let k = 1; k > 0.4; k -= 0.04) if (need(k) <= cellH) return k
  return 0.4
}

function ScheduleBlock({ el, state, view }) {
  const font = fontOf(el.font)
  const grid = el.layout === 'grid'
  const days = view.days
  return (
    <div
      className={`fx-sched is-${el.layout}`}
      style={{
        fontFamily: font.family,
        fontSize: Math.round(el.size * fitScale(el, days) * 10) / 10,
        color: el.color,
        gap: el.gap,
        '--ed-accent': el.accent,
        '--ed-muted': el.muted,
        '--ed-card': el.cardBg,
        '--ed-radius': `${el.radius}px`,
        ...(grid ? { gridTemplateColumns: `repeat(${el.columns}, minmax(0, 1fr))`, gridAutoRows: 'minmax(0, 1fr)' } : { gridTemplateRows: `repeat(${days.length}, minmax(0, 1fr))` }),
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
              <span className="fx-off">
                {state.offLabel || '휴방'}
                {d.offReason && <small className="fx-offwhy">{d.offReason}</small>}
              </span>
            ) : d.empty ? (
              <span className="fx-off">미정</span>
            ) : (
              d.events.map((e) => (
                <div key={e.id} className="fx-ev">
                  {(e.time || e.end) && (
                    <span className="fx-time">
                      {e.time}
                      {e.end && <span className="fx-end"> ~ {e.end}</span>}
                    </span>
                  )}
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

// 굽은 글자: 상자 가로를 지나는 원호 위에 한 줄로 쓴다. curve > 0이면 위로 볼록(∩), < 0이면 아래로 볼록(∪).
function CurvedText({ el, text }) {
  const { w, h } = el
  const s = (el.curve / 100) * (w / 2)
  const a = Math.abs(s) || 0.01
  const r = (a * a + (w / 2) ** 2) / (2 * a)
  const base = h / 2 + el.size * 0.35
  const y0 = s > 0 ? base + a / 2 : base - a / 2
  const d = `M 0 ${y0} A ${r} ${r} 0 0 ${s > 0 ? 1 : 0} ${w} ${y0}`
  const id = `cp-${el.id}`
  const gid = `g-${el.id}`
  const paint = svgPaint(el.fill, gid)
  const anchor = el.align === 'left' ? ['start', '0%'] : el.align === 'right' ? ['end', '100%'] : ['middle', '50%']
  return (
    <svg className="fx-svg" viewBox={`0 0 ${w} ${h}`} width="100%" height="100%" overflow="visible" style={textStyle(el)}>
      <defs>
        <path id={id} d={d} />
        {paint.def && <GradientDef id={gid} paint={el.fill} />}
      </defs>
      <text
        fill={paint.fill}
        stroke={el.stroke.width > 0 ? el.stroke.color : undefined}
        strokeWidth={el.stroke.width > 0 ? el.stroke.width : undefined}
        strokeLinejoin="round"
        paintOrder="stroke fill"
        textAnchor={anchor[0]}
        style={{ textDecoration: textStyle(el).textDecorationLine }}
      >
        <textPath href={`#${id}`} startOffset={anchor[1]}>
          {text.replace(/\s*\n\s*/g, ' ')}
        </textPath>
      </text>
    </svg>
  )
}

function TextView({ el, state, view, editing }) {
  const text = resolveTokens(el.text, state, view)
  if (el.curve) {
    return <div style={{ width: '100%', height: '100%', visibility: editing ? 'hidden' : undefined }}><CurvedText el={el} text={text} /></div>
  }
  const gradient = el.fill.type !== 'solid' && el.fill.type !== 'none'
  const useGradient = gradient && !el.hl.on
  const ink = el.fill.type === 'none' ? 'transparent' : gradient ? (useGradient ? 'transparent' : el.fill.stops[0].c) : el.fill.color
  // 그라데이션 글자는 글자 자체가 투명하고 배경이 비쳐 보이는 것이라, 외곽선을 같이 그리면 안쪽까지 덮인다.
  // 외곽선만 그린 글자를 뒤에 한 겹 더 깐다.
  const outlineBehind = useGradient && el.stroke.width > 0
  return (
    <div
      className={`fx-text is-v-${el.vAlign}`}
      style={{ ...textStyle(el), visibility: editing ? 'hidden' : undefined }}
    >
      {outlineBehind && (
        <div className="fx-text-outline" aria-hidden="true">
          <div className={`fx-text is-v-${el.vAlign}`}>
            <div className="fx-text-body" style={{ color: el.stroke.color, WebkitTextStroke: `${el.stroke.width}px ${el.stroke.color}` }}>
              {text}
            </div>
          </div>
        </div>
      )}
      <div
        className="fx-text-body"
        style={{
          color: ink,
          ...(useGradient ? { backgroundImage: cssPaint(el.fill), WebkitBackgroundClip: 'text', backgroundClip: 'text' } : null),
          WebkitTextStroke: el.stroke.width > 0 && !outlineBehind ? `${el.stroke.width}px ${el.stroke.color}` : undefined,
          paintOrder: 'stroke fill',
        }}
      >
        {el.hl.on ? (
          <span className="fx-hl" style={{ background: el.hl.color, padding: `${el.hl.pad * 0.35}px ${el.hl.pad}px`, borderRadius: el.hl.radius }}>
            {text}
          </span>
        ) : (
          text
        )}
      </div>
    </div>
  )
}

function SvgShape({ el, d, evenOdd = false, viewBox, preserve }) {
  const gid = `g-${el.id}`
  const paint = svgPaint(el.fill, gid)
  const sw = el.stroke?.width || 0
  return (
    <svg className="fx-svg" viewBox={viewBox || `0 0 ${el.w} ${el.h}`} preserveAspectRatio={preserve} width="100%" height="100%" overflow="visible">
      {paint.def && (
        <defs>
          <GradientDef id={gid} paint={el.fill} />
        </defs>
      )}
      <path
        d={d}
        fill={paint.fill}
        fillRule={evenOdd ? 'evenodd' : undefined}
        stroke={sw > 0 ? el.stroke.color : 'none'}
        strokeWidth={sw > 0 ? sw : undefined}
        strokeDasharray={sw > 0 ? dashArray(el.stroke.dash, sw) : undefined}
        strokeLinejoin={el.stroke?.join || 'round'}
        strokeLinecap={capFor(el.stroke?.dash, el.cap)}
        vectorEffect={preserve === 'none' ? 'non-scaling-stroke' : undefined}
      />
    </svg>
  )
}

// 선 끝 모양(화살촉·점·막대)
function capShape(kind, x, y, dir, size, color) {
  if (kind === 'arrow') {
    const back = x - dir * size * 1.15
    return <path d={`M${x} ${y}L${back} ${y - size * 0.7}L${back} ${y + size * 0.7}Z`} fill={color} />
  }
  if (kind === 'dot') return <circle cx={x - dir * size * 0.45} cy={y} r={size * 0.55} fill={color} />
  if (kind === 'bar') return <rect x={x - size * 0.18} y={y - size * 0.8} width={size * 0.36} height={size * 1.6} fill={color} />
  return null
}

function LineView({ el }) {
  const { w, h } = el
  const sw = Math.max(0.5, el.stroke.width)
  const size = Math.max(10, sw * 3)
  const y = h / 2
  const x1 = el.startCap === 'arrow' ? size * 1.05 : el.startCap === 'dot' ? size * 0.45 : 0
  const x2 = el.endCap === 'arrow' ? w - size * 1.05 : el.endCap === 'dot' ? w - size * 0.45 : w
  return (
    <svg className="fx-svg" viewBox={`0 0 ${w} ${h}`} width="100%" height="100%" overflow="visible">
      <line x1={x1} y1={y} x2={x2} y2={y} stroke={el.stroke.color} strokeWidth={sw} strokeLinecap={capFor(el.stroke.dash, el.cap)} strokeDasharray={dashArray(el.stroke.dash, sw)} />
      {capShape(el.startCap, 0, y, -1, size, el.stroke.color)}
      {capShape(el.endCap, w, y, 1, size, el.stroke.color)}
    </svg>
  )
}

function ImageView({ el }) {
  if (!el.src) {
    return (
      <div className="fx-placeholder" style={{ fontSize: Math.max(10, Math.min(40, el.w / 9, el.h / 4)) }}>
        <span>{el.placeholder ? '자캐·그림 자리' : '그림'}</span>
        {el.h > 140 && <small>두 번 눌러 그림 올리기</small>}
      </div>
    )
  }
  const mask = el.mask === 'rounded' || el.mask === 'none' ? null : maskUrl(el.mask)
  const zoom = (el.crop?.zoom ?? 100) / 100
  const pos = `${el.crop?.x ?? 50}% ${el.crop?.y ?? 50}%`
  return (
    <div
      className="fx-imgbox"
      style={{
        borderRadius: el.mask === 'rounded' || el.mask === 'none' ? el.radius : undefined,
        ...(mask ? { WebkitMaskImage: mask, maskImage: mask, WebkitMaskSize: '100% 100%', maskSize: '100% 100%', WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat' } : null),
      }}
    >
      <img
        className="fx-img"
        src={el.src}
        alt=""
        draggable="false"
        style={{ objectFit: el.fit, objectPosition: pos, transform: zoom !== 1 ? `scale(${zoom})` : undefined, transformOrigin: pos }}
      />
    </div>
  )
}

function Content({ el, state, view, docSize, editing }) {
  switch (el.type) {
    case 'text':
      return <TextView el={el} state={state} view={view} editing={editing} />
    case 'rect':
    case 'ellipse': {
      const sw = el.stroke.width
      return (
        <div
          className="fx-shape"
          style={{
            background: cssPaint(el.fill),
            borderRadius: el.type === 'ellipse' ? '50%' : el.radius,
            border: sw > 0 ? `${sw}px ${el.stroke.dash} ${el.stroke.color}` : 'none',
            boxShadow: innerShadowOf(el),
          }}
        />
      )
    }
    case 'shape': {
      const { d, evenOdd } = shapePath(el, el.w, el.h)
      return <SvgShape el={el} d={d} evenOdd={evenOdd} />
    }
    case 'path':
      return <SvgShape el={el} d={pathD(el.pts, el.closed, el.w, el.h)} />
    case 'line':
      return <LineView el={el} />
    case 'icon': {
      const icon = ICONS[el.icon] || ICONS.star
      return <SvgShape el={{ ...el, stroke: { ...el.stroke, width: el.stroke.width } }} d={icon.d} evenOdd={icon.evenOdd} viewBox="0 0 24 24" preserve="none" />
    }
    case 'image':
      return <ImageView el={el} />
    case 'schedule':
      return <ScheduleBlock el={el} state={state} view={view} />
    case 'template': {
      const sz = sizeOf(docSize)
      return (
        <div className="fx-tpl" style={{ borderRadius: el.radius }}>
          <div style={{ transform: `scale(${el.w / sz.w}, ${el.h / sz.h})`, transformOrigin: '0 0' }}>
            <ScheduleImage state={el.showChar && state.char ? state : { ...state, char: '', charSlot: false }} templateId={el.templateId} size={docSize} />
          </div>
        </div>
      )
    }
    default:
      return null
  }
}

export default function ElementView(props) {
  return (
    <div className="fx-fxwrap" style={{ filter: filterOf(props.el) }}>
      <Content {...props} />
    </div>
  )
}

