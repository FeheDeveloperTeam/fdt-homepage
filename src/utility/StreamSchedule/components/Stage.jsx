import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import ScheduleImage from '../templates/ScheduleImage'
import { getTemplate, siblingsOf } from '../templates/registry'
import { SIZES, buildView, sizeOf } from '../scheduleData'
import { copyImage, downloadBlob, renderPng } from '../exportImage'

// 요소 크기를 따라가며 다시 잰다.
function useBoxSize(ref) {
  const [box, setBox] = useState({ w: 0, h: 0 })
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return undefined
    const measure = () => setBox({ w: el.clientWidth, h: el.clientHeight })
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref])
  return box
}

const safeName = (text) => text.replace(/[\\/:*?"<>|\s]+/g, '_').replace(/_+/g, '_')

export default function Stage({ state, actions }) {
  const tpl = getTemplate(state.templateId)
  const size = sizeOf(state.size)
  const viewportRef = useRef(null)
  const imageRef = useRef(null)
  const box = useBoxSize(viewportRef)
  const [busy, setBusy] = useState('')
  const [toast, setToast] = useState(null)

  useEffect(() => {
    if (!toast) return undefined
    const t = setTimeout(() => setToast(null), toast.error ? 6000 : 2600)
    return () => clearTimeout(t)
  }, [toast])

  // 미리보기는 남는 칸 안에 꽉 차게 줄인다(여백 포함).
  const pad = box.w < 560 ? 12 : 36
  const scale = box.w && box.h ? Math.min((box.w - pad * 2) / size.w, (box.h - pad * 2) / size.h) : 0
  const shownW = Math.max(0, Math.floor(size.w * scale))
  const shownH = Math.max(0, Math.floor(size.h * scale))

  const makeBlob = (pixelRatio) =>
    renderPng(imageRef.current, { width: size.w, height: size.h, pixelRatio, fontKeys: tpl.fonts })

  const fileName = (pixelRatio) => {
    const view = buildView(state)
    return `${safeName(`${state.name || '방송'}_방송일정표_${view.rangeShort}`)}${pixelRatio > 1 ? '@2x' : ''}.png`
  }

  const run = async (kind, task) => {
    if (busy) return
    setBusy(kind)
    try {
      await task()
    } catch (error) {
      setToast({ error: true, text: error?.message || '이미지를 만들지 못했어요. 잠시 뒤 다시 해 주세요.' })
    } finally {
      setBusy('')
    }
  }

  const download = (pixelRatio) =>
    run(pixelRatio > 1 ? 'png2' : 'png', async () => {
      const blob = await makeBlob(pixelRatio)
      downloadBlob(blob, fileName(pixelRatio))
      setToast({ text: `PNG로 저장했어요 (${size.w * pixelRatio}×${size.h * pixelRatio})` })
    })

  const copy = () =>
    run('copy', async () => {
      await copyImage(makeBlob(1))
      setToast({ text: '이미지를 복사했어요. 원하는 곳에 붙여 넣으세요.' })
    })

  const siblings = siblingsOf(tpl.id)

  return (
    <section className="sm-stage" aria-label="일정표 미리보기와 저장">
      <div className="sm-stage-top">
        <div className="sm-seg" role="radiogroup" aria-label="이미지 크기" data-tour="size">
          {SIZES.map((s) => (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={state.size === s.id}
              className={state.size === s.id ? 'is-on' : ''}
              onClick={() => actions.update({ size: s.id })}
              title={`${s.w}×${s.h} · ${s.hint}`}
            >
              <i className={`sm-ratio sm-ratio--${s.id}`} aria-hidden="true" />
              {s.label}
            </button>
          ))}
        </div>
        <span className="sm-stage-meta">
          {size.w}×{size.h} · {size.hint}
        </span>
      </div>

      <div className="sm-viewport" ref={viewportRef}>
        <div className="sm-canvas" style={{ width: shownW, height: shownH }}>
          <div className="sm-canvas-scale" style={{ transform: `scale(${scale})` }}>
            <ScheduleImage ref={imageRef} state={state} />
          </div>
        </div>
      </div>

      <div className="sm-stage-bottom">
        <div className="sm-current">
          <span className="sm-current-name">
            {tpl.name} <em>{tpl.paletteName}</em>
          </span>
          <div className="sm-swatches" role="radiogroup" aria-label="색 조합">
            {siblings.map((t) => (
              <button
                key={t.id}
                type="button"
                role="radio"
                aria-checked={t.id === tpl.id}
                aria-label={`${t.paletteName} 색 조합`}
                title={t.paletteName}
                className={`sm-swatch${t.id === tpl.id ? ' is-on' : ''}`}
                style={{ '--a': t.swatch[0], '--b': t.swatch[1], '--c': t.swatch[2] }}
                onClick={() => actions.update({ templateId: t.id })}
              />
            ))}
          </div>
        </div>
        <div className="sm-export" data-tour="export">
          <button type="button" className="sm-btn sm-btn--ghost" onClick={copy} disabled={Boolean(busy)}>
            {busy === 'copy' ? '복사 중…' : '이미지 복사'}
          </button>
          <button type="button" className="sm-btn sm-btn--ghost" onClick={() => download(2)} disabled={Boolean(busy)}>
            {busy === 'png2' ? '만드는 중…' : '2배 고화질'}
          </button>
          <button type="button" className="sm-btn sm-btn--primary" onClick={() => download(1)} disabled={Boolean(busy)}>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path d="M12 3v12m0 0-5-5m5 5 5-5M4 19h16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {busy === 'png' ? '만드는 중…' : 'PNG 저장'}
          </button>
        </div>
      </div>

      <div className={`sm-toast${toast ? ' is-on' : ''}${toast?.error ? ' is-error' : ''}`} role="status" aria-live="polite">
        {toast?.text}
      </div>
    </section>
  )
}
