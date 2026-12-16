import { memo, useDeferredValue, useEffect, useLayoutEffect, useRef, useState } from 'react'
import ScheduleImage from '../templates/ScheduleImage'
import { CATEGORIES, MOODS, getTemplate, templatesOf } from '../templates/registry'
import { sizeOf } from '../scheduleData'

// 썸네일 그림. 화면에 들어올 때 처음 그리고(글꼴도 그때 받음), 이후에는 입력한 일정 그대로 실시간으로 보여 준다.
const Preview = memo(function Preview({ templateId, state }) {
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
    <span className="sm-thumb-frame" ref={frameRef} style={{ aspectRatio: `${size.w} / ${size.h}` }} aria-hidden="true">
      {visible && width > 0 && (
        <span className="sm-thumb-scale" style={{ transform: `scale(${width / size.w})` }}>
          <ScheduleImage state={state} templateId={templateId} />
        </span>
      )}
    </span>
  )
})

export default function TemplatePanel({ state, actions }) {
  const current = getTemplate(state.templateId)
  const [mood, setMood] = useState('all')
  // 연 카테고리 id. null이면 카테고리 목록을 보여 준다.
  const [open, setOpen] = useState(null)
  const listTop = useRef(null)
  // 입력할 때마다 썸네일 여러 장을 바로 다시 그리지 않도록 한 박자 늦게 따라간다.
  const deferred = useDeferredValue(state)

  const categories = mood === 'all' ? CATEGORIES : CATEGORIES.filter((c) => c.mood.includes(mood))
  const category = open && CATEGORIES.find((c) => c.id === open)

  const enter = (cat) => {
    // 다른 카테고리로 들어가면 그 카테고리의 첫 색 조합을 바로 입혀서 미리보기에서 확인할 수 있게 한다.
    if (current.layout !== cat.id) actions.update({ templateId: cat.first })
    setOpen(cat.id)
    listTop.current?.scrollIntoView({ block: 'nearest' })
  }

  if (category) {
    return (
      <div className="sm-panel-body" ref={listTop} data-tour="categories">
        <div className="sm-cat-head">
          <button type="button" className="sm-cat-back" onClick={() => setOpen(null)}>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            카테고리
          </button>
          <div>
            <h3 className="sm-cat-title">{category.name}</h3>
            <p className="sm-hint">{category.desc}</p>
          </div>
        </div>
        <ul className={`sm-thumbs sm-thumbs--${state.size}`}>
          {templatesOf(category.id).map((tpl) => {
            const on = tpl.id === state.templateId
            return (
              <li key={tpl.id}>
                <button
                  type="button"
                  className={`sm-thumb${on ? ' is-on' : ''}`}
                  aria-pressed={on}
                  aria-label={`${tpl.name} ${tpl.paletteName} 쓰기`}
                  onClick={() => actions.update({ templateId: tpl.id })}
                >
                  <Preview templateId={tpl.id} state={deferred} />
                  <span className="sm-thumb-label">
                    <b>{tpl.paletteName}</b>
                    <span className="sm-thumb-dots" aria-hidden="true">
                      {tpl.swatch.map((c) => (
                        <i key={c} style={{ background: c }} />
                      ))}
                    </span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
        <p className="sm-hint">색 조합을 고른 뒤 「꾸미기」에서 강조색·글자색을 더 바꿀 수 있어요.</p>
      </div>
    )
  }

  return (
    <div className="sm-panel-body" ref={listTop} data-tour="categories">
      <div className="sm-chips" role="radiogroup" aria-label="분위기로 거르기">
        {MOODS.map((m) => {
          const count = m.id === 'all' ? CATEGORIES.length : CATEGORIES.filter((c) => c.mood.includes(m.id)).length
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
        {categories.map((cat) => {
          const on = current.layout === cat.id
          const shown = on ? current.id : cat.first
          return (
            <li key={cat.id}>
              <button
                type="button"
                className={`sm-thumb${on ? ' is-on' : ''}`}
                aria-label={`${cat.name} 카테고리 열기 (색 조합 ${cat.count}가지)`}
                onClick={() => enter(cat)}
              >
                <Preview templateId={shown} state={deferred} />
                <span className="sm-thumb-label">
                  <b>{cat.name}</b>
                  <span>색 {cat.count}가지</span>
                  <svg className="sm-thumb-go" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                    <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
