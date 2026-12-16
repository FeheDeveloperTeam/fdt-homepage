// 템플릿 글꼴. 모두 상업적 이용·웹 임베드가 허용된 SIL Open Font License 글꼴이다.
// 화면에는 <link>로 필요한 글꼴만 그때그때 불러오고, PNG로 저장할 때는 실제로 쓰인 글자가 든
// 글꼴 조각만 골라 data URL로 이미지 안에 넣는다(넣지 않으면 저장한 그림이 기본 글꼴로 나온다).

const GF = (query) => `https://fonts.googleapis.com/css2?family=${query}&display=swap`

export const FONTS = {
  pretendard: {
    label: 'Pretendard',
    css: 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css',
  },
  blackHanSans: { label: 'Black Han Sans', css: GF('Black+Han+Sans') },
  doHyeon: { label: 'Do Hyeon', css: GF('Do+Hyeon') },
  gaegu: { label: 'Gaegu', css: GF('Gaegu:wght@400;700') },
  nanumPen: { label: 'Nanum Pen Script', css: GF('Nanum+Pen+Script') },
  gowunBatang: { label: 'Gowun Batang', css: GF('Gowun+Batang:wght@400;700') },
  nanumMyeongjo: { label: 'Nanum Myeongjo', css: GF('Nanum+Myeongjo:wght@400;800') },
  orbit: { label: 'Orbit', css: GF('Orbit') },
  galmuri: { label: 'Galmuri11', css: '/fonts/galmuri/galmuri.css' },
  chakraPetch: { label: 'Chakra Petch', css: GF('Chakra+Petch:wght@500;700') },
  // ── 아래는 프리미엄 편집기에서만 고르는 글꼴(모두 Google Fonts의 OFL 글꼴) ──
  jua: { label: 'Jua', css: GF('Jua') },
  gugi: { label: 'Gugi', css: GF('Gugi') },
  sunflower: { label: 'Sunflower', css: GF('Sunflower:wght@300;500;700') },
  dongle: { label: 'Dongle', css: GF('Dongle:wght@400;700') },
  gothicA1: { label: 'Gothic A1', css: GF('Gothic+A1:wght@400;700;900') },
  songMyung: { label: 'Song Myung', css: GF('Song+Myung') },
  yeonSung: { label: 'Yeon Sung', css: GF('Yeon+Sung') },
  gamjaFlower: { label: 'Gamja Flower', css: GF('Gamja+Flower') },
  hiMelody: { label: 'Hi Melody', css: GF('Hi+Melody') },
  eastSeaDokdo: { label: 'East Sea Dokdo', css: GF('East+Sea+Dokdo') },
  bagelFatOne: { label: 'Bagel Fat One', css: GF('Bagel+Fat+One') },
  stylish: { label: 'Stylish', css: GF('Stylish') },
  bungee: { label: 'Bungee', css: GF('Bungee') },
  pressStart: { label: 'Press Start 2P', css: GF('Press+Start+2P') },
  bebasNeue: { label: 'Bebas Neue', css: GF('Bebas+Neue') },
  russoOne: { label: 'Russo One', css: GF('Russo+One') },
  orbitron: { label: 'Orbitron', css: GF('Orbitron:wght@500;800') },
  pacifico: { label: 'Pacifico', css: GF('Pacifico') },
  permanentMarker: { label: 'Permanent Marker', css: GF('Permanent+Marker') },
  monoton: { label: 'Monoton', css: GF('Monoton') },
}

const injected = new Set()

// 화면 표시용: 아직 안 붙인 글꼴 스타일시트만 <head>에 붙인다.
export function ensureFonts(keys) {
  if (typeof document === 'undefined') return
  for (const key of keys) {
    const font = FONTS[key]
    if (!font || injected.has(key)) continue
    injected.add(key)
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = font.css
    link.dataset.scheduleFont = key
    document.head.appendChild(link)
  }
}

const cssCache = new Map()
const dataCache = new Map()

async function fetchCss(url) {
  if (!cssCache.has(url)) {
    cssCache.set(
      url,
      fetch(url).then((res) => {
        if (!res.ok) throw new Error(`글꼴 정보를 받지 못했어요 (${res.status})`)
        return res.text()
      }),
    )
  }
  try {
    return await cssCache.get(url)
  } catch (error) {
    cssCache.delete(url)
    throw error
  }
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

async function fetchDataUrl(url) {
  if (!dataCache.has(url)) {
    dataCache.set(
      url,
      fetch(url)
        .then((res) => {
          if (!res.ok) throw new Error(`글꼴 파일을 받지 못했어요 (${res.status})`)
          return res.blob()
        })
        .then(blobToDataUrl),
    )
  }
  try {
    return await dataCache.get(url)
  } catch (error) {
    dataCache.delete(url)
    throw error
  }
}

// unicode-range: U+AC00-D7A3, U+0041 같은 값을 [시작, 끝] 목록으로
function parseRanges(value) {
  return value.split(',').map((part) => {
    const [a, b] = part.trim().replace(/^U\+/i, '').split('-')
    if (a.includes('?')) {
      return [parseInt(a.replace(/\?/g, '0'), 16), parseInt(a.replace(/\?/g, 'F'), 16)]
    }
    const start = parseInt(a, 16)
    return [start, b ? parseInt(b, 16) : start]
  })
}

function usesRange(ranges, codepoints) {
  for (const cp of codepoints) {
    for (const [a, b] of ranges) if (cp >= a && cp <= b) return true
  }
  return false
}

// 저장할 그림 안에 넣을 @font-face CSS를 만든다. text에 실제로 나오는 글자가 든 조각만 고른다.
export async function buildFontEmbedCss(keys, text) {
  const codepoints = new Set()
  for (const ch of text) codepoints.add(ch.codePointAt(0))
  // CSS로 넣는 장식 글자·숫자·기호가 빠지지 않게 기본 영문·숫자 범위를 늘 포함한다.
  for (let cp = 0x20; cp <= 0x7e; cp += 1) codepoints.add(cp)

  const blocks = []
  for (const key of keys) {
    const font = FONTS[key]
    if (!font) continue
    const base = new URL(font.css, window.location.href)
    const css = await fetchCss(base.href)
    const faces = css.match(/@font-face\s*{[^}]*}/g) || []
    for (const face of faces) {
      const range = face.match(/unicode-range:\s*([^;}]+)/i)
      if (range && !usesRange(parseRanges(range[1]), codepoints)) continue
      // src에서 첫 번째 woff2(없으면 첫 url)만 남긴다.
      const urls = [...face.matchAll(/url\((['"]?)([^'")]+)\1\)\s*(?:format\((['"]?)([^'")]+)\3\))?/g)]
      const pick = urls.find((u) => (u[4] || '').includes('woff2') || u[2].endsWith('.woff2')) || urls[0]
      if (!pick) continue
      const absolute = new URL(pick[2], base).href
      const dataUrl = await fetchDataUrl(absolute)
      // 압축된 CSS(Pretendard 등)는 마지막 선언 뒤에 ;가 없어서, 그대로 이어 붙이면 unicode-range와 src가 한 덩어리로 깨진다.
      const rest = face
        .replace(/src:[^;}]+;?/i, '')
        .replace(/}\s*$/, '')
        .trim()
        .replace(/;?$/, ';')
      blocks.push(`${rest}src:url(${dataUrl}) format('woff2');}`)
    }
  }
  return blocks.join('\n')
}
