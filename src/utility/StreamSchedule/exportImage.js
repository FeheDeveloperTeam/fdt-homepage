import { toBlob } from 'html-to-image'
import { buildFontEmbedCss } from './fonts'

const isSafari = () =>
  typeof navigator !== 'undefined' && /^((?!chrome|android|crios|fxios).)*safari/i.test(navigator.userAgent)

// html-to-image는 계산된 스타일의 cssText가 비어 있으면(Chrome·Firefox) 속성을 하나씩 옮기면서
// font-size를 「정수로 내림 − 0.1px」로 바꿔 버린다. em으로 크기를 잡은 템플릿은 글자가 미리보기보다 작아지고
// 줄바꿈이 달라지므로, 저장하는 동안에만 cssText를 채워 돌려줘 값이 그대로 복사되게 한다.
// 너비·높이 계산값은 유효숫자 6자리로 반올림돼 나와서, 글자에 꼭 맞던 칸이 저장본에서 아주 조금 넘치거나 모자라
// 줄바꿈이 생긴다. Chrome의 배치 단위(1/64px)에 가장 가까운 값으로 되돌려 원래 크기를 그대로 적는다.
const SIZE_PROPS = /^(width|height|inline-size|block-size|(min|max)-(width|height)|padding-.+|margin-.+|gap|row-gap|column-gap|top|right|bottom|left|flex-basis)$/
const exactSize = (value) => {
  if (!value.endsWith('px')) return value
  const n = parseFloat(value)
  if (!Number.isFinite(n)) return value
  const snapped = Math.round(n * 64) / 64
  return Math.abs(snapped - n) < 0.002 ? `${snapped}px` : value
}

// 그림으로 그릴 때는 글자 폭이 화면보다 아주 조금 넓게 잡히기도 한다. 칸 너비가 글자에 꼭 맞춰져 있고
// overflow-wrap: anywhere라서 「치지/직」처럼 한 글자가 밑으로 떨어지므로, 화면에서 한 줄이던 글은 저장할 때도 한 줄로 묶는다.
function isSingleLineText(el, cs) {
  if (!(el instanceof HTMLElement)) return false
  const hasText = [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent.trim())
  if (!hasText) return false
  const fontSize = parseFloat(cs.fontSize) || 16
  const lineHeight = cs.lineHeight === 'normal' ? fontSize * 1.35 : parseFloat(cs.lineHeight) || fontSize * 1.35
  const box = el.offsetHeight - (parseFloat(cs.paddingTop) || 0) - (parseFloat(cs.paddingBottom) || 0)
    - (parseFloat(cs.borderTopWidth) || 0) - (parseFloat(cs.borderBottomWidth) || 0)
  return box > 0 && box < lineHeight * 1.6
}

// 화면에서 한 줄에 다 들어간 flex-wrap 줄(플랫폼 칩 묶음 등)은 저장할 때도 줄바꿈하지 않는다.
function isSingleRowWrap(el, cs) {
  if (!(el instanceof HTMLElement) || !cs.display.includes('flex') || cs.flexWrap !== 'wrap') return false
  const kids = [...el.children].filter((k) => k instanceof HTMLElement && k.offsetParent !== null)
  if (kids.length < 2) return false
  const row = cs.flexDirection.startsWith('row')
  const first = row ? kids[0].offsetTop : kids[0].offsetLeft
  return kids.every((k) => Math.abs((row ? k.offsetTop : k.offsetLeft) - first) < 2)
}

function withExactStyles(run) {
  const original = window.getComputedStyle
  window.getComputedStyle = function patched(el, pseudo) {
    const cs = original.call(window, el, pseudo)
    if (pseudo || cs.cssText) return cs
    const keepOneLine = isSingleLineText(el, cs)
    const keepOneRow = isSingleRowWrap(el, cs)
    return new Proxy(cs, {
      get(target, prop) {
        if (prop === 'cssText') {
          let text = ''
          for (let i = 0; i < target.length; i += 1) {
            const name = target[i]
            const priority = target.getPropertyPriority(name)
            const value = target.getPropertyValue(name)
            text += `${name}:${SIZE_PROPS.test(name) ? exactSize(value) : value}${priority ? ' !important' : ''};`
          }
          // 띄어쓰기를 여러 칸 넣은 글(pre-wrap)은 pre로 묶어야 저장본에서 한 칸으로 줄지 않는다.
          if (keepOneLine) text += `white-space:${cs.whiteSpace.includes('pre') ? 'pre' : 'nowrap'};`
          if (keepOneRow) text += 'flex-wrap:nowrap;'
          return text
        }
        const value = Reflect.get(target, prop, target)
        return typeof value === 'function' ? value.bind(target) : value
      },
    })
  }
  return Promise.resolve()
    .then(run)
    .finally(() => {
      window.getComputedStyle = original
    })
}

// html-to-image는 <svg>를 cloneNode(true)로 통째로 복사해 안쪽 도형에는 계산된 스타일을 옮기지 않는다.
// 그래서 클래스·CSS 변수로 칠한 도형(배경 그림의 잎·꽃잎·해 등)이 저장본에서 검게 나온다.
// 저장하는 동안에만 도형의 칠·선 계산값을 style 속성에 적어 두었다가 끝나면 원래대로 돌려놓는다.
const SVG_PAINT = ['fill', 'fill-opacity', 'fill-rule', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'opacity', 'display', 'visibility', 'mix-blend-mode']
function inlineSvgPaint(node) {
  const saved = []
  node.querySelectorAll('svg *').forEach((el) => {
    const cs = window.getComputedStyle(el)
    saved.push([el, el.getAttribute('style')])
    for (const name of SVG_PAINT) {
      const value = cs.getPropertyValue(name)
      if (value) el.style.setProperty(name, value)
    }
  })
  return () => {
    for (const [el, style] of saved) {
      if (style == null) el.removeAttribute('style')
      else el.setAttribute('style', style)
    }
  }
}

// 템플릿 DOM을 원래 크기 그대로 PNG로 만든다. 미리보기는 부모가 transform으로 줄여 보여 줄 뿐이라
// 템플릿 노드 자체는 늘 실제 크기(예: 1920×1080)다.
export async function renderPng(node, { width, height, pixelRatio = 1, fontKeys = [] }) {
  if (document.fonts?.ready) await document.fonts.ready
  const fontEmbedCSS = await buildFontEmbedCss(fontKeys, node.textContent || '')
  const options = {
    width,
    height,
    pixelRatio,
    fontEmbedCSS,
    cacheBust: false,
    skipAutoScale: true,
    // 미리보기 쪽에서 붙인 확대·축소가 결과물에 섞이지 않게 한다.
    style: { transform: 'none', margin: '0' },
  }
  // Safari는 SVG 안의 글꼴·이미지를 첫 번째 그리기에서 놓치는 일이 있어 한 번 더 그린다.
  const restoreSvg = inlineSvgPaint(node)
  const blob = await withExactStyles(async () => {
    if (isSafari()) await toBlob(node, options)
    return toBlob(node, options)
  }).finally(restoreSvg)
  if (!blob) throw new Error('이미지를 만들지 못했어요.')
  return blob
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}

// 그림이 다 만들어지기 전에 클립보드 쓰기를 시작해야 Safari가 「사용자 동작 직후」로 인정한다.
// 그래서 Blob 대신 Blob을 줄 Promise를 ClipboardItem에 넘긴다(Chrome·Edge·Safari 모두 지원).
export async function copyImage(blobPromise) {
  if (!navigator.clipboard?.write || typeof window.ClipboardItem === 'undefined') {
    throw new Error('이 브라우저는 이미지 복사를 지원하지 않아요. PNG 저장을 써 주세요.')
  }
  await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blobPromise })])
}
