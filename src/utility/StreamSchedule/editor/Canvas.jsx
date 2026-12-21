import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { sizeOf } from '../scheduleData'
import ElementView from './ElementView'
import { aabb, backgroundStyle, makeElement, scaleElement, textStyle } from './editorDoc'
import { filterOf, normalizePaint } from './paint'
import { fitPath, insertPoint, pathD, segmentMid, smoothStroke } from './shapes'
import { DRAW_TOOLS, isTextField, keyOf, withGroups } from './tools'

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

// 회전까지 따진 상자로 묶는다.
function boundsOf(els) {
  const boxes = els.map(aabb)
  const x0 = Math.min(...boxes.map((b) => b.x))
  const y0 = Math.min(...boxes.map((b) => b.y))
  const x1 = Math.max(...boxes.map((b) => b.x + b.w))
  const y1 = Math.max(...boxes.map((b) => b.y + b.h))
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }
}

// 각도를 -180~180으로
const normDeg = (deg) => {
  const d = ((deg % 360) + 360) % 360
  return d > 180 ? d - 360 : d
}
const round2 = (n) => Math.round(n * 100) / 100
// Shift: 45도 단위로 맞춘 끝점
function snap45(a, b) {
  const t = Math.round(Math.atan2(b.y - a.y, b.x - a.x) / (Math.PI / 4)) * (Math.PI / 4)
  const len = Math.hypot(b.x - a.x, b.y - a.y)
  return { x: a.x + Math.cos(t) * len, y: a.y + Math.sin(t) * len }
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
  onPickImage,
  busyRef,
  marqueeRef,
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

  // 누른 채 끄는 동안 창 전체에서 움직임을 받는다. slop(px)을 넘게 움직여야 끌기로 본다(그냥 누른 것과 구분).
  const drag = (e0, onMove, onUp, slop = 2) => {
    const id = e0.pointerId
    const x0 = e0.clientX
    const y0 = e0.clientY
    let moved = slop === 0
    busyRef.current = true
    const move = (e) => {
      if (e.pointerId !== id) return
      if (!moved && Math.hypot(e.clientX - x0, e.clientY - y0) < slop) return
      moved = true
      onMove(e)
    }
    const end = (e) => {
      if (e.pointerId !== id) return
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
      busyRef.current = false
      onUp?.(e, moved)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
  }

  // 실제로 바뀔 때 한 번만 실행 취소 지점을 남긴다(손잡이를 눌렀다 떼기만 하면 남기지 않음).
  const markOnce = () => {
    let done = false
    return () => {
      if (done) return
      done = true
      checkpoint()
    }
  }

  const snapTargets = (ids) => {
    const xs = [0, W / 2, W]
    const ys = [0, H / 2, H]
    for (const el of doc.els) {
      if (ids.includes(el.id) || el.hidden) continue
      const b = aabb(el)
      xs.push(b.x, b.x + b.w / 2, b.x + b.w)
      ys.push(b.y, b.y + b.h / 2, b.y + b.h)
    }
    return { xs, ys }
  }

  const addElement = (el, select = true) => {
    change((d) => ({ ...d, els: [...d.els, el] }))
    if (select) setSelected([el.id])
  }

  // ── 펜: 다 찍으면 패스 요소로 ──
  const finishPen = (closed = false, keepTool = false) => {
    // 두 번 눌러 끝내면 같은 자리에 점이 겹치므로 하나로 줄인다.
    const pts = penRef.current.filter((p, i, all) => i === 0 || Math.hypot(p.x - all[i - 1].x, p.y - all[i - 1].y) * zoom > 3 || p.ox !== undefined)
    penRef.current = []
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
    if (!keepTool) setTool('select')
  }

  useEffect(() => {
    if (tool !== 'pen') return undefined
    const onKey = (e) => {
      if (!penRef.current.length || isTextField(document.activeElement)) return
      if ((e.ctrlKey || e.metaKey) && keyOf(e) === 'z') {
        e.preventDefault()
        e.stopPropagation()
        setPen((p) => p.slice(0, -1))
      } else if (e.key === 'Enter' || e.key === 'Escape') {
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

  // 도구를 바꾸면 찍던 펜 점은 패스로 마무리한다(고른 도구는 그대로).
  const finishPenRef = useRef(null)
  finishPenRef.current = finishPen
  useEffect(() => {
    if (tool !== 'pen' && penRef.current.length) finishPenRef.current(false, true)
  }, [tool])

  // ── 고르기·옮기기 ──
  function startMove(e, el) {
    if (e.button !== 0 || panning) return
    e.stopPropagation()
    e.preventDefault() // 끄는 동안 글자가 파랗게 선택되지 않게
    if (editingId) setEditingId(null)
    if (nodeEditId && nodeEditId !== el.id) setNodeEditId(null)
    const deep = e.ctrlKey || e.metaKey // Ctrl을 누르면 그룹 안의 하나만
    const shift = e.shiftKey
    const own = deep ? [el.id] : withGroups(doc.els, [el.id])
    const inSel = selected.includes(el.id)
    let ids
    if (shift) ids = inSel ? selected : [...new Set([...selected, ...own])]
    else ids = inSel && !deep ? selected : own
    if (ids !== selected) setSelected(ids)
    const movable = doc.els.filter((x) => ids.includes(x.id) && !x.locked)
    const p0 = toDoc(e)
    const starts = new Map(movable.map((x) => [x.id, { x: x.x, y: x.y }]))
    const box = movable.length ? boundsOf(movable) : null
    const targets = snapTargets(ids)
    let started = false
    drag(
      e,
      (ev) => {
        if (!box) return
        const p = toDoc(ev)
        let dx = p.x - p0.x
        let dy = p.y - p0.y
        if (!started) {
          started = true
          checkpoint()
          // Alt를 누른 채 끌면 복제해서 옮긴다.
          if (ev.altKey) {
            const tag = Date.now().toString(36)
            change((d) => ({ ...d, els: d.els.flatMap((x) => (starts.has(x.id) ? [{ ...x, id: `${x.id}-c${tag}`, groupId: x.groupId ? `${x.groupId}-c${tag}` : null }, x] : [x])) }), false)
          }
        }
        // Shift: 많이 움직인 쪽 한 방향으로만
        const only = ev.shiftKey ? (Math.abs(dx) > Math.abs(dy) ? 'x' : 'y') : null
        const lines = []
        if (grid.snap) {
          dx = snapGrid(box.x + dx) - box.x
          dy = snapGrid(box.y + dy) - box.y
        } else if (!ev.altKey) {
          const th = 6 / zoom
          const sx = snapAxis(box.x + dx, box.w, targets.xs, th)
          const sy = snapAxis(box.y + dy, box.h, targets.ys, th)
          if (sx && only !== 'y') {
            dx += sx.d
            lines.push({ x: sx.line })
          }
          if (sy && only !== 'x') {
            dy += sy.d
            lines.push({ y: sy.line })
          }
        }
        if (only === 'x') dy = 0
        if (only === 'y') dx = 0
        setGuides(lines)
        change(
          (d) => ({
            ...d,
            els: d.els.map((x) => (starts.has(x.id) ? { ...x, x: Math.round(starts.get(x.id).x + dx), y: Math.round(starts.get(x.id).y + dy) } : x)),
          }),
          false,
        )
      },
      (_, moved) => {
        setGuides([])
        if (moved) return
        // 끌지 않고 누르기만 했을 때: Shift면 빼기, 여러 개 중 하나를 눌렀으면 그것만 고르기
        if (shift && inSel) setSelected(selected.filter((id) => !own.includes(id)))
        else if (!shift && inSel && !deep && selected.some((id) => !own.includes(id))) setSelected(own)
      },
      3,
    )
  }

  // 크기를 바꾸는 변이 다른 요소·캔버스 선(또는 격자)에 가까우면 붙인 자리를 돌려준다.
  const snapEdge = (value, targets) => {
    if (grid.snap) return { value: snapGrid(value), line: null }
    let best = null
    for (const t of targets) {
      const d = Math.abs(t - value)
      if (d <= 6 / zoom && (!best || d < best.d)) best = { d, t }
    }
    return best ? { value: best.t, line: best.t } : { value, line: null }
  }

  function startResize(e, el, hx, hy) {
    if (e.button !== 0 || panning) return
    e.stopPropagation()
    e.preventDefault()
    const mark = markOnce()
    const targets = snapTargets([el.id])
    const p0 = toDoc(e)
    const start = { ...el }
    const cos = Math.cos(rad(-el.rot))
    const sin = Math.sin(rad(-el.rot))
    drag(e, (ev) => {
      mark()
      const p = toDoc(ev)
      const gx = p.x - p0.x
      const gy = p.y - p0.y
      // 요소가 돌아가 있으면 끈 거리도 요소 방향으로 돌려서 센다.
      const lx = gx * cos - gy * sin
      const ly = gx * sin + gy * cos
      // Alt: 가운데를 그대로 두고 양쪽으로(글자는 Alt가 글자 크기 함께 바꾸기)
      const both = ev.altKey && el.type !== 'text'
      let w = Math.max(4, start.w + hx * lx * (both ? 2 : 1))
      let h = Math.max(4, start.h + hy * ly * (both ? 2 : 1))
      const natural = el.type === 'template' || el.lockRatio || (el.type === 'image' && hx !== 0 && hy !== 0)
      const keep = el.type === 'template' || (ev.shiftKey ? !natural : natural)
      const lines = []
      if (!keep && !both && !el.rot && !ev.ctrlKey) {
        if (hx !== 0) {
          const s = snapEdge(hx > 0 ? start.x + w : start.x + start.w - w, targets.xs)
          w = Math.max(4, hx > 0 ? s.value - start.x : start.x + start.w - s.value)
          if (s.line !== null) lines.push({ x: s.line })
        }
        if (hy !== 0) {
          const s = snapEdge(hy > 0 ? start.y + h : start.y + start.h - h, targets.ys)
          h = Math.max(4, hy > 0 ? s.value - start.y : start.y + start.h - s.value)
          if (s.line !== null) lines.push({ y: s.line })
        }
      }
      setGuides(lines)
      if (keep && hx !== 0 && hy !== 0) {
        const k = Math.max(w / start.w, h / start.h)
        w = start.w * k
        h = start.h * k
      } else if (keep && hx !== 0) h = (w / start.w) * start.h
      else if (keep && hy !== 0) w = (h / start.h) * start.w
      // 잡은 반대쪽 모서리가 제자리에 있도록 가운데를 옮긴다.
      const dcx = both ? 0 : (hx * (w - start.w)) / 2
      const dcy = both ? 0 : (hy * (h - start.h)) / 2
      const c = Math.cos(rad(el.rot))
      const s = Math.sin(rad(el.rot))
      const cx = start.x + start.w / 2 + dcx * c - dcy * s
      const cy = start.y + start.h / 2 + dcx * s + dcy * c
      // 글자는 Alt를 누르고 끌면 글자 크기도 같이
      const extra = el.type === 'text' && ev.altKey ? { size: Math.max(6, Math.round(start.size * (keep ? w / start.w : Math.max(w / start.w, h / start.h)))) } : null
      change((d) => ({ ...d, els: d.els.map((x) => (x.id === el.id ? { ...x, x: Math.round(cx - w / 2), y: Math.round(cy - h / 2), w: Math.round(w), h: Math.round(h), ...extra } : x)) }), false)
    }, () => setGuides([]))
  }

  // 선: 끝점을 잡아 끌면 길이와 방향이 함께 바뀐다(반대쪽 끝은 제자리). Shift는 45도 단위.
  function startLineEnd(e, el, side) {
    if (e.button !== 0 || panning) return
    e.stopPropagation()
    e.preventDefault()
    const mark = markOnce()
    const c = { x: el.x + el.w / 2, y: el.y + el.h / 2 }
    const dx = (Math.cos(rad(el.rot)) * el.w) / 2
    const dy = (Math.sin(rad(el.rot)) * el.w) / 2
    const fixed = { x: c.x - side * dx, y: c.y - side * dy }
    drag(e, (ev) => {
      mark()
      const raw = toDoc(ev)
      let p = { x: snapGrid(raw.x), y: snapGrid(raw.y) }
      if (ev.shiftKey) p = snap45(fixed, p)
      const len = Math.max(8, Math.hypot(p.x - fixed.x, p.y - fixed.y))
      const a = Math.atan2(side * (p.y - fixed.y), side * (p.x - fixed.x))
      const mx = fixed.x + (side * Math.cos(a) * len) / 2
      const my = fixed.y + (side * Math.sin(a) * len) / 2
      change((d) => ({ ...d, els: d.els.map((x) => (x.id === el.id ? { ...x, x: round2(mx - len / 2), y: round2(my - x.h / 2), w: round2(len), rot: round2((a * 180) / Math.PI) } : x)) }), false)
    })
  }

  // 여러 개(또는 그룹)를 한꺼번에: 반대쪽 모서리를 기준으로 비율을 지키며 키우고 줄인다.
  function startGroupScale(e, box, hx, hy, els) {
    if (e.button !== 0 || panning) return
    e.stopPropagation()
    e.preventDefault()
    const mark = markOnce()
    const ox = hx > 0 ? box.x : box.x + box.w
    const oy = hy > 0 ? box.y : box.y + box.h
    const starts = new Map(els.map((el) => [el.id, el]))
    drag(e, (ev) => {
      mark()
      const p = toDoc(ev)
      const k = Math.max(0.05, (hx * (p.x - ox)) / box.w, (hy * (p.y - oy)) / box.h)
      change((d) => ({ ...d, els: d.els.map((x) => (starts.has(x.id) ? scaleElement(starts.get(x.id), k, k, k, ox, oy) : x)) }), false)
    })
  }

  // 여러 개를 한 덩어리로 돌리기
  function startGroupRotate(e, box, els) {
    if (e.button !== 0 || panning) return
    e.stopPropagation()
    e.preventDefault()
    const mark = markOnce()
    const cx = box.x + box.w / 2
    const cy = box.y + box.h / 2
    const starts = new Map(els.map((el) => [el.id, el]))
    const p0 = toDoc(e)
    const a0 = Math.atan2(p0.y - cy, p0.x - cx)
    drag(e, (ev) => {
      mark()
      const p = toDoc(ev)
      let deg = ((Math.atan2(p.y - cy, p.x - cx) - a0) * 180) / Math.PI
      deg = Math.round(ev.shiftKey ? Math.round(deg / 15) * 15 : deg)
      const c = Math.cos(rad(deg))
      const s = Math.sin(rad(deg))
      change(
        (d) => ({
          ...d,
          els: d.els.map((x) => {
            const o = starts.get(x.id)
            if (!o) return x
            const ex = o.x + o.w / 2 - cx
            const ey = o.y + o.h / 2 - cy
            return { ...x, x: round2(cx + ex * c - ey * s - o.w / 2), y: round2(cy + ex * s + ey * c - o.h / 2), rot: round2(normDeg(o.rot + deg)) }
          }),
        }),
        false,
      )
    })
  }

  function startRotate(e, el) {
    if (e.button !== 0 || panning) return
    e.stopPropagation()
    e.preventDefault()
    const mark = markOnce()
    const cx = el.x + el.w / 2
    const cy = el.y + el.h / 2
    drag(e, (ev) => {
      mark()
      const p = toDoc(ev)
      let deg = normDeg((Math.atan2(p.y - cy, p.x - cx) * 180) / Math.PI + 90)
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
      e,
      (ev) => {
        const p = toDoc(ev)
        const box = { x: Math.min(p0.x, p.x), y: Math.min(p0.y, p.y), w: Math.abs(p.x - p0.x), h: Math.abs(p.y - p0.y) }
        setMarquee(box)
        const hit = doc.els
          .filter((el) => {
            if (el.hidden || el.locked) return false
            const b = aabb(el)
            return b.x < box.x + box.w && b.x + b.w > box.x && b.y < box.y + box.h && b.y + b.h > box.y
          })
          .map((el) => el.id)
        setSelected(withGroups(doc.els, [...new Set([...keep, ...hit])]))
      },
      () => setMarquee(null),
    )
  }
  marqueeRef.current = startMarquee // 캔버스 바깥(회색 자리)에서 끌기 시작해도 여러 개를 고를 수 있게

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
      // 바로 다음 누르기(두 번 누르기)가 새 점 목록을 보게 ref도 함께 바꾼다.
      penRef.current = [...pts, { x: p0.x, y: p0.y }]
      setPen(penRef.current)
      drag(e, (ev) => {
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
        e,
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
        0,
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
      e,
      (ev) => {
        const raw = toDoc(ev)
        let p = { x: snapGrid(raw.x), y: snapGrid(raw.y) }
        mods = { shift: ev.shiftKey, alt: ev.altKey }
        if (tool === 'line' && ev.shiftKey) p = snap45(p0, p)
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
            // 긴 선은 1도만 틀어져도 끝이 커서에서 멀어지므로 소수점까지 적는다.
            x: round2(cx - len / 2),
            y: round2(cy - h / 2),
            w: round2(len),
            h: Math.round(h),
            rot: round2((Math.atan2(b.y - p0.y, b.x - p0.x) * 180) / Math.PI),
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
    if (e.button !== 0 || panning) return
    e.stopPropagation()
    e.preventDefault()
    const mark = markOnce()
    setNodeSel(index)
    const startPts = el.pts.map((p) => ({ ...p }))
    const l0 = toLocal(el, toDoc(e))
    drag(
      e,
      (ev) => {
        mark()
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
      (_, moved) => moved && change((d) => ({ ...d, els: d.els.map((x) => (x.id === el.id ? refit(x, x.pts) : x)) }), false),
    )
  }

  // 선 가운데의 작은 점을 누르면 그 자리에 점을 끼운다.
  function addNode(e, el, index) {
    if (e.button !== 0 || panning) return
    e.stopPropagation()
    e.preventDefault()
    change((d) => ({ ...d, els: d.els.map((x) => (x.id === el.id ? refit(x, insertPoint(x.pts, index)) : x)) }))
    setNodeSel(index + 1)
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

  // 다른 패스로 옮겨 가면 앞에서 고른 점 번호를 잊는다.
  useEffect(() => setNodeSel(null), [nodeEditId])

  useEffect(() => {
    if (!nodeEl) return undefined
    const onKey = (e) => {
      if (isTextField(document.activeElement)) return // 오른쪽 칸에 값을 적는 중이면 점을 건드리지 않는다
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault()
        e.stopPropagation()
        if (nodeSel === null || nodeEl.pts.length <= 2) return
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
  // 점 편집: 화면에서 어느 정도 긴 선에만 「점 끼우기」 손잡이를 둔다.
  const segments = nodeEl
    ? nodeEl.pts
        .map((p, i) => ({ i, q: nodeEl.pts[(i + 1) % nodeEl.pts.length], p }))
        .filter(({ i, p, q }) => (nodeEl.closed || i < nodeEl.pts.length - 1) && Math.hypot((q.x - p.x) * nodeEl.w, (q.y - p.y) * nodeEl.h) * zoom > 44)
        .map(({ i }) => ({ i, ...segmentMid(nodeEl.pts, i) }))
    : []

  // 글자를 다 지우고 나오면 빈 요소가 보이지 않게 남으므로 함께 지운다.
  useEffect(() => {
    if (!editingId) return undefined
    return () => {
      change((d) => {
        const el = d.els.find((x) => x.id === editingId)
        return el?.type === 'text' && !el.text.trim() ? { ...d, els: d.els.filter((x) => x.id !== editingId) } : d
      }, false)
    }
  }, [editingId, change])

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
                data-id={el.id}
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
                        : el.type === 'image'
                          ? () => onPickImage?.(el.id)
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
                  onPointerDown={(e) => (single.type === 'line' ? startLineEnd(e, single, hx) : startResize(e, single, hx, hy))}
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
              <i className="fx-rot-stem" style={{ height: 22 / zoom, top: -22 / zoom, width: 1.5 / zoom }} />
              <i
                className="fx-rot"
                title="함께 돌리기 (Shift: 15도씩)"
                style={{ width: hs * 1.25, height: hs * 1.25, top: -22 / zoom - hs * 0.62, left: `calc(50% - ${hs * 0.62}px)`, borderWidth: 1.5 / zoom }}
                onPointerDown={(e) => startGroupRotate(e, multiBox, multi)}
              />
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
              {segments.map((m) => (
                <i
                  key={`m${m.i}`}
                  className="fx-node-add"
                  title="눌러서 점 끼우기"
                  style={{ left: m.x * nodeEl.w - hs * 0.4, top: m.y * nodeEl.h - hs * 0.4, width: hs * 0.8, height: hs * 0.8, borderWidth: 1.5 / zoom }}
                  onPointerDown={(e) => addNode(e, nodeEl, m.i)}
                />
              ))}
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
  const ref = useRef(null)
  const [top, setTop] = useState(0)
  // 세로 정렬(가운데·아래)과 상자보다 긴 글도 보이는 그대로 고치게, 칸 높이를 글에 맞추고 자리를 옮긴다.
  useLayoutEffect(() => {
    const node = ref.current
    node.style.height = '0px'
    const h = node.scrollHeight
    node.style.height = `${h}px`
    setTop(el.vAlign === 'middle' ? (el.h - h) / 2 : el.vAlign === 'bottom' ? el.h - h : 0)
  }, [el])
  const solidInk = el.fill.type === 'solid' ? el.fill.color : el.fill.stops?.[0]?.c || '#ffffff'
  return (
    <textarea
      ref={ref}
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
        top: el.y + top,
        width: el.w,
        transform: el.rot ? `rotate(${el.rot}deg)` : undefined,
        transformOrigin: `${el.w / 2}px ${el.h / 2 - top}px`,
        ...textStyle(el),
        color: solidInk,
      }}
    />
  )
}
