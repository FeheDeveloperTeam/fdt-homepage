import { memo, useDeferredValue, useEffect, useLayoutEffect, useRef, useState } from 'react'
import ScheduleImage from '../templates/ScheduleImage'
import { MOODS, TEMPLATES } from '../templates/registry'
import { sizeOf } from '../scheduleData'

// 갤러리 카드 하나. 화면에 들어올 때 처음 그리고(글꼴도 그때 받음), 이후에는 입력한 일정 그대로 실시간으로 보여 준다.
const Thumb = memo(function Thumb({ tpl, state, active, onPick }) {
  const frameRef = useRef(null)
  const [visible, setVisible] = useState(false)
  const [width, setWidth] = useState(0)
  const size = sizeOf(state.size)

  useEffect(() => {
    const el = frameRef.current
    if (!el || visible) return undefined
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) setVisible(true)
      },
      { rootMargin: '240px 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [visible])

  useLayoutEffect(() => {
    const el = frameRef.current
    if (!el) return undefined
    const ro = new ResizeObserver(() => setWidth(el.clientWidth))
    ro.observe(el)
    setWidth(el.clientWidth)
    return () => ro.disconnect()
  }, [])

  return (
    <li>
      <button
        type="button"
        className={`sm-thumb${active ? ' is-on' : ''}`}
        aria-pressed={active}
        aria-label={`${tpl.name} ${tpl.paletteName} 템플릿 쓰기`}
        onClick={() => onPick(tpl.id)}
      >
        <span className="sm-thumb-frame" ref={frameRef} style={{ aspectRatio: `${size.w} / ${size.h}` }} aria-hidden="true">
          {visible && width > 0 && (
            <span className="sm-thumb-scale" style={{ transform: `scale(${width / size.w})` }}>
              <ScheduleImage state={state} templateId={tpl.id} />
            </span>
          )}
        </span>
        <span className="sm-thumb-label">
          <b>{tpl.name}</b>
          <span>{tpl.paletteName}</span>
        </span>
      </button>
    </li>
  )
})

export default function TemplatePanel({ state, actions }) {
  const [mood, setMood] = useState('all')
  // 입력할 때마다 썸네일 40여 장을 바로 다시 그리지 않도록 한 박자 늦게 따라간다.
  const deferred = useDeferredValue(state)
  const list = mood === 'all' ? TEMPLATES : TEMPLATES.filter((t) => t.mood.includes(mood))

  return (
    <div className="sm-panel-body">
      <div className="sm-chips" role="radiogroup" aria-label="분위기로 거르기">
        {MOODS.map((m) => {
          const count = m.id === 'all' ? TEMPLATES.length : TEMPLATES.filter((t) => t.mood.includes(m.id)).length
          return (
            <button
              key={m.id}
              type="button"
              role="radio"
              aria-checked={mood === m.id}
              className={`sm-chip${mood === m.id ? ' is-on' : ''}`}
              onClick={() => setMood(m.id)}
            >
              {m.label} <span>{count}</span>
            </button>
          )
        })}
      </div>
      <ul className={`sm-thumbs sm-thumbs--${state.size}`}>
        {list.map((tpl) => (
          <Thumb
            key={tpl.id}
            tpl={tpl}
            state={deferred}
            active={tpl.id === state.templateId}
            onPick={(id) => actions.update({ templateId: id })}
          />
        ))}
      </ul>
    </div>
  )
}
