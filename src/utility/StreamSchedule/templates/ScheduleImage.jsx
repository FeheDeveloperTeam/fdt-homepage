import { useEffect, useMemo, useState } from 'react'
import { buildView, sizeOf } from '../scheduleData'
import { ensureFonts } from '../fonts'
import { getTemplate } from './registry'
import './base.css'

// 자캐(캐릭터 그림)를 넣었을 때의 배치. 템플릿은 이미 모든 글자 수에서 맞춰 둔 크기(variant)로 그린 뒤
// 카드처럼 줄여 한쪽에 놓고, 나머지 자리에 캐릭터를 버튜버 방송 화면처럼 크게 세운다.
//  card: 카드 위치·크기(캐릭터가 오른쪽일 때 px). 왼쪽 배치는 좌우를 뒤집는다.
//  char: 캐릭터 가운데 x, 머리 위치(top), 최대 너비·높이. 최대 높이는 화면보다 커서 전신 그림은 허리·허벅지 아래가 화면 밖으로 잘린다.
//        넓적한 반신 그림은 너비에 맞춰지고, 화면 아래까지 닿지 않으면 아래쪽에 붙여 공중에 뜨지 않게 한다.
//        floor: 반신 그림의 아래 끝을 붙일 높이(없으면 화면 바닥). 스토리는 카드가 길어 카드 윗부분에 붙인다.
//  카드는 한쪽 아래로 두고 캐릭터 가운데는 카드 옆 빈 열에 둬서, 카드 뒤에 서도 얼굴·상반신이 가려지지 않게 한다.
//  layer: 기본으로 카드 앞(front)에 설지 뒤(behind)에 설지. 사용자가 charLayer로 바꿀 수 있다.
const CHAR_FRAMES = {
  wide: { variant: 'square', card: { x: 48, y: 60, w: 960, h: 960 }, char: { cx: 1468, top: 26, maxW: 900, maxH: 1560 }, layer: 'front' },
  square: { variant: 'square', card: { x: 24, y: 296, w: 760, h: 760 }, char: { cx: 900, top: 6, maxW: 720, maxH: 1560 }, layer: 'behind' },
  portrait: { variant: 'square', card: { x: 24, y: 566, w: 760, h: 760 }, char: { cx: 770, top: 14, maxW: 760, maxH: 1820, floor: 820 }, layer: 'behind' },
  story: { variant: 'portrait', card: { x: 24, y: 871, w: 820, h: 1025 }, char: { cx: 740, top: 34, maxW: 1000, maxH: 2400, floor: 1220 }, layer: 'behind' },
}

// 그림의 가로세로 비율(불러오기 전에는 전신 그림 비율로 가정)
function useImageRatio(src) {
  const [ratios, setRatios] = useState({})
  useEffect(() => {
    if (!src || ratios[src]) return undefined
    let alive = true
    const img = new Image()
    img.onload = () => alive && img.naturalHeight && setRatios((r) => ({ ...r, [src]: img.naturalWidth / img.naturalHeight }))
    img.src = src
    return () => {
      alive = false
    }
  }, [src, ratios])
  return ratios[src] || 0.45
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

function CharacterLayer({ state, frame, sizeId, layer }) {
  const { w, h } = sizeOf(sizeId)
  const ratio = useImageRatio(state.char)
  const left = state.charSide === 'left'
  const scale = (state.charScale || 100) / 100
  const c = frame.char
  // 최대 너비·높이 안에서 가장 크게. 크기 조절은 그 결과에 곱한다.
  const fitH = Math.min(c.maxH, c.maxW / ratio)
  const height = fitH * scale
  const width = height * ratio
  let top = c.top + (fitH - height) * 0.15
  const floor = c.floor ?? h
  if (top + height < floor) top = floor - height // 아래가 비면 바닥(floor)에 붙인다
  const cx = (left ? w - c.cx : c.cx) + (state.charX / 100) * w * 0.3
  top += (state.charY / 100) * h * 0.3
  return (
    <div className={`st-char is-${layer}`} aria-hidden="true">
      <i className="st-char-glow" style={{ left: cx, top: Math.max(h * 0.12, top + Math.min(height, h) * 0.32) }} />
      <img
        className="st-char-img"
        src={state.char}
        alt=""
        draggable="false"
        style={{ width, height, left: cx - width / 2, top, transform: state.charFlip ? 'scaleX(-1)' : undefined }}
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
  const layer = state.charLayer === 'front' || state.charLayer === 'behind' ? state.charLayer : frame.layer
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
      data-char={layer}
      style={{ width: sz.w, height: sz.h, ...root.style }}
    >
      {photo}
      <CharacterLayer state={state} frame={frame} sizeId={sz.id} layer={layer} />
      <div className="st-card" style={{ left: cardX, top: frame.card.y, width: frame.card.w, height: frame.card.h }}>
        <div className={root.className} {...root.attrs} style={{ width: inner.w, height: inner.h, transform: `scale(${k})`, transformOrigin: '0 0', ...root.style }}>
          {photo}
          <Layout state={state} view={view} size={inner.id} mode={root.mode} tpl={tpl} />
        </div>
      </div>
    </div>
  )
}
