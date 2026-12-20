import { useEffect, useLayoutEffect, useRef, useState } from 'react'

// 미리보기 위에서 자캐를 바로 옮기고 크기를 바꾸는 손잡이.
// - 끌기: 위치(charX·charY, 화면의 ±30%까지 — 「정보」 탭 슬라이더와 같은 값)
// - 휠: 크기(charScale 50~200%), 위 작은 막대의 −·+ 버튼도 같은 일을 한다(휴대폰).
// 그림 상자는 ScheduleImage가 그린 .st-char-img의 실제 크기 좌표를 읽어 미리보기 배율만큼 줄여 겹친다.
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

function readBox(root) {
  const img = root?.querySelector('.st-char-img')
  if (!img) return null
  const s = img.style
  return { left: parseFloat(s.left) || 0, top: parseFloat(s.top) || 0, width: parseFloat(s.width) || 0, height: parseFloat(s.height) || 0 }
}

export default function CharGrab({ imageRef, state, size, scale, update }) {
  const [box, setBox] = useState(null)
  const [dragging, setDragging] = useState(false)
  const grabRef = useRef(null)
  const drag = useRef(null)
  // 휠 처리기가 늘 최신 값을 쓰게(passive: false로 한 번만 붙인다)
  const live = useRef({ state, update })
  useEffect(() => {
    live.current = { state, update }
  })

  // 그림 자리는 그림 비율을 읽은 뒤에야 정해지므로, 그린 다음 한 번 더 읽는다.
  useLayoutEffect(() => {
    setBox(readBox(imageRef.current))
    const id = requestAnimationFrame(() => setBox(readBox(imageRef.current)))
    return () => cancelAnimationFrame(id)
  }, [imageRef, state.char, state.charScale, state.charX, state.charY, state.charSide, state.charMark, state.name, state.templateId, state.size, scale])

  // 화면 밖으로 나간 부분은 빼고 보이는 부분만 감싼다.
  const x0 = box ? clamp(box.left, 0, size.w) : 0
  const y0 = box ? clamp(box.top, 0, size.h) : 0
  const x1 = box ? clamp(box.left + box.width, 0, size.w) : 0
  const y1 = box ? clamp(box.top + box.height, 0, size.h) : 0
  const visible = Boolean(box && scale && x1 - x0 >= 4 && y1 - y0 >= 4)

  useEffect(() => {
    const el = grabRef.current
    if (!el) return undefined
    const onWheel = (e) => {
      e.preventDefault()
      const { state: s, update: u } = live.current
      const step = e.deltaY < 0 ? 5 : -5
      u({ charScale: clamp(Math.round((s.charScale + step) / 5) * 5, 50, 200) })
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [visible])

  if (!visible) return null

  const onPointerDown = (e) => {
    if (e.button !== 0) return
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { x: e.clientX, y: e.clientY, cx: state.charX, cy: state.charY }
    setDragging(true)
  }
  const onPointerMove = (e) => {
    const d = drag.current
    if (!d) return
    // 화면 px → 실제 px → 값(1 = 화면 폭·높이의 0.3%)
    const dx = (e.clientX - d.x) / scale / (size.w * 0.003)
    const dy = (e.clientY - d.y) / scale / (size.h * 0.003)
    update({ charX: clamp(Math.round(d.cx + dx), -100, 100), charY: clamp(Math.round(d.cy + dy), -100, 100) })
  }
  const onPointerUp = () => {
    drag.current = null
    setDragging(false)
  }
  const bump = (step) => update({ charScale: clamp(state.charScale + step, 50, 200) })
  const moved = state.charScale !== 100 || state.charX !== 0 || state.charY !== 0
  // 막대는 그림 위쪽 안에 둔다(미리보기 밖으로 나가 잘리지 않게)
  const barTop = Math.max(8, y0 * scale + 8)

  return (
    <div className={`sm-grab${dragging ? ' is-dragging' : ''}`}>
      <div
        ref={grabRef}
        className="sm-grab-box"
        style={{ left: x0 * scale, top: y0 * scale, width: (x1 - x0) * scale, height: (y1 - y0) * scale }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        title="끌어서 옮기고, 휠로 크기를 바꿔요"
        aria-label="자캐 위치·크기 조절"
      />
      <div className="sm-grab-bar" style={{ left: ((x0 + x1) / 2) * scale, top: barTop }}>
        <button type="button" onClick={() => bump(-5)} aria-label="자캐 작게" disabled={state.charScale <= 50}>
          −
        </button>
        <span>{state.charScale}%</span>
        <button type="button" onClick={() => bump(5)} aria-label="자캐 크게" disabled={state.charScale >= 200}>
          +
        </button>
        {moved && (
          <button type="button" className="is-text" onClick={() => update({ charScale: 100, charX: 0, charY: 0 })}>
            처음대로
          </button>
        )}
      </div>
    </div>
  )
}
