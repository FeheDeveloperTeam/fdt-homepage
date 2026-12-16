import { useEffect, useRef } from 'react'
import ScheduleImage from '../templates/ScheduleImage'
import { TEMPLATES, getTemplate } from '../templates/registry'
import { createDefaultState, sizeOf } from '../scheduleData'
import { renderPng } from '../exportImage'

// 개발 모드 전용 점검 화면(배포 빌드에는 빠진다).
//  ?qa=<템플릿 id>&size=wide  → 그 템플릿을 실제 크기로 한 장
//  ?qa=sheet&size=wide        → 모든 템플릿을 작게 한 화면에 (&one=1 레이아웃마다 하나, &k=0.3 배율)
//  window.__qaExport()        → 화면의 첫 그림을 PNG data URL로 (저장 결과 확인용)
export default function QaView({ params }) {
  const id = params.get('qa')
  const size = params.get('size') || 'wide'
  const variant = params.get('data') || 'sample'
  const ref = useRef(null)
  const base = createDefaultState()
  const state = {
    ...base,
    size,
    start: '2026-12-14',
    ...(variant === 'long'
      ? {
          title: '하늘이의 아주 길고 긴 이번 주 방송 일정표',
          notice: '일정은 상황에 따라 바뀔 수 있어요. 바뀌면 커뮤니티와 디스코드 공지 채널에 먼저 알려 드릴게요! 늘 고마워요.',
          days: base.days.map((d) => ({
            ...d,
            events: d.events.map((e) => ({ ...e, title: `${e.title} 그리고 아주 긴 제목이 붙는 날` })),
          })),
        }
      : null),
  }
  const sz = sizeOf(size)

  useEffect(() => {
    window.__qaExport = async (pixelRatio = 1) => {
      const node = ref.current
      const tpl = getTemplate(id)
      const blob = await renderPng(node, { width: sz.w, height: sz.h, pixelRatio, fontKeys: tpl.fonts })
      return new Promise((resolve) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result)
        reader.readAsDataURL(blob)
      })
    }
  }, [id, sz.w, sz.h])

  if (id === 'sheet') {
    const k = Number(params.get('k')) || 0.25
    const list = params.get('one') ? TEMPLATES.filter((t, i) => TEMPLATES.findIndex((x) => x.layout === t.layout) === i) : TEMPLATES
    return (
      <div className="schedule-app" style={{ minHeight: 0, width: '100vw', boxSizing: 'border-box', display: 'flex', flexDirection: 'row', flexWrap: 'wrap', gap: 12, padding: 12, background: '#888' }}>
        {list.map((t) => (
          <div key={t.id} style={{ width: sz.w * k, height: sz.h * k + 18, position: 'relative' }}>
            <div style={{ position: 'absolute', top: 0, left: 0, transform: `scale(${k})`, transformOrigin: '0 0' }}>
              <ScheduleImage state={{ ...state, templateId: t.id }} />
            </div>
            <span style={{ position: 'absolute', bottom: 0, left: 0, font: '12px sans-serif', color: '#fff' }}>{t.id}</span>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="schedule-app" style={{ minHeight: 0, display: 'block' }}>
      <ScheduleImage ref={ref} state={{ ...state, templateId: id }} />
    </div>
  )
}
