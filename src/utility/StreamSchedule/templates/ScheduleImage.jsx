import { useEffect, useMemo, useState } from 'react'
import { buildView, sizeOf } from '../scheduleData'
import { ensureFonts } from '../fonts'
import { getTemplate } from './registry'
import './base.css'

// 자캐(캐릭터 그림)를 넣었을 때의 배치: 화면을 나눠 한쪽은 캐릭터 자리, 다른 쪽은 일정 칸(.st-panel).
// 캐릭터 칸은 화면의 3분의 1쯤(한쪽을 통째로 잡아먹지 않게). 일정 칸은 이미 모든 글자 수에서 맞춰 둔 크기(variant)의 템플릿을
// 칸 높이에 맞게 줄이고 남는 너비만큼 옆으로 넓혀 가장자리까지 채운다
// — 카드처럼 띄워 붙이지 않고 화면을 나눈 모양이라 버튜버 방송 일정표처럼 캐릭터가 한 칸을 통째로 쓴다.
// 값은 캐릭터가 왼쪽일 때 px이고, 오른쪽이면 좌우를 뒤집는다.
//  panel: 일정 칸 위치·크기 / char: 캐릭터 가운데 x(cx), 머리 위치(top), 최대 너비·높이(maxW·maxH).
//         전신 그림은 maxH가 화면보다 커서 허리·허벅지 아래가 칸 뒤나 화면 밖으로 잘린다. 반신 그림은 너비에 맞추고
//         바닥(floor, 없으면 화면 아래)까지 내려 공중에 뜨지 않게 한다.
//  layer: 캐릭터가 일정 칸 경계와 겹칠 때 앞(front)·뒤(behind) 기본값. 사용자가 charLayer로 바꿀 수 있다.
const CHAR_FRAMES = {
  wide: { variant: 'square', panel: { x: 620, y: 0, w: 1300, h: 1080 }, char: { cx: 320, top: 40, maxW: 600, maxH: 1500 }, layer: 'behind' },
  square: { variant: 'story', panel: { x: 340, y: 0, w: 740, h: 1080 }, char: { cx: 180, top: 34, maxW: 420, maxH: 1300 }, layer: 'behind' },
  portrait: { variant: 'story', panel: { x: 321, y: 0, w: 759, h: 1350 }, char: { cx: 170, top: 40, maxW: 440, maxH: 1700 }, layer: 'behind' },
  story: { variant: 'portrait', panel: { x: 0, y: 640, w: 1080, h: 1280 }, char: { cx: 540, top: 48, maxW: 640, maxH: 1700, floor: 700 }, layer: 'behind', stack: true },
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
  const right = state.charSide === 'right'
  const scale = (state.charScale || 100) / 100
  const c = frame.char
  // 최대 너비·높이 안에서 가장 크게. 크기 조절은 그 결과에 곱한다.
  const fitH = Math.min(c.maxH, c.maxW / ratio)
  const height = fitH * scale
  const width = height * ratio
  let top = c.top + (fitH - height) * 0.15
  const floor = c.floor ?? h
  if (top + height < floor) top = floor - height // 아래가 비면 바닥(floor)에 붙인다
  const cx = (right ? w - c.cx : c.cx) + (state.charX / 100) * w * 0.3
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

// 아직 그림을 안 넣은 자캐 자리. 캐릭터가 들어갈 크기 그대로 반신 실루엣과 안내 글을 그린다.
// 저장(Stage)은 자리가 비어 있으면 막으므로 이 모양이 그대로 PNG로 나가지는 않는다.
function CharSlot({ frame, sizeId, right }) {
  const { w, h } = sizeOf(sizeId)
  const p = frame.panel
  const c = frame.char
  // 캐릭터 쪽에서 보이는 칸: 가로로 나누면 일정 칸 옆, 세로형은 일정 칸 위
  const area = frame.stack ? { x: 0, w, h: p.y } : { x: right ? p.x + p.w : 0, w: w - p.w, h }
  // 실루엣은 실제 캐릭터와 같은 자리·크기(칸이 좁으면 일부가 일정 칸 뒤로 들어간다). 바닥에 붙인다.
  const sw = Math.min(c.maxW, (area.h - c.top) * 0.95)
  const sh = sw * 1.05
  const cx = right ? w - c.cx : c.cx
  const bottom = c.floor ?? h
  // 안내 글은 보이는 칸 가운데
  const lw = area.w * 0.86
  const lx = area.x + (area.w - lw) / 2
  const fs = Math.round(Math.max(24, Math.min(44, area.w * 0.07)))
  return (
    <div className="st-char st-slot" aria-hidden="true">
      <svg className="st-slot-shape" viewBox="0 0 400 420" style={{ left: cx - sw / 2, top: bottom - sh, width: sw, height: sh }}>
        <ellipse cx="200" cy="128" rx="86" ry="96" />
        <path d="M28 420c6-104 70-172 172-176 102 4 166 72 172 176Z" />
      </svg>
      <div className="st-slot-label" style={{ left: lx, width: lw, top: bottom - sh * 0.3, fontSize: fs }}>
        <b>자캐 자리</b>
        <span>투명 배경 PNG를 넣어 주세요</span>
      </div>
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

  const slot = state.charSlot !== false
  if (!slot) {
    const root = rootProps(state, tpl, sz, view)
    return (
      <div ref={ref} className={root.className} {...root.attrs} style={{ width: sz.w, height: sz.h, ...root.style }}>
        {photo}
        <Layout state={state} view={view} size={sz.id} mode={root.mode} tpl={tpl} />
      </div>
    )
  }

  // 자캐 자리가 있으면(그림을 아직 안 넣었어도): 바깥(실제 크기) 안에 템플릿 카드 + 캐릭터. 바깥도 같은 템플릿 클래스·속성을 달아 바탕색이 이어지고,
  // data-size는 카드 안 템플릿과 같게 둬서 크기별 규칙이 섞이지 않게 한다(실제 크기는 data-frame).
  const frame = CHAR_FRAMES[sz.id]
  const layer = state.charLayer === 'front' || state.charLayer === 'behind' ? state.charLayer : frame.layer
  const inner = sizeOf(frame.variant)
  const root = rootProps(state, tpl, inner, view)
  const right = state.charSide === 'right'
  const p = frame.panel
  // 칸 높이에 맞춰 줄이고, 남는 너비만큼 템플릿을 옆으로 넓혀 그린다(넓히기만 하므로 글자가 넘치지 않는다).
  const k = p.h / inner.h
  const innerW = Math.max(inner.w, p.w / k)
  const panelX = right ? sz.w - p.x - p.w : p.x
  return (
    <div
      ref={ref}
      className={`${root.className} st-frame`}
      {...root.attrs}
      data-frame={sz.id}
      data-char={layer}
      data-side={frame.stack ? 'top' : right ? 'right' : 'left'}
      style={{ width: sz.w, height: sz.h, ...root.style }}
    >
      {photo}
      {state.char ? (
        <CharacterLayer state={state} frame={frame} sizeId={sz.id} layer={layer} />
      ) : (
        <CharSlot frame={frame} sizeId={sz.id} right={right} />
      )}
      <div className="st-panel" style={{ left: panelX, top: p.y, width: p.w, height: p.h }}>
        <div className={root.className} {...root.attrs} style={{ width: innerW, height: inner.h, transform: `scale(${k})`, transformOrigin: '0 0', ...root.style }}>
          {photo}
          <Layout state={state} view={view} size={inner.id} mode={root.mode} tpl={tpl} />
        </div>
      </div>
    </div>
  )
}
