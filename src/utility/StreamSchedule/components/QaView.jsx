import { useEffect, useRef } from 'react'
import ScheduleImage from '../templates/ScheduleImage'
import { CATEGORIES, TEMPLATES, getTemplate } from '../templates/registry'
import { LIMITS, createDefaultState, newId, sizeOf } from '../scheduleData'
import { renderPng } from '../exportImage'

const QA_CHAR_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 1000">
<path d="M95 175c0-95 60-150 105-150s105 55 105 150c0 70-20 130-25 190H120c-5-60-25-120-25-190Z" fill="#3a2b5c"/>
<ellipse cx="200" cy="185" rx="88" ry="100" fill="#ffe1cf"/>
<path d="M108 170c10-80 50-110 92-110s82 30 92 110c-30-35-60-50-92-55-32 5-62 20-92 55Z" fill="#4b3a78"/>
<circle cx="168" cy="200" r="11" fill="#2b2140"/><circle cx="232" cy="200" r="11" fill="#2b2140"/>
<path d="M185 240q15 12 30 0" stroke="#c0596a" stroke-width="5" fill="none" stroke-linecap="round"/>
<path d="M170 280h60l10 40h-80Z" fill="#ffe1cf"/>
<path d="M110 330q90-30 180 0l30 330H80Z" fill="#7a5cff"/>
<path d="M80 340q-35 120-30 290l35 5q5-150 30-270Z" fill="#7a5cff"/><path d="M320 340q35 120 30 290l-35 5q-5-150-30-270Z" fill="#7a5cff"/>
<path d="M120 655h70l-5 320h-55Zm90 0h70l-10 320h-55Z" fill="#2f2a44"/>
<path d="M150 420h100v30H150Z" fill="#fff" opacity=".7"/>
</svg>`
const QA_CHAR = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(QA_CHAR_SVG)}`
// 반신(바스트업) 점검용: 가로세로가 비슷한 그림
const QA_BUST_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 860">
<path d="M230 300c0-190 110-280 170-280s170 90 170 280c0 110-30 210-40 290H270c-10-80-40-180-40-290Z" fill="#3a2b5c"/>
<ellipse cx="400" cy="320" rx="150" ry="170" fill="#ffe1cf"/>
<path d="M245 300c15-140 85-190 155-190s140 50 155 190c-50-60-100-85-155-95-55 10-105 35-155 95Z" fill="#4b3a78"/>
<circle cx="345" cy="340" r="18" fill="#2b2140"/><circle cx="455" cy="340" r="18" fill="#2b2140"/>
<path d="M375 410q25 20 50 0" stroke="#c0596a" stroke-width="8" fill="none" stroke-linecap="round"/>
<path d="M350 480h100l15 60H335Z" fill="#ffe1cf"/>
<path d="M60 860c20-200 150-320 340-330 190 10 320 130 340 330Z" fill="#7a5cff"/>
<path d="M330 600h140v40H330Z" fill="#fff" opacity=".7"/>
</svg>`
const QA_BUST = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(QA_BUST_SVG)}`

// 개발 모드 전용 점검 화면(배포 빌드에는 빠진다).
//  ?qa=<템플릿 id>&size=wide  → 그 템플릿을 실제 크기로 한 장 (&data=long 긴 글, &data=max 글자 수 제한 끝까지 + 하루 3개씩)
//  ?qa=sheet&size=wide        → 모든 템플릿을 작게 한 화면에 (&one=1 레이아웃마다 하나, &k=0.3 배율)
//  &char=1(&side=left)       → 점검용 캐릭터를 넣어 자캐 자리 확인
//  ?qa=og                    → 공유 미리보기 그림(1200×630) 구성. public/og-stream-schedule.png를 만들 때 쓴다.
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
  // 글자 수 제한까지 가장 넓은 한글로 꽉 채운 최악의 경우
  const fill = (n, text = '가나다라마바사아자차카타파하') => text.repeat(4).slice(0, n)
  if (variant === 'max') {
    Object.assign(state, {
      title: fill(LIMITS.title, '이번주방송일정표입니다아주길어요'),
      name: fill(LIMITS.name, '하늘하늘하늘하늘하늘'),
      handle: fill(LIMITS.handle, '@haneul_live_streamer'),
      notice: fill(LIMITS.notice, '일정은 상황에 따라 바뀔 수 있어요. 바뀌면 커뮤니티와 디스코드 공지에 먼저 알려 드릴게요! 항상 고마워요 '),
      offLabel: fill(LIMITS.offLabel, '쉬는날임'),
      timezone: fill(LIMITS.timezone, 'UTC+9'),
      platforms: [
        { id: 'chzzk', on: true, text: fill(LIMITS.platform, '하늘하늘하늘하늘하늘하늘하늘하늘하늘하늘') },
        { id: 'youtube', on: true, text: fill(LIMITS.platform, '@haneul_live_streamer') },
        { id: 'x', on: true, text: fill(LIMITS.platform, '@haneul_live_streamer') },
      ],
      days: base.days.map((d, i) => ({
        off: i === 2,
        events: Array.from({ length: 3 }, (_, k) => ({
          id: newId(),
          time: ['오후 11시', '20:00', '24:00'][k].slice(0, LIMITS.time),
          title: fill(LIMITS.eventTitle, '시청자참여내전랭크승급전도전하는날입니다'),
          tag: ['custom', 'scrim', 'tourney'][k],
          tagText: fill(LIMITS.tagText, '대회본선'),
        })),
      })),
    })
  }
  // &char=1 → 점검용 캐릭터(전신 실루엣 SVG), &char=2 → 반신 그림. &side=left로 왼쪽 배치, &layer=front|behind로 겹침.
  if (params.get('char')) {
    Object.assign(state, {
      char: params.get('char') === '2' ? QA_BUST : QA_CHAR,
      charSide: params.get('side') === 'left' ? 'left' : 'right',
      charLayer: params.get('layer') || 'auto',
    })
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

  if (id === 'og') {
    // 템플릿 세 장을 겹쳐 놓고 왼쪽에 이름과 숫자를 적은 1200×630 공유 그림
    const card = (templateId, cardSize, k, style) => {
      const s = sizeOf(cardSize)
      return (
        <div style={{ position: 'absolute', width: s.w * k, height: s.h * k, borderRadius: 14, overflow: 'hidden', boxShadow: '0 24px 60px rgba(0,0,0,.55), 0 0 0 1px rgba(255,255,255,.08)', ...style }}>
          <div style={{ transform: `scale(${k})`, transformOrigin: '0 0' }}>
            <ScheduleImage state={{ ...state, size: cardSize, templateId }} />
          </div>
        </div>
      )
    }
    return (
      <div className="schedule-app" style={{ minHeight: 0, display: 'block' }}>
        <div id="og" style={{ position: 'relative', width: 1200, height: 630, overflow: 'hidden', background: 'radial-gradient(80% 90% at 80% 30%, #1d2a5c 0%, #0c1024 55%, #070912 100%)', fontFamily: "'Pretendard Variable', sans-serif", color: '#fff' }}>
          <div style={{ position: 'absolute', inset: 0, backgroundImage: 'linear-gradient(rgba(255,255,255,.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.035) 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
          {card('hud-tactical', 'portrait', 0.29, { left: 655, top: 150, transform: 'rotate(-7deg)' })}
          {card('arcade-rainbow', 'portrait', 0.29, { left: 905, top: 95, transform: 'rotate(6deg)' })}
          {card('esports-champion', 'wide', 0.3, { left: 640, top: 330 })}
          <div style={{ position: 'absolute', left: 72, top: 92, width: 560 }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, padding: '7px 14px', borderRadius: 999, background: 'rgba(120,150,255,.16)', border: '1px solid rgba(140,170,255,.35)', fontSize: 20, fontWeight: 700, color: '#b9c8ff' }}>
              🎮 게임 스트리머용 · 무료
            </div>
            <div style={{ marginTop: 26, fontSize: 74, fontWeight: 900, lineHeight: 1.08, letterSpacing: '-0.03em' }}>
              방송 일정표
              <br />
              <span style={{ background: 'linear-gradient(90deg, #7cc4ff, #b48cff)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>메이커</span>
            </div>
            <div style={{ marginTop: 22, fontSize: 25, lineHeight: 1.5, color: '#c4cbe0', fontWeight: 500 }}>
              일정만 적으면 주간 방송 스케줄표 완성.
              <br />
              워터마크 없이 PNG로 바로 저장하세요.
            </div>
            <div style={{ display: 'flex', gap: 12, marginTop: 34 }}>
              {[[CATEGORIES.length, '카테고리'], [TEMPLATES.length, '템플릿'], [4, '크기']].map(([n, label]) => (
                <div key={label} style={{ padding: '12px 18px', borderRadius: 14, background: 'rgba(255,255,255,.06)', border: '1px solid rgba(255,255,255,.12)' }}>
                  <b style={{ fontSize: 30, fontWeight: 900 }}>{n}</b>
                  <span style={{ marginLeft: 6, fontSize: 19, color: '#aab3cc' }}>{label}</span>
                </div>
              ))}
            </div>
          </div>
          <div style={{ position: 'absolute', left: 72, bottom: 40, fontSize: 19, fontWeight: 600, color: '#7d88a8', letterSpacing: '0.02em' }}>fehe.dev/utility/stream-schedule</div>
        </div>
      </div>
    )
  }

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
