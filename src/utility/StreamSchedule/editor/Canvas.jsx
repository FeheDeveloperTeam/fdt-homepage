import { useEffect, useRef, useState } from 'react'
import { sizeOf } from '../scheduleData'
import ElementView from './ElementView'
import { backgroundStyle, makeElement, scaleElement, textStyle } from './editorDoc'
import { filterOf, normalizePaint } from './paint'
import { fitPath, pathD, smoothStroke } from './shapes'
import { DRAW_TOOLS, withGroups } from './tools'

// 캔버스: 요소 그리기 + 고르기·옮기기·크기·회전, 도구(글자·사각형·원·도형·선·펜·붓)로 끌어서 만들기,
// 패스 점 편집, 그룹, 여러 개 한꺼번에 크기 바꾸기, 맞춤선·격자.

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

const elTransform = (el) => {
  const parts = []
  if (el.rot) parts.push(`rotate(${el.rot}deg)`)
  if (el.flipX || el.flipY) parts.push(`scale(${el.flipX ? -1 : 1}, ${el.flipY ? -1 : 1})`)
  return parts.length ? parts.join(' ') : undefined
}

export default function Canvas({
  doc,
  state,
  view,
  zoom,
  selected,
  setSelected,
  change,
  checkpoint,
  editingId,
  setEditingId,
  pageRef,
  tool,
  setTool,
  toolOpts,
  grid,
  panning,
  nodeEditId,
  setNodeEditId,
  onContext,
}) {
  const { w: W, h: H } = sizeOf(doc.size)
  const u = Math.min(W, H) / 1080
  const stageRef = useRef(null)
  const [guides, setGuides] = useState([])
  const [marquee, setMarquee] = useState(null)
  const [draft, setDraft] = useState(null) // 끌어서 만드는 중인 상자 / 붓 선
  const [pen, setPen] = useState([]) // 펜으로 찍는 중인 점(문서 좌표)
  const [hover, setHover] = useState(null) // 펜 미리보기용 커서 / 마우스가 올라간 요소
  const [hoverId, setHoverId] = useState(null)
  const [nodeSel, setNodeSel] = useState(null) // 점 편집에서 고른 점 번호
  const penRef = useRef(pen)
  penRef.current = pen

  const toDoc = (e) => {
    const r = stageRef.current.getBoundingClientRect()
    return { x: (e.clientX - r.left) / zoom, y: (e.clientY - r.top) / zoom }
  }
  const snapGrid = (v) => (grid.snap ? Math.round(v / grid.size) * grid.size : v)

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

  const addElement = (el, select = true) => {
    change((d) => ({ ...d, els: [...d.els, el] }))
    if (select) setSelected([el.id])
  }

  // ── 펜: 다 찍으면 패스 요소로 ──
  const finishPen = (closed = false) => {
    const pts = penRef.current
    setPen([])
    setHover(null)
    if (pts.length < 2) return
    const fit = fitPath(pts)
    const el = makeElement('path', doc.size, {
      ...fit,
      x: Math.round(fit.x),
      y: Math.round(fit.y),
      w: Math.round(fit.w),
      h: Math.round(fit.h),
      closed,
      fill: closed && toolOpts.penFill ? normalizePaint(toolOpts.fill) : normalizePaint({ type: 'none' }),
      stroke: { color: toolOpts.stroke, width: toolOpts.strokeWidth, dash: 'solid', join: 'round' },
      name: closed ? '펜 도형' : '펜 선',
    })
    addElement(el)
    setTool('select')
  }

  useEffect(() => {
    if (tool !== 'pen') return undefined
    const onKey = (e) => {
      if (!penRef.current.length) return
      if (e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        finishPen(false)
      } else if (e.key === 'Backspace' || e.key === 'Delete') {
        e.preventDefault()
        e.stopPropagation()
        setPen((p) => p.slice(0, -1))
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  })

  // 도구를 바꾸면 찍던 펜 점은 패스로 마무리한다.
  const finishPenRef = useRef(null)
  finishPenRef.current = finishPen
  useEffect(() => {
    if (tool !== 'pen' && penRef.current.length) finishPenRef.current(false)
  }, [tool])

  // ── 고르기·옮기기 ──
  function startMove(e, el) {
    if (e.button !== 0 || panning) return
    e.stopPropagation()
    e.preventDefault() // 끄는 동안 글자가 파랗게 선택되지 않게
    if (editingId) setEditingId(null)
    if (nodeEditId && nodeEditId !== el.id) setNodeEditId(null)
    const deep = e.ctrlKey || e.metaKey // Ctrl을 누르면 그룹 안의 하나만
    const own = deep ? [el.id] : withGroups(doc.els, [el.id])
    let ids = selected
    if (e.shiftKey) {
      ids = own.every((id) => selected.includes(id)) ? selected.filter((id) => !own.includes(id)) : [...new Set([...selected, ...own])]
      setSelected(ids)
      return
    }
    if (!selected.includes(el.id) || deep) {
      ids = own
      setSelected(ids)
    }
    const movable = doc.els.filter((x) => ids.includes(x.id) && !x.locked)
    if (!movable.length) return
    const p0 = toDoc(e)
    const starts = new Map(movable.map((x) => [x.id, { x: x.x, y: x.y }]))
    const box = boundsOf(movable)
    const targets = snapTargets(ids)
    let moved = false
    // Alt를 누른 채 끌면 복제해서 옮긴다.
    let cloned = false
    drag(
      (ev) => {
        const p = toDoc(ev)
        let dx = p.x - p0.x
        let dy = p.y - p0.y
        if (!moved && Math.hypot(dx, dy) * zoom < 3) return
        if (!moved) {
          checkpoint()
          if (ev.altKey && !cloned) {
            cloned = true
            const tag = Date.now().toString(36)
            change((d) => ({ ...d, els: d.els.flatMap((x) => (starts.has(x.id) ? [{ ...x, id: `${x.id}-c${tag}`, groupId: x.groupId ? `${x.groupId}-c${tag}` : null }, x] : [x])) }), false)
          }
        }
        moved = true
        const lines = []
        if (grid.snap) {
          dx = snapGrid(box.x + dx) - box.x
          dy = snapGrid(box.y + dy) - box.y
        } else if (!ev.altKey) {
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
      let w = Math.max(4, start.w + hx * lx)
      let h = Math.max(4, start.h + hy * ly)
      const natural = el.type === 'template' || el.lockRatio || (el.type === 'image' && hx !== 0 && hy !== 0)
      const keep = el.type === 'template' || (ev.shiftKey ? !natural : natural)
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
      // 글자는 Alt를 누르고 끌면 글자 크기도 같이
      const extra = el.type === 'text' && ev.altKey ? { size: Math.max(6, Math.round(start.size * (keep ? w / start.w : Math.max(w / start.w, h / start.h)))) } : null
      change((d) => ({ ...d, els: d.els.map((x) => (x.id === el.id ? { ...x, x: Math.round(cx - w / 2), y: Math.round(cy - h / 2), w: Math.round(w), h: Math.round(h), ...extra } : x)) }), false)
    })
  }

  // 여러 개(또는 그룹)를 한꺼번에: 반대쪽 모서리를 기준으로 비율을 지키며 키우고 줄인다.
  function startGroupScale(e, box, hx, hy, els) {
    e.stopPropagation()
    e.preventDefault()
    const ox = hx > 0 ? box.x : box.x + box.w
    const oy = hy > 0 ? box.y : box.y + box.h
    const starts = new Map(els.map((el) => [el.id, el]))
    checkpoint()
    drag((ev) => {
      const p = toDoc(ev)
      const k = Math.max(0.05, Math.max(Math.abs(p.x - ox) / box.w, Math.abs(p.y - oy) / box.h))
      change((d) => ({ ...d, els: d.els.map((x) => (starts.has(x.id) ? scaleElement(starts.get(x.id), k, k, k, ox, oy) : x)) }), false)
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
    if (e.button !== 0 || panning) return
    e.preventDefault()
    if (editingId) setEditingId(null)
    if (nodeEditId) setNodeEditId(null)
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
        setSelected(withGroups(doc.els, [...new Set([...keep, ...hit])]))
      },
      () => setMarquee(null),
    )
  }

  // ── 도구로 만들기 ──
  function startTool(e) {
    if (e.button !== 0 || panning) return
    e.preventDefault()
    e.stopPropagation()
    const raw0 = toDoc(e)
    const p0 = { x: snapGrid(raw0.x), y: snapGrid(raw0.y) }

    if (tool === 'pen') {
      const pts = penRef.current
      if (pts.length > 2 && Math.hypot(pts[0].x - raw0.x, pts[0].y - raw0.y) * zoom < 10) {
        finishPen(true)
        return
      }
      const index = pts.length
      setPen([...pts, { x: p0.x, y: p0.y }])
      drag((ev) => {
        const p = toDoc(ev)
        if (Math.hypot(p.x - p0.x, p.y - p0.y) * zoom < 3) return
        setPen((cur) => cur.map((q, i) => (i === index ? { x: p0.x, y: p0.y, ox: p.x, oy: p.y, ix: 2 * p0.x - p.x, iy: 2 * p0.y - p.y } : q)))
      })
      return
    }

    if (tool === 'brush') {
      const raw = [raw0]
      setDraft({ kind: 'brush', pts: raw })
      drag(
        (ev) => {
          const p = toDoc(ev)
          const last = raw.at(-1)
          if (Math.hypot(p.x - last.x, p.y - last.y) * zoom < 2) return
          raw.push(p)
          setDraft({ kind: 'brush', pts: [...raw] })
        },
        () => {
          setDraft(null)
          if (raw.length < 2) raw.push({ x: raw0.x + 0.5, y: raw0.y + 0.5 })
          const smooth = smoothStroke(raw, Math.max(0.8, 1.4 / zoom))
          const pad = toolOpts.brushWidth / 2
          const fit = fitPath(smooth, Math.max(4, pad))
          addElement(
            makeElement('path', doc.size, {
              ...fit,
              x: Math.round(fit.x * 10) / 10,
              y: Math.round(fit.y * 10) / 10,
              stroke: { color: toolOpts.brushColor, width: toolOpts.brushWidth, dash: 'solid', join: 'round' },
              opacity: toolOpts.brushOpacity,
              cap: 'round',
              name: '붓',
            }),
            false,
          )
        },
      )
      return
    }

    // 사각형·원·도형·글자·선: 끌어서 크기를 정한다(그냥 누르면 기본 크기).
    let last = p0
    let mods = { shift: false, alt: false }
    const boxOf = (p) => {
      let w = p.x - p0.x
      let h = p.y - p0.y
      if (mods.shift && tool !== 'line') {
        const s = Math.max(Math.abs(w), Math.abs(h))
        w = Math.sign(w || 1) * s
        h = Math.sign(h || 1) * s
      }
      if (mods.alt) return { x: p0.x - Math.abs(w), y: p0.y - Math.abs(h), w: Math.abs(w) * 2, h: Math.abs(h) * 2 }
      return { x: Math.min(p0.x, p0.x + w), y: Math.min(p0.y, p0.y + h), w: Math.abs(w), h: Math.abs(h) }
    }
    drag(
      (ev) => {
        const raw = toDoc(ev)
        let p = { x: snapGrid(raw.x), y: snapGrid(raw.y) }
        mods = { shift: ev.shiftKey, alt: ev.altKey }
        if (tool === 'line' && ev.shiftKey) {
          // Shift: 45도 단위
          const a = Math.round(Math.atan2(p.y - p0.y, p.x - p0.x) / (Math.PI / 4)) * (Math.PI / 4)
          const len = Math.hypot(p.x - p0.x, p.y - p0.y)
          p = { x: p0.x + Math.cos(a) * len, y: p0.y + Math.sin(a) * len }
        }
        last = p
        setDraft(tool === 'line' ? { kind: 'line', a: p0, b: p } : { kind: 'box', ...boxOf(p), ellipse: tool === 'ellipse' })
      },
      () => {
        setDraft(null)
        const moved = Math.hypot(last.x - p0.x, last.y - p0.y) * zoom > 4
        let el
        if (tool === 'line') {
          const b = moved ? last : { x: p0.x + 400 * u, y: p0.y }
          const len = Math.max(8, Math.hypot(b.x - p0.x, b.y - p0.y))
          const sw = toolOpts.strokeWidth
          const h = Math.max(sw * 4, 24)
          const cx = (p0.x + b.x) / 2
          const cy = (p0.y + b.y) / 2
          el = makeElement('line', doc.size, {
            x: Math.round(cx - len / 2),
            y: Math.round(cy - h / 2),
            w: Math.round(len),
            h: Math.round(h),
            rot: Math.round((Math.atan2(b.y - p0.y, b.x - p0.x) * 180) / Math.PI),
            stroke: { color: toolOpts.stroke, width: sw, dash: 'solid', join: 'round' },
            endCap: toolOpts.lineEnd,
          })
        } else {
          const extra = tool === 'shape' ? { kind: toolOpts.shapeKind } : {}
          const fresh = makeElement(tool, doc.size, extra)
          const box = moved ? boxOf(last) : { x: p0.x, y: p0.y, w: fresh.w, h: fresh.h }
          el = { ...fresh, x: Math.round(box.x), y: Math.round(box.y), w: Math.max(8, Math.round(box.w)), h: Math.max(8, Math.round(box.h)) }
          if (tool !== 'text') el.fill = normalizePaint(toolOpts.fill)
          if (tool === 'text') el.fill = normalizePaint(toolOpts.textColor)
        }
        addElement(el)
        setTool('select')
        if (tool === 'text') setEditingId(el.id)
      },
    )
  }

  // ── 패스 점 편집 ──
  const nodeEl = nodeEditId ? doc.els.find((el) => el.id === nodeEditId && el.type === 'path') : null
  // 문서 좌표 → 요소 안쪽 비율 좌표(회전·뒤집기 되돌림)
  const toLocal = (el, p) => {
    const cx = el.x + el.w / 2
    const cy = el.y + el.h / 2
    const c = Math.cos(rad(-el.rot))
    const s = Math.sin(rad(-el.rot))
    let lx = (p.x - cx) * c - (p.y - cy) * s
    let ly = (p.x - cx) * s + (p.y - cy) * c
    if (el.flipX) lx = -lx
    if (el.flipY) ly = -ly
    return { u: (lx + el.w / 2) / el.w, v: (ly + el.h / 2) / el.h }
  }
  // 점을 옮긴 뒤 상자를 점에 맞게 다시 잡는다(돌아간 요소도 제자리에 보이게).
  const refit = (el, pts) => {
    const abs = pts.map((p) => ({
      x: p.x * el.w,
      y: p.y * el.h,
      ...(p.ix !== undefined ? { ix: p.ix * el.w, iy: p.iy * el.h } : null),
      ...(p.ox !== undefined ? { ox: p.ox * el.w, oy: p.oy * el.h } : null),
    }))
    const fit = fitPath(abs)
    let dx = fit.x + fit.w / 2 - el.w / 2
    let dy = fit.y + fit.h / 2 - el.h / 2
    if (el.flipX) dx = -dx
    if (el.flipY) dy = -dy
    const c = Math.cos(rad(el.rot))
    const s = Math.sin(rad(el.rot))
    const ncx = el.x + el.w / 2 + dx * c - dy * s
    const ncy = el.y + el.h / 2 + dx * s + dy * c
    return { ...el, pts: fit.pts, x: ncx - fit.w / 2, y: ncy - fit.h / 2, w: fit.w, h: fit.h }
  }

  function startNodeDrag(e, el, index, part) {
    e.stopPropagation()
    e.preventDefault()
    setNodeSel(index)
    const startPts = el.pts.map((p) => ({ ...p }))
    const l0 = toLocal(el, toDoc(e))
    checkpoint()
    drag(
      (ev) => {
        const l = toLocal(el, toDoc(ev))
        const du = l.u - l0.u
        const dv = l.v - l0.v
        const pts = startPts.map((p, i) => {
          if (i !== index) return p
          if (part === 'anchor') {
            const q = { ...p, x: p.x + du, y: p.y + dv }
            if (p.ix !== undefined) Object.assign(q, { ix: p.ix + du, iy: p.iy + dv })
            if (p.ox !== undefined) Object.assign(q, { ox: p.ox + du, oy: p.oy + dv })
            return q
          }
          const key = part === 'in' ? ['ix', 'iy'] : ['ox', 'oy']
          const other = part === 'in' ? ['ox', 'oy'] : ['ix', 'iy']
          const q = { ...p, [key[0]]: p[key[0]] + du, [key[1]]: p[key[1]] + dv }
          // 반대쪽 손잡이도 마주 보게(Alt를 누르면 따로)
          if (!ev.altKey && p[other[0]] !== undefined) Object.assign(q, { [other[0]]: 2 * p.x - q[key[0]], [other[1]]: 2 * p.y - q[key[1]] })
          return q
        })
        change((d) => ({ ...d, els: d.els.map((x) => (x.id === el.id ? { ...x, pts } : x)) }), false)
      },
      () => change((d) => ({ ...d, els: d.els.map((x) => (x.id === el.id ? refit(x, x.pts) : x)) }), false),
    )
  }

  // 점 두 번 누르기: 곡선 점 ↔ 꺾인 점
  function toggleNode(el, index) {
    const pts = el.pts.map((p, i) => {
      if (i !== index) return p
      if (p.ix !== undefined || p.ox !== undefined) return { x: p.x, y: p.y }
      const prev = el.pts[i - 1] ?? el.pts.at(-1)
      const next = el.pts[i + 1] ?? el.pts[0]
      const tx = (next.x - prev.x) / 6
      const ty = (next.y - prev.y) / 6
      return { x: p.x, y: p.y, ix: p.x - tx, iy: p.y - ty, ox: p.x + tx, oy: p.y + ty }
    })
    change((d) => ({ ...d, els: d.els.map((x) => (x.id === el.id ? refit(x, pts) : x)) }))
  }

  useEffect(() => {
    if (!nodeEl) return undefined
    const onKey = (e) => {
      if ((e.key === 'Delete' || e.key === 'Backspace') && nodeSel !== null && nodeEl.pts.length > 2) {
        e.preventDefault()
        e.stopPropagation()
        const pts = nodeEl.pts.filter((_, i) => i !== nodeSel)
        setNodeSel(null)
        change((d) => ({ ...d, els: d.els.map((x) => (x.id === nodeEl.id ? refit(x, pts) : x)) }))
      } else if (e.key === 'Escape' || e.key === 'Enter') {
        e.preventDefault()
        e.stopPropagation()
        setNodeEditId(null)
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  })

  const selEls = doc.els.filter((el) => selected.includes(el.id) && !el.hidden)
  const single = selEls.length === 1 ? selEls[0] : null
  const multi = selEls.length > 1 ? selEls.filter((el) => !el.locked) : []
  const multiBox = multi.length > 1 ? boundsOf(multi) : null
  const editing = doc.els.find((el) => el.id === editingId)
  const hoverEl = hoverId && !selected.includes(hoverId) ? doc.els.find((el) => el.id === hoverId) : null
  const hs = 11 / zoom // 손잡이 크기(화면 기준 일정)
  const drawing = DRAW_TOOLS.has(tool)

  return (
    <div
      className={`fx-stage${drawing ? ` is-tool is-tool-${tool}` : ''}${panning ? ' is-panning' : ''}`}
      ref={stageRef}
      style={{ width: W * zoom, height: H * zoom }}
      onContextMenu={(e) => {
        e.preventDefault()
        onContext?.(e, null)
      }}
    >
      <div style={{ width: W, height: H, transform: `scale(${zoom})`, transformOrigin: '0 0', position: 'relative' }}>
        {/* 저장되는 그림(이 노드만 PNG로 만든다) */}
        <div ref={pageRef} className="fx-page" style={{ width: W, height: H, ...backgroundStyle(doc.bg) }} onPointerDown={startMarquee}>
          {doc.bg.image && (
            <div className="fx-bgimg">
              <div className="fx-bgimg-pic" style={{ backgroundImage: `url(${doc.bg.image})`, filter: filterOf({ adj: doc.bg.imageAdj, fx: { blur: doc.bg.imageBlur } }) }} />
              <i style={{ background: doc.bg.fill.type === 'solid' ? doc.bg.fill.color : doc.bg.fill.stops[0].c, opacity: doc.bg.dim / 100 }} />
            </div>
          )}
          {doc.els.map((el) =>
            el.hidden ? null : (
              <div
                key={el.id}
                className={`fx-el fx-el--${el.type}${el.locked ? ' is-locked' : ''}`}
                style={{
                  left: el.x,
                  top: el.y,
                  width: el.w,
                  height: el.h,
                  transform: elTransform(el),
                  opacity: el.opacity / 100,
                  mixBlendMode: el.blend !== 'normal' ? el.blend : undefined,
                }}
                onPointerDown={el.locked ? undefined : (e) => startMove(e, el)}
                onPointerEnter={() => setHoverId(el.id)}
                onPointerLeave={() => setHoverId((id) => (id === el.id ? null : id))}
                onContextMenu={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  if (!el.locked && !selected.includes(el.id)) setSelected(withGroups(doc.els, [el.id]))
                  onContext?.(e, el.id)
                }}
                onDoubleClick={
                  el.locked
                    ? undefined
                    : el.type === 'text'
                      ? () => setEditingId(el.id)
                      : el.type === 'path'
                        ? () => {
                            setSelected([el.id])
                            setNodeEditId(el.id)
                          }
                        : undefined
                }
              >
                <ElementView el={el} state={state} view={view} docSize={doc.size} editing={el.id === editingId} />
              </div>
            ),
          )}
        </div>

        {/* 고르기 표시·손잡이·맞춤선·도구(저장 그림에는 안 들어감) */}
        <div className="fx-overlay">
          {grid.show && <i className="fx-grid" style={{ backgroundSize: `${grid.size}px ${grid.size}px`, '--gl': `${1 / zoom}px` }} />}
          {hoverEl && !drawing && (
            <div className="fx-hover" style={{ left: hoverEl.x, top: hoverEl.y, width: hoverEl.w, height: hoverEl.h, transform: hoverEl.rot ? `rotate(${hoverEl.rot}deg)` : undefined, borderWidth: 1.5 / zoom }} />
          )}
          {selEls.map((el) => (
            <div
              key={el.id}
              className={`fx-sel${el.groupId && !single ? ' is-group' : ''}`}
              style={{ left: el.x, top: el.y, width: el.w, height: el.h, transform: el.rot ? `rotate(${el.rot}deg)` : undefined, borderWidth: 1.5 / zoom }}
            />
          ))}
          {single && !single.locked && !editing && !nodeEl && (
            <div className="fx-handles" style={{ left: single.x, top: single.y, width: single.w, height: single.h, transform: single.rot ? `rotate(${single.rot}deg)` : undefined }}>
              {HANDLES.filter(([, hx, hy]) => !(single.type === 'template' && (hx === 0 || hy === 0)) && !(single.type === 'line' && hy !== 0)).map(([key, hx, hy]) => (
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
              <span className="fx-size-tag" style={{ fontSize: 11 / zoom, top: `calc(100% + ${8 / zoom}px)`, padding: `${2 / zoom}px ${6 / zoom}px`, borderRadius: 4 / zoom }}>
                {Math.round(single.w)} × {Math.round(single.h)}
              </span>
            </div>
          )}
          {multiBox && !editing && (
            <div className="fx-multibox" style={{ left: multiBox.x, top: multiBox.y, width: multiBox.w, height: multiBox.h, borderWidth: 1.5 / zoom }}>
              {HANDLES.filter(([, hx, hy]) => hx !== 0 && hy !== 0).map(([key, hx, hy]) => (
                <i
                  key={key}
                  className={`fx-handle is-${key}`}
                  style={{ width: hs, height: hs, left: `calc(${(hx + 1) * 50}% - ${hs / 2}px)`, top: `calc(${(hy + 1) * 50}% - ${hs / 2}px)`, borderWidth: 1.5 / zoom }}
                  onPointerDown={(e) => startGroupScale(e, multiBox, hx, hy, multi)}
                />
              ))}
            </div>
          )}
          {nodeEl && (
            <div
              className="fx-nodes"
              style={{ left: nodeEl.x, top: nodeEl.y, width: nodeEl.w, height: nodeEl.h, transform: elTransform(nodeEl) }}
            >
              <svg width={nodeEl.w} height={nodeEl.h} overflow="visible">
                {nodeEl.pts.map((p, i) => (
                  <g key={i}>
                    {p.ix !== undefined && <line x1={p.x * nodeEl.w} y1={p.y * nodeEl.h} x2={p.ix * nodeEl.w} y2={p.iy * nodeEl.h} strokeWidth={1.2 / zoom} />}
                    {p.ox !== undefined && <line x1={p.x * nodeEl.w} y1={p.y * nodeEl.h} x2={p.ox * nodeEl.w} y2={p.oy * nodeEl.h} strokeWidth={1.2 / zoom} />}
                  </g>
                ))}
              </svg>
              {nodeEl.pts.map((p, i) => (
                <span key={i}>
                  {p.ix !== undefined && <i className="fx-node-h" style={{ left: p.ix * nodeEl.w - hs * 0.4, top: p.iy * nodeEl.h - hs * 0.4, width: hs * 0.8, height: hs * 0.8 }} onPointerDown={(e) => startNodeDrag(e, nodeEl, i, 'in')} />}
                  {p.ox !== undefined && <i className="fx-node-h" style={{ left: p.ox * nodeEl.w - hs * 0.4, top: p.oy * nodeEl.h - hs * 0.4, width: hs * 0.8, height: hs * 0.8 }} onPointerDown={(e) => startNodeDrag(e, nodeEl, i, 'out')} />}
                  <i
                    className={`fx-node${nodeSel === i ? ' is-on' : ''}`}
                    style={{ left: p.x * nodeEl.w - hs / 2, top: p.y * nodeEl.h - hs / 2, width: hs, height: hs, borderWidth: 1.5 / zoom }}
                    onPointerDown={(e) => startNodeDrag(e, nodeEl, i, 'anchor')}
                    onDoubleClick={(e) => {
                      e.stopPropagation()
                      toggleNode(nodeEl, i)
                    }}
                  />
                </span>
              ))}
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

          {/* 만드는 중 미리보기 */}
          {draft?.kind === 'box' && <i className={`fx-draft${draft.ellipse ? ' is-ellipse' : ''}`} style={{ left: draft.x, top: draft.y, width: draft.w, height: draft.h, borderWidth: 1.5 / zoom }} />}
          {(draft?.kind === 'line' || draft?.kind === 'brush' || pen.length > 0) && (
            <svg className="fx-draft-svg" width={W} height={H}>
              {draft?.kind === 'line' && <line x1={draft.a.x} y1={draft.a.y} x2={draft.b.x} y2={draft.b.y} stroke={toolOpts.stroke} strokeWidth={toolOpts.strokeWidth} strokeLinecap="round" />}
              {draft?.kind === 'brush' && (
                <polyline points={draft.pts.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke={toolOpts.brushColor} strokeOpacity={toolOpts.brushOpacity / 100} strokeWidth={toolOpts.brushWidth} strokeLinecap="round" strokeLinejoin="round" />
              )}
              {pen.length > 0 && (
                <>
                  <path d={pathD(pen, false, 1, 1)} fill="none" stroke={toolOpts.stroke} strokeWidth={Math.max(toolOpts.strokeWidth, 1 / zoom)} />
                  {hover && <line x1={pen.at(-1).x} y1={pen.at(-1).y} x2={hover.x} y2={hover.y} stroke="#2f8bff" strokeWidth={1.2 / zoom} strokeDasharray={`${4 / zoom} ${4 / zoom}`} />}
                  {pen.map((p, i) => (
                    <rect key={i} x={p.x - hs / 2} y={p.y - hs / 2} width={hs} height={hs} fill={i === 0 ? '#2f8bff' : '#fff'} stroke="#2f8bff" strokeWidth={1.5 / zoom} />
                  ))}
                </>
              )}
            </svg>
          )}
          {drawing && !panning && (
            <div
              className="fx-toollayer"
              onPointerDown={startTool}
              onPointerMove={tool === 'pen' && pen.length ? (e) => setHover(toDoc(e)) : undefined}
              onDoubleClick={tool === 'pen' ? () => finishPen(false) : undefined}
            />
          )}
          {editing && <TextEditor el={editing} change={change} checkpoint={checkpoint} onDone={() => setEditingId(null)} />}
        </div>
      </div>
    </div>
  )
}

// 글자 요소를 두 번 눌렀을 때 그 자리에서 고치는 칸. {이름} 같은 낱말은 그대로 보인다.
function TextEditor({ el, change, checkpoint, onDone }) {
  const started = useRef(false)
  const solidInk = el.fill.type === 'solid' ? el.fill.color : el.fill.stops?.[0]?.c || '#ffffff'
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
        ...textStyle(el),
        color: solidInk,
      }}
    />
  )
}
