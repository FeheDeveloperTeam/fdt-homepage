import { useEffect, useMemo, useState } from 'react'
import { buildView, sizeOf } from '../scheduleData'
import { ensureFonts } from '../fonts'
import { getTemplate } from './registry'
import './base.css'

// 자캐(캐릭터 그림)를 넣었을 때의 배치: 한쪽은 캐릭터 칸(col), 다른 쪽은 일정 칸(.st-panel).
// - 캐릭터 칸은 화면의 3분의 1쯤에서 시작해, 그림이 넓으면(반신 그림) 최대 colMax까지만 넓힌다. 한쪽을 통째로 잡아먹지 않게.
// - 그림은 칸 너비에 억지로 맞춰 줄이지 않는다(그러면 찌부돼 보인다). 높이 기준으로 크게 그리고, 칸보다 넓으면 바깥(화면 가장자리) 쪽으로
//   밀어 어깨·팔이 화면 밖으로 자연스럽게 잘리게 한다(그림 폭의 BLEED만큼까지).
// - 일정 칸은 바탕을 비워 화면 바탕이 끊김 없이 이어진다(칸 경계선 없음). 템플릿은 이미 모든 글자 수에서 맞춰 둔 크기(variant)를
//   칸에 맞게 줄이고, 남는 너비·높이만큼 템플릿을 넓혀 채운다(넓히기만 하므로 글자가 넘치지 않는다).
// - 머리 위에는 이름을 크게 쓴다(charMark). 머리가 글자 아래쪽을 살짝 가린다.
// 값은 캐릭터가 왼쪽일 때 px이고, 오른쪽이면 좌우를 뒤집는다.
//  char: 머리 위치(top), 최대 높이(maxH), 일정 칸으로 넘어가도 되는 폭(overlap). 전신 그림은 maxH가 화면보다 커서 허리 아래가 화면 밖으로
//        잘린다. 반신 그림은 바닥(floor, 없으면 화면 아래)에 붙인다. 세로형(stack)은 위가 캐릭터 칸(높이 col), maxW로 너비를 막는다.
//  mark: 머리 위 이름의 기본 위쪽 위치(y)와 최대 글자 크기(fs)
//  layer: 캐릭터가 일정 칸과 겹칠 때 앞(front)·뒤(behind) 기본값. 뒤면 칸 경계에서 부드럽게 사라진다.
const BLEED = 0.2
const CHAR_FRAMES = {
  wide: { variant: 'square', colMin: 600, colMax: 720, char: { top: 40, maxH: 1560, overlap: 44 }, mark: { y: 44, fs: 168 }, layer: 'behind' },
  square: { variant: 'story', colMin: 340, colMax: 420, char: { top: 34, maxH: 1320, overlap: 30 }, mark: { y: 40, fs: 120 }, layer: 'behind' },
  portrait: { variant: 'story', colMin: 321, colMax: 430, char: { top: 40, maxH: 1720, overlap: 30 }, mark: { y: 48, fs: 116 }, layer: 'behind' },
  story: { variant: 'portrait', stack: true, col: 640, char: { top: 48, maxW: 760, maxH: 1700, floor: 720 }, mark: { y: 60, fs: 150 }, layer: 'behind' },
}

// 이름 글자 폭(한글·한자는 1, 영문·숫자는 0.62, 빈칸은 0.3 글자 크기로 셈)
function textWidth(text) {
  let n = 0
  for (const ch of text) n += /\s/.test(ch) ? 0.3 : /[\u1100-\u11ff\u3000-\u9fff\uac00-\ud7a3\uff00-\uffef]/.test(ch) ? 1 : 0.62
  return n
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

// 자캐 화면 한 장의 배치: 캐릭터 칸 너비, 일정 칸, 머리 위 이름, 캐릭터(또는 빈 자리 실루엣) 상자.
// ratio는 그림의 가로/세로(빈 자리는 반신 실루엣 비율). 사용자 크기·위치 조절(scale·dx·dy)은 캐릭터에만 더하고 칸·이름은 그대로 둔다.
function composeFrame(base, sz, state, ratio, { scale = 1, dx = 0, dy = 0 } = {}) {
  const c = base.char
  const right = state.charSide === 'right'
  const name = state.charMark === false ? '' : state.name.trim()
  const fsOf = (room) => (name ? Math.round(Math.min(base.mark.fs, room / textWidth(name))) : 0)

  let col
  let panel
  if (base.stack) {
    col = base.col
    panel = { x: 0, y: col, w: sz.w, h: sz.h - col }
  } else {
    // 그림을 화면 높이에 알맞게 그렸을 때 필요한 칸 너비(전신은 허리쯤에서 잘리므로 1.45배 높이로 셈)
    const fs0 = fsOf(base.colMin * 0.9)
    const top0 = name ? Math.max(c.top, base.mark.y + fs0 * 0.78) : c.top
    const need = Math.min(c.maxH, (sz.h - top0) * (ratio < 0.6 ? 1.45 : 1)) * ratio
    col = Math.round(Math.min(base.colMax, Math.max(base.colMin, need * (1 - BLEED) - c.overlap)))
    panel = { x: right ? 0 : col, y: 0, w: sz.w - col, h: sz.h }
  }

  const fs = fsOf(base.stack ? sz.w * 0.84 : col * 0.9)
  const mark = name ? { name, fs, y: base.mark.y, x: base.stack ? sz.w / 2 : right ? sz.w - col / 2 : col / 2 } : null
  const top0 = mark ? Math.max(c.top, mark.y + fs * 0.78) : c.top
  const floor = c.floor ?? sz.h
  const maxW = base.stack ? c.maxW : (col + c.overlap) / (1 - BLEED)
  let fitH = Math.min(c.maxH, maxW / ratio)
  // 세로형의 반신 그림은 어깨까지 위 칸 안에 들어오게(목 아래가 일정 칸에 가려 머리만 떠 보이지 않게)
  if (base.stack && ratio >= 0.6) fitH = Math.min(fitH, floor + 30 - top0)
  // 기본 자리(크기 조절 전): 머리를 top0에, 아래가 비면 바닥에 붙인다
  let baseTop = top0
  if (baseTop + fitH < floor) baseTop = floor - fitH
  // 반신 그림이 바닥에 붙어 머리가 낮으면 이름도 머리 바로 위로 내려온다
  if (mark && baseTop - fs * 0.8 > mark.y) mark.y = Math.round(baseTop - fs * 0.8)

  const height = fitH * scale
  const width = height * ratio
  let top = baseTop + (fitH - height) * 0.15
  if (top + height < floor) top = floor - height
  let left
  if (base.stack) left = sz.w / 2 - width / 2
  else {
    left = col / 2 - width / 2
    const limit = col + c.overlap
    // 칸을 넘치면 바깥으로 밀되, 그림 폭의 BLEED(조금 키운 경우 3분의 1)보다 많이 화면 밖으로 나가지는 않게 한다.
    if (left + width > limit) left = Math.max(limit - width, Math.min(left, -width * Math.max(BLEED, scale > 1 ? 0.34 : BLEED)))
    if (right) left = sz.w - left - width
  }
  const box = { left: left + (dx / 100) * sz.w * 0.3, top: top + (dy / 100) * sz.h * 0.3, width, height }
  return { col, panel, mark, box, right, floor }
}

// 일정 칸 쪽 가장자리에서 그림이 부드럽게 사라지게 하는 가림막(뒤에 둘 때). 앞에 두면 가리지 않는다.
function fadeMask(base, fr, layer) {
  if (layer === 'front') return undefined
  if (base.stack) return `linear-gradient(to bottom, #000 ${fr.panel.y - 40}px, transparent ${fr.floor}px)`
  const solid = fr.col - 28
  const clear = fr.col + base.char.overlap
  return `linear-gradient(to ${fr.right ? 'left' : 'right'}, #000 ${solid}px, transparent ${clear}px)`
}

function CharMark({ mark, tpl }) {
  return (
    <div
      className="st-mark"
      aria-hidden="true"
      style={{ left: mark.x, top: mark.y, fontSize: mark.fs, fontFamily: tpl.mark?.font, fontWeight: tpl.mark?.weight ?? 900 }}
    >
      {mark.name}
    </div>
  )
}

function CharacterLayer({ src, flip, box, layer, mask }) {
  return (
    <div className={`st-char is-${layer}`} aria-hidden="true" style={mask ? { maskImage: mask, WebkitMaskImage: mask } : undefined}>
      <img
        className="st-char-img"
        src={src}
        alt=""
        draggable="false"
        style={{ width: box.width, height: box.height, left: box.left, top: box.top, transform: flip ? 'scaleX(-1)' : undefined }}
      />
    </div>
  )
}

// 아직 그림을 안 넣은 자캐 자리. 반신 그림이 들어갈 크기·자리 그대로 실루엣과 안내 글을 그린다.
// 저장(Stage)은 자리가 비어 있으면 막으므로 이 모양이 그대로 PNG로 나가지는 않는다.
function CharSlot({ fr, sz, stack, mask }) {
  const { box } = fr
  // 안내 글은 보이는 칸 가운데, 실루엣 어깨쯤
  const area = stack ? { x: 0, w: sz.w } : { x: fr.right ? sz.w - fr.col : 0, w: fr.col }
  const lw = area.w * 0.86
  const fs = Math.round(Math.max(24, Math.min(44, area.w * 0.07)))
  const labelTop = Math.min(box.top + box.height * 0.7, (stack ? fr.panel.y : sz.h) - fs * 3)
  return (
    <div className="st-char st-slot" aria-hidden="true" style={{ maskImage: mask, WebkitMaskImage: mask }}>
      <svg className="st-slot-shape" viewBox="0 0 400 420" style={{ left: box.left, top: box.top, width: box.width, height: box.height }}>
        <ellipse cx="200" cy="128" rx="86" ry="96" />
        <path d="M28 420c6-104 70-172 172-176 102 4 166 72 172 176Z" />
      </svg>
      <div className="st-slot-label" style={{ left: area.x + (area.w - lw) / 2, width: lw, top: labelTop, fontSize: fs }}>
        <b>자캐 자리</b>
        <span>투명 배경 PNG를 넣어 주세요</span>
      </div>
    </div>
  )
}

// 무료 계정 표시(워터마크): 캐릭터 반대쪽 아래 귀퉁이에 작게 「방송 일정표 메이커 · 사이트 주소」 한 줄.
// 두 줄로 하면 높이가 늘어 여러 템플릿의 맨 아래 채널 줄과 겹쳐서, 낮고 얇은 한 줄로 아래 가장자리에 붙인다. 이용권 계정은 넣지 않는다(Stage가 watermark를 정함).
const WATERMARK_NAME = '방송 일정표 메이커'
const WATERMARK_URL = 'https://www.fehe.dev/utility/stream-schedule'
function Watermark({ sz, side }) {
  const u = Math.min(sz.w, sz.h) / 1080
  const left = side === 'right'
  return (
    <div className="st-watermark" aria-hidden="true" style={{ fontSize: Math.round(14 * u), bottom: Math.round(8 * u), [left ? 'left' : 'right']: Math.round(12 * u) }}>
      <svg viewBox="0 0 16 16" width="1.15em" height="1.15em">
        <rect x="1.5" y="2.5" width="13" height="12" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path d="M1.5 6.5h13M5 1v3M11 1v3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="11" cy="10.5" r="1.7" fill="#ff4d5e" />
      </svg>
      <span className="st-wm-text">
        <b>{WATERMARK_NAME}</b>
        <i aria-hidden="true">·</i>
        <small>{WATERMARK_URL}</small>
      </span>
    </div>
  )
}

// 일정표 그림 한 장. 늘 실제 출력 크기로 그리고, 줄여 보이는 건 바깥 컨테이너가 맡는다.
// watermark: 이용권이 없는 계정이면 true(미리보기와 저장본 모두에 작은 표시).
export default function ScheduleImage({ state, templateId, size, watermark = false, ref }) {
  const tpl = getTemplate(templateId ?? state.templateId)
  const sz = sizeOf(size ?? state.size)
  const view = useMemo(() => buildView(state), [state])
  const charRatio = useImageRatio(state.char)

  useEffect(() => {
    ensureFonts(tpl.fonts)
  }, [tpl])

  const Layout = tpl.component
  // 화면 전체에 까는 그림(있는 템플릿만). 자캐 화면에서는 캐릭터 칸까지 이어지도록 바깥에 한 번만 그린다.
  const Backdrop = tpl.backdrop
  // 맨 위에 덮는 빛·그늘·초점 나간 앞 물체·입자(있는 템플릿만). 캐릭터와 일정 칸이 같은 빛 안에 있게 한다.
  const Front = tpl.front
  const photo = state.bg && <div className="st-photo" style={{ backgroundImage: `url(${state.bg})` }} aria-hidden="true" />

  const slot = state.charSlot !== false
  if (!slot) {
    const root = rootProps(state, tpl, sz, view)
    return (
      <div ref={ref} className={root.className} {...root.attrs} style={{ width: sz.w, height: sz.h, ...root.style, '--lx': -1 }}>
        {photo}
        {Backdrop && <Backdrop layout={tpl.layout} palette={tpl.palette} w={sz.w} h={sz.h} />}
        <Layout state={state} view={view} size={sz.id} mode={root.mode} tpl={tpl} />
        {Front && <Front layout={tpl.layout} palette={tpl.palette} w={sz.w} h={sz.h} />}
        {watermark && <Watermark sz={sz} />}
      </div>
    )
  }

  // 자캐 자리가 있으면(그림을 아직 안 넣었어도): 바깥(실제 크기) 안에 일정 칸 + 캐릭터. 바깥도 같은 템플릿 클래스·속성을 달아 바탕이 이어지고,
  // data-size는 칸 안 템플릿과 같게 둬서 크기별 규칙이 섞이지 않게 한다(실제 크기는 data-frame). 칸 안 템플릿은 바탕을 비운다(base.css).
  const base = CHAR_FRAMES[sz.id]
  const layer = state.charLayer === 'front' || state.charLayer === 'behind' ? state.charLayer : base.layer
  const inner = sizeOf(base.variant)
  const root = rootProps(state, tpl, inner, view)
  const fr = state.char
    ? composeFrame(base, sz, state, charRatio, { scale: (state.charScale || 100) / 100, dx: state.charX, dy: state.charY })
    : composeFrame(base, sz, state, 400 / 420)
  const p = fr.panel
  // 칸에 맞춰 줄이고, 남는 너비·높이만큼 템플릿을 넓혀 그린다.
  const k = Math.min(p.h / inner.h, p.w / inner.w)
  const side = base.stack ? 'top' : fr.right ? 'right' : 'left'
  const mask = fadeMask(base, fr, state.char ? layer : 'behind')
  return (
    <div ref={ref} className={`${root.className} st-frame`} {...root.attrs} data-frame={sz.id} data-char={layer} data-side={side} style={{ width: sz.w, height: sz.h, ...root.style, '--lx': side === 'right' ? -1 : 1 }}>
      {photo}
      {Backdrop && <Backdrop layout={tpl.layout} palette={tpl.palette} w={sz.w} h={sz.h} side={side} col={fr.col} />}
      {fr.mark && <CharMark mark={fr.mark} tpl={tpl} />}
      {state.char ? (
        <CharacterLayer src={state.char} flip={state.charFlip} box={fr.box} layer={layer} mask={mask} />
      ) : (
        <CharSlot fr={fr} sz={sz} stack={base.stack} mask={mask} />
      )}
      <div className="st-panel" style={{ left: p.x, top: p.y, width: p.w, height: p.h }}>
        <div className={root.className} {...root.attrs} style={{ width: p.w / k, height: p.h / k, transform: `scale(${k})`, transformOrigin: '0 0', ...root.style }}>
          <Layout state={state} view={view} size={inner.id} mode={root.mode} tpl={tpl} framed />
        </div>
      </div>
      {Front && <Front layout={tpl.layout} palette={tpl.palette} w={sz.w} h={sz.h} side={side} col={fr.col} />}
      {watermark && <Watermark sz={sz} side={side} />}
    </div>
  )
}
