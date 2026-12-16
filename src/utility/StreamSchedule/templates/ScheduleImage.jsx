import { useEffect, useMemo } from 'react'
import { buildView, sizeOf } from '../scheduleData'
import { ensureFonts } from '../fonts'
import { getTemplate } from './registry'
import './base.css'

// 자캐(캐릭터 그림)를 넣었을 때의 배치. 템플릿은 이미 모든 글자 수에서 맞춰 둔 크기(variant)로 그린 뒤
// 카드처럼 줄여 놓고, 남는 자리에 캐릭터를 세운다. 그래서 어떤 템플릿이든 캐릭터 자리가 생기고 틀이 깨지지 않는다.
//  card: 카드 위치·크기(오른쪽 배치 기준 px). 왼쪽 배치는 좌우를 뒤집는다.
//  char: 캐릭터 가운데 x, 위(top) 또는 아래(bottom) 기준, 높이. front면 카드 앞, behind면 카드 뒤에서 고개를 내민다.
const CHAR_FRAMES = {
  wide: { variant: 'square', card: { x: 44, y: 44, w: 992, h: 992 }, char: { cx: 1478, bottom: 0, h: 1050 }, layer: 'front' },
  square: { variant: 'square', card: { x: 30, y: 196, w: 854, h: 854 }, char: { cx: 836, top: 18, h: 900 }, layer: 'behind' },
  portrait: { variant: 'square', card: { x: 36, y: 306, w: 1008, h: 1008 }, char: { cx: 790, top: 26, h: 980 }, layer: 'behind' },
  story: { variant: 'portrait', card: { x: 36, y: 624, w: 1008, h: 1260 }, char: { cx: 760, top: 70, h: 1650 }, layer: 'behind' },
}

function rootProps(state, tpl, sz, view) {
  const mode = tpl.modes?.[sz.id] || (sz.id === 'wide' ? 'cols' : 'rows')
  return {
    mode,
    className: `st st-${tpl.layout} pal-${tpl.palette}`,
    attrs: {
      'data-size': sz.id,
      'data-mode': mode,
      'data-tone': tpl.dark ? 'dark' : 'light',
      'data-dense': view.dense,
      'data-title-long': [...state.title].length > 10 ? '' : undefined,
      'data-title-ink': state.titleColor ? '' : undefined,
    },
    style: {
      ...tpl.vars,
      ...(state.accent ? { '--accent': state.accent } : null),
      // 일정 글자색: 본문 글자(--ink)를 바꾸고, 보조 글자(--muted)는 그 색을 옅게 해서 따라가게 한다.
      ...(state.textColor ? { '--ink': state.textColor, '--muted': `color-mix(in srgb, ${state.textColor} 68%, transparent)` } : null),
      ...(state.titleColor ? { '--title-ink': state.titleColor } : null),
      '--dim': state.bgDim / 100,
    },
  }
}

function CharacterLayer({ state, frame, sizeId }) {
  const { w, h } = sizeOf(sizeId)
  const left = state.charSide === 'left'
  const scale = (state.charScale || 100) / 100
  const height = frame.char.h * scale
  const cx = (left ? w - frame.char.cx : frame.char.cx) + (state.charX / 100) * w * 0.3
  const dy = (state.charY / 100) * h * 0.3
  const pos = frame.char.bottom !== undefined ? { bottom: frame.char.bottom - dy } : { top: frame.char.top + dy }
  return (
    <div className={`st-char is-${frame.layer}`} aria-hidden="true">
      <i className="st-char-glow" style={{ left: cx, top: frame.char.bottom !== undefined ? h * 0.55 : frame.char.top + height * 0.22 }} />
      <img
        className="st-char-img"
        src={state.char}
        alt=""
        draggable="false"
        style={{ height, left: cx, ...pos, transform: `translateX(-50%)${state.charFlip ? ' scaleX(-1)' : ''}` }}
      />
    </div>
  )
}

// 일정표 그림 한 장. 늘 실제 출력 크기로 그리고, 줄여 보이는 건 바깥 컨테이너가 맡는다.
export default function ScheduleImage({ state, templateId, size, ref }) {
  const tpl = getTemplate(templateId ?? state.templateId)
  const sz = sizeOf(size ?? state.size)
  const view = useMemo(() => buildView(state), [state])

  useEffect(() => {
    ensureFonts(tpl.fonts)
  }, [tpl])

  const Layout = tpl.component
  const photo = state.bg && <div className="st-photo" style={{ backgroundImage: `url(${state.bg})` }} aria-hidden="true" />

  if (!state.char) {
    const root = rootProps(state, tpl, sz, view)
    return (
      <div ref={ref} className={root.className} {...root.attrs} style={{ width: sz.w, height: sz.h, ...root.style }}>
        {photo}
        <Layout state={state} view={view} size={sz.id} mode={root.mode} tpl={tpl} />
      </div>
    )
  }

  // 캐릭터가 있으면: 바깥(실제 크기) 안에 템플릿 카드 + 캐릭터. 바깥도 같은 템플릿 클래스·속성을 달아 바탕색이 이어지고,
  // data-size는 카드 안 템플릿과 같게 둬서 크기별 규칙이 섞이지 않게 한다(실제 크기는 data-frame).
  const frame = CHAR_FRAMES[sz.id]
  const inner = sizeOf(frame.variant)
  const root = rootProps(state, tpl, inner, view)
  const left = state.charSide === 'left'
  const k = frame.card.w / inner.w
  const cardX = left ? sz.w - frame.card.x - frame.card.w : frame.card.x
  return (
    <div
      ref={ref}
      className={`${root.className} st-frame`}
      {...root.attrs}
      data-frame={sz.id}
      data-char={frame.layer}
      style={{ width: sz.w, height: sz.h, ...root.style }}
    >
      {photo}
      <CharacterLayer state={state} frame={frame} sizeId={sz.id} />
      <div className="st-card" style={{ left: cardX, top: frame.card.y, width: frame.card.w, height: frame.card.h }}>
        <div className={root.className} {...root.attrs} style={{ width: inner.w, height: inner.h, transform: `scale(${k})`, transformOrigin: '0 0', ...root.style }}>
          {photo}
          <Layout state={state} view={view} size={inner.id} mode={root.mode} tpl={tpl} />
        </div>
      </div>
    </div>
  )
}
