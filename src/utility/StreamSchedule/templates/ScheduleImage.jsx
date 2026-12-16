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
    // 일정 글자색: 본문 글자(--ink)를 바꾸고, 보조 글자(--muted)는 그 색을 옅게 해서 따라가게 한다.
    ...(state.textColor ? { '--ink': state.textColor, '--muted': `color-mix(in srgb, ${state.textColor} 68%, transparent)` } : null),
    ...(state.titleColor ? { '--title-ink': state.titleColor } : null),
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
      data-dense={view.dense}
      data-title-long={[...state.title].length > 10 ? '' : undefined}
      data-title-ink={state.titleColor ? '' : undefined}
      style={style}
    >
      {state.bg && <div className="st-photo" style={{ backgroundImage: `url(${state.bg})` }} aria-hidden="true" />}
      <Layout state={state} view={view} size={sz.id} mode={mode} tpl={tpl} />
    </div>
  )
}
