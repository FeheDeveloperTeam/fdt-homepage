import { useRef, useState } from 'react'
import { sizeOf } from '../scheduleData'
import ElementView from './ElementView'
import { backgroundStyle, fontOf } from './editorDoc'

const HANDLES = [
  ['nw', -1, -1],
  ['n', 0, -1],
  ['ne', 1, -1],
  ['e', 1, 0],
  ['se', 1, 1],
  ['s', 0, 1],
  ['sw', -1, 1],
  ['w', -1, 0],
]
// 비율을 늘 지키는 요소(템플릿 그림은 출력 비율과 같아야 해서)
const KEEP_RATIO = new Set(['template'])

const rad = (deg) => (deg * Math.PI) / 180

function boundsOf(els) {
  const x0 = Math.min(...els.map((e) => e.x))
  const y0 = Math.min(...els.map((e) => e.y))
  const x1 = Math.max(...els.map((e) => e.x + e.w))
  const y1 = Math.max(...els.map((e) => e.y + e.h))
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }
}

// 움직이는 상자의 왼쪽·가운데·오른쪽(위·가운데·아래)이 캔버스나 다른 요소의 선과 가까우면 붙인다.
function snapAxis(start, size, targets, threshold) {
  const points = [start, start + size / 2, start + size]
  let best = null
  for (const t of targets) {
    for (const p of points) {
      const d = t - p
      if (Math.abs(d) <= threshold && (!best || Math.abs(d) < Math.abs(best.d))) best = { d, line: t }
    }
  }
  return best
}

export default function Canvas({ doc, state, view, zoom, selected, setSelected, change, checkpoint, editingId, setEditingId, pageRef }) {
  const { w: W, h: H } = sizeOf(doc.size)
  const stageRef = useRef(null)
  const [guides, setGuides] = useState([])
  const [marquee, setMarquee] = useState(null)

  const toDoc = (e) => {
    const r = stageRef.current.getBoundingClientRect()
    return { x: (e.clientX - r.left) / zoom, y: (e.clientY - r.top) / zoom }
  }

  // 누른 채 끄는 동안 창 전체에서 움직임을 받는다.
  const drag = (onMove, onUp) => {
    const move = (e) => onMove(e)
    const up = (e) => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      onUp?.(e)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  const snapTargets = (ids) => {
    const xs = [0, W / 2, W]
    const ys = [0, H / 2, H]
    for (const el of doc.els) {
      if (ids.includes(el.id) || el.hidden) continue
      xs.push(el.x, el.x + el.w / 2, el.x + el.w)
      ys.push(el.y, el.y + el.h / 2, el.y + el.h)
    }
    return { xs, ys }
  }

  function startMove(e, el) {
    if (e.button !== 0) return
    e.stopPropagation()
    e.preventDefault() // 끄는 동안 글자가 파랗게 선택되지 않게
    if (editingId) setEditingId(null)
    let ids = selected
    if (e.shiftKey) {
      ids = selected.includes(el.id) ? selected.filter((id) => id !== el.id) : [...selected, el.id]
      setSelected(ids)
      return
    }
    if (!selected.includes(el.id)) {
      ids = [el.id]
      setSelected(ids)
    }
    const movable = doc.els.filter((x) => ids.includes(x.id) && !x.locked)
    if (!movable.length) return
    const p0 = toDoc(e)
    const starts = new Map(movable.map((x) => [x.id, { x: x.x, y: x.y }]))
    const box = boundsOf(movable)
    const targets = snapTargets(ids)
    let moved = false
    drag(
      (ev) => {
        const p = toDoc(ev)
        let dx = p.x - p0.x
        let dy = p.y - p0.y
        if (!moved && Math.hypot(dx, dy) * zoom < 3) return
        if (!moved) checkpoint()
        moved = true
        const lines = []
        if (!ev.altKey) {
          const th = 6 / zoom
          const sx = snapAxis(box.x + dx, box.w, targets.xs, th)
          const sy = snapAxis(box.y + dy, box.h, targets.ys, th)
          if (sx) {
            dx += sx.d
            lines.push({ x: sx.line })
          }
          if (sy) {
            dy += sy.d
            lines.push({ y: sy.line })
          }
        }
        if (ev.shiftKey) {
          if (Math.abs(dx) > Math.abs(dy)) dy = 0
          else dx = 0
        }
        setGuides(lines)
        change(
          (d) => ({
            ...d,
            els: d.els.map((x) => (starts.has(x.id) ? { ...x, x: Math.round(starts.get(x.id).x + dx), y: Math.round(starts.get(x.id).y + dy) } : x)),
          }),
          false,
        )
      },
      () => setGuides([]),
    )
  }

  function startResize(e, el, hx, hy) {
    e.stopPropagation()
    e.preventDefault()
    const p0 = toDoc(e)
    const start = { ...el }
    const cos = Math.cos(rad(-el.rot))
    const sin = Math.sin(rad(-el.rot))
    checkpoint()
    drag((ev) => {
      const p = toDoc(ev)
      const gx = p.x - p0.x
      const gy = p.y - p0.y
      // 요소가 돌아가 있으면 끈 거리도 요소 방향으로 돌려서 센다.
      const lx = gx * cos - gy * sin
      const ly = gx * sin + gy * cos
      let w = Math.max(8, start.w + hx * lx)
      let h = Math.max(8, start.h + hy * ly)
      const keep = KEEP_RATIO.has(el.type) || (ev.shiftKey !== (el.type === 'image' && hx !== 0 && hy !== 0))
      if (keep && hx !== 0 && hy !== 0) {
        const k = Math.max(w / start.w, h / start.h)
        w = start.w * k
        h = start.h * k
      } else if (keep && hx !== 0) h = (w / start.w) * start.h
      else if (keep && hy !== 0) w = (h / start.h) * start.w
      // 잡은 반대쪽 모서리가 제자리에 있도록 가운데를 옮긴다.
      const dcx = (hx * (w - start.w)) / 2
      const dcy = (hy * (h - start.h)) / 2
      const c = Math.cos(rad(el.rot))
      const s = Math.sin(rad(el.rot))
      const cx = start.x + start.w / 2 + dcx * c - dcy * s
      const cy = start.y + start.h / 2 + dcx * s + dcy * c
      change((d) => ({ ...d, els: d.els.map((x) => (x.id === el.id ? { ...x, x: Math.round(cx - w / 2), y: Math.round(cy - h / 2), w: Math.round(w), h: Math.round(h) } : x)) }), false)
    })
  }

  function startRotate(e, el) {
    e.stopPropagation()
    e.preventDefault()
    const cx = el.x + el.w / 2
    const cy = el.y + el.h / 2
    checkpoint()
    drag((ev) => {
      const p = toDoc(ev)
      let deg = (Math.atan2(p.y - cy, p.x - cx) * 180) / Math.PI + 90
      deg = ((deg % 360) + 360) % 360
      if (deg > 180) deg -= 360
      // Shift는 15도씩, 그 밖에는 0·90도 근처에서 붙인다.
      if (ev.shiftKey) deg = Math.round(deg / 15) * 15
      else for (const a of [-180, -90, 0, 90, 180]) if (Math.abs(deg - a) < 3) deg = a
      change((d) => ({ ...d, els: d.els.map((x) => (x.id === el.id ? { ...x, rot: Math.round(deg) } : x)) }), false)
    })
  }

  function startMarquee(e) {
    if (e.button !== 0) return
    e.preventDefault()
    if (editingId) setEditingId(null)
    const p0 = toDoc(e)
    const keep = e.shiftKey ? selected : []
    if (!e.shiftKey) setSelected([])
    drag(
      (ev) => {
        const p = toDoc(ev)
        const box = { x: Math.min(p0.x, p.x), y: Math.min(p0.y, p.y), w: Math.abs(p.x - p0.x), h: Math.abs(p.y - p0.y) }
        setMarquee(box)
        const hit = doc.els
          .filter((el) => !el.hidden && !el.locked && el.x < box.x + box.w && el.x + el.w > box.x && el.y < box.y + box.h && el.y + el.h > box.y)
          .map((el) => el.id)
        setSelected([...new Set([...keep, ...hit])])
      },
      () => setMarquee(null),
    )
  }

  const selEls = doc.els.filter((el) => selected.includes(el.id) && !el.hidden)
  const single = selEls.length === 1 ? selEls[0] : null
  const editing = doc.els.find((el) => el.id === editingId)
  const hs = 11 / zoom // 손잡이 크기(화면 기준 일정)

  return (
    <div className="fx-stage" ref={stageRef} style={{ width: W * zoom, height: H * zoom }}>
      <div style={{ width: W, height: H, transform: `scale(${zoom})`, transformOrigin: '0 0', position: 'relative' }}>
        {/* 저장되는 그림(이 노드만 PNG로 만든다) */}
        <div ref={pageRef} className="fx-page" style={{ width: W, height: H, ...backgroundStyle(doc.bg) }} onPointerDown={startMarquee}>
          {doc.bg.image && (
            <div className="fx-bgimg" style={{ backgroundImage: `url(${doc.bg.image})` }}>
              <i style={{ background: doc.bg.color, opacity: doc.bg.dim / 100 }} />
            </div>
          )}
          {doc.els.map((el) =>
            el.hidden ? null : (
              <div
                key={el.id}
                className={`fx-el fx-el--${el.type}${el.locked ? ' is-locked' : ''}`}
                style={{ left: el.x, top: el.y, width: el.w, height: el.h, transform: el.rot ? `rotate(${el.rot}deg)` : undefined, opacity: el.opacity / 100 }}
                onPointerDown={el.locked ? undefined : (e) => startMove(e, el)}
                onDoubleClick={el.type === 'text' && !el.locked ? () => setEditingId(el.id) : undefined}
              >
                <ElementView el={el} state={state} view={view} docSize={doc.size} editing={el.id === editingId} />
              </div>
            ),
          )}
        </div>

        {/* 고르기 표시·손잡이·맞춤선(저장 그림에는 안 들어감) */}
        <div className="fx-overlay">
          {selEls.map((el) => (
            <div
              key={el.id}
              className="fx-sel"
              style={{ left: el.x, top: el.y, width: el.w, height: el.h, transform: el.rot ? `rotate(${el.rot}deg)` : undefined, borderWidth: 1.5 / zoom }}
            />
          ))}
          {single && !single.locked && !editing && (
            <div
              className="fx-handles"
              style={{ left: single.x, top: single.y, width: single.w, height: single.h, transform: single.rot ? `rotate(${single.rot}deg)` : undefined }}
            >
              {HANDLES.filter(([, hx, hy]) => !(KEEP_RATIO.has(single.type) && (hx === 0 || hy === 0))).map(([key, hx, hy]) => (
                <i
                  key={key}
                  className={`fx-handle is-${key}`}
                  style={{ width: hs, height: hs, left: `calc(${(hx + 1) * 50}% - ${hs / 2}px)`, top: `calc(${(hy + 1) * 50}% - ${hs / 2}px)`, borderWidth: 1.5 / zoom }}
                  onPointerDown={(e) => startResize(e, single, hx, hy)}
                />
              ))}
              <i className="fx-rot-stem" style={{ height: 22 / zoom, top: -22 / zoom, width: 1.5 / zoom }} />
              <i
                className="fx-rot"
                title="돌리기 (Shift: 15도씩)"
                style={{ width: hs * 1.25, height: hs * 1.25, top: -22 / zoom - hs * 0.62, left: `calc(50% - ${hs * 0.62}px)`, borderWidth: 1.5 / zoom }}
                onPointerDown={(e) => startRotate(e, single)}
              />
            </div>
          )}
          {guides.map((g, i) =>
            g.x !== undefined ? (
              <i key={i} className="fx-guide" style={{ left: g.x, top: 0, width: 1 / zoom, height: H }} />
            ) : (
              <i key={i} className="fx-guide" style={{ top: g.y, left: 0, height: 1 / zoom, width: W }} />
            ),
          )}
          {marquee && <i className="fx-marquee" style={{ left: marquee.x, top: marquee.y, width: marquee.w, height: marquee.h, borderWidth: 1 / zoom }} />}
          {editing && <TextEditor el={editing} change={change} checkpoint={checkpoint} onDone={() => setEditingId(null)} />}
        </div>
      </div>
    </div>
  )
}

// 글자 요소를 두 번 눌렀을 때 그 자리에서 고치는 칸. {이름} 같은 낱말은 그대로 보인다.
function TextEditor({ el, change, checkpoint, onDone }) {
  const font = fontOf(el.font)
  const started = useRef(false)
  return (
    <textarea
      className="fx-inline"
      autoFocus
      defaultValue={el.text}
      onFocus={(e) => e.target.select()}
      onChange={(e) => {
        if (!started.current) {
          checkpoint()
          started.current = true
        }
        const text = e.target.value
        change((d) => ({ ...d, els: d.els.map((x) => (x.id === el.id ? { ...x, text } : x)) }), false)
      }}
      onBlur={onDone}
      onKeyDown={(e) => {
        e.stopPropagation()
        if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) onDone()
      }}
      style={{
        left: el.x,
        top: el.y,
        width: el.w,
        height: el.h,
        transform: el.rot ? `rotate(${el.rot}deg)` : undefined,
        fontFamily: font.family,
        fontSize: el.size,
        fontWeight: el.weight,
        fontStyle: el.italic ? 'italic' : 'normal',
        color: el.color,
        textAlign: el.align,
        lineHeight: el.lineHeight / 100,
        letterSpacing: `${el.letterSpacing / 100}em`,
      }}
    />
  )
}
