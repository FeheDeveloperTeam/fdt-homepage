import { useEffect, useMemo } from 'react'
import { buildView, sizeOf } from '../scheduleData'
import { ensureFonts } from '../fonts'
import { getTemplate } from './registry'
import './base.css'

// 일정표 그림 한 장. 늘 실제 출력 크기로 그리고, 줄여 보이는 건 바깥 컨테이너가 맡는다.
export default function ScheduleImage({ state, templateId, size, ref }) {
  const tpl = getTemplate(templateId ?? state.templateId)
  const sz = sizeOf(size ?? state.size)
  const view = useMemo(() => buildView(state), [state])

  useEffect(() => {
    ensureFonts(tpl.fonts)
  }, [tpl])

  const style = {
    width: sz.w,
    height: sz.h,
    ...tpl.vars,
    ...(state.accent ? { '--accent': state.accent } : null),
    '--dim': state.bgDim / 100,
  }
  const Layout = tpl.component
  const mode = tpl.modes?.[sz.id] || (sz.id === 'wide' ? 'cols' : 'rows')

  return (
    <div
      ref={ref}
      className={`st st-${tpl.layout} pal-${tpl.palette}`}
      data-size={sz.id}
      data-mode={mode}
      data-tone={tpl.dark ? 'dark' : 'light'}
      style={style}
    >
      {state.bg && <div className="st-photo" style={{ backgroundImage: `url(${state.bg})` }} aria-hidden="true" />}
      <Layout state={state} view={view} size={sz.id} mode={mode} tpl={tpl} />
    </div>
  )
}
