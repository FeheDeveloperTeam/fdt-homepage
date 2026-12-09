// 입퇴장 이미지 카드 테마(봇 src/utils/welcomeCard.js의 THEMES와 같은 색). animated가 있으면 움직이는 GIF 템플릿
// (봇이 꽃잎·눈·색종이·별·고양이 별자리·고양이 풍선이 움직이는 GIF로 그리고, 치유미 표시로 프로필에 고양이 귀가 돋고
// 반짝이가 사진 둘레를 돎. 화면 미리보기는 CSS 애니메이션으로 비슷하게 보여 줌).
// 기본 테마 4가지는 무료, premium(GIF 템플릿)은 「입퇴장카드」 유료 이용권이 있어야 고를 수 있다(api/guild.js가 저장 때 한 번 더 확인).
export const CARD_THEMES = [
  { value: 'cream', label: '크림', desc: '따뜻한 기본 테마', bg: ['#fff6ea', '#f3d9b1'], text: '#6b4a3a', stroke: '#ffffff', name: '#4a3226', sub: '#8a6a55', ring: '#e1aa74', accent: '#ff9f43', accentText: '#ffffff', bubble: '#ffffff', bubbleText: '#4a3226' },
  { value: 'pink', label: '벚꽃 핑크', desc: '봄날처럼 사랑스럽게', bg: ['#ffe3e8', '#f8b9c6'], text: '#8a3c50', stroke: '#ffffff', name: '#5e2333', sub: '#a35a6c', ring: '#ff8fab', accent: '#ff5d8f', accentText: '#ffffff', bubble: '#ffffff', bubbleText: '#5e2333' },
  { value: 'night', label: '밤하늘', desc: '별빛 가득 어두운 테마', bg: ['#1f1b2e', '#3a2f5b'], text: '#ffffff', stroke: '#2a2342', name: '#f1ecff', sub: '#c9bdf5', ring: '#b9a6ff', accent: '#ffd166', accentText: '#2a2342', bubble: '#4a3d78', bubbleText: '#ffffff' },
  { value: 'mint', label: '민트', desc: '산뜻하고 시원하게', bg: ['#e6fff6', '#a8e6cf'], text: '#2f5d50', stroke: '#ffffff', name: '#1f4238', sub: '#4f7f71', ring: '#4fc3a1', accent: '#16a596', accentText: '#ffffff', bubble: '#ffffff', bubbleText: '#1f4238' },
  { value: 'sakura', label: '벚꽃 흩날림', desc: '벚꽃잎이 카드 앞뒤로 흩날려요', premium: true, animated: 'sakura', bg: ['#fff1f4', '#ffc4d3'], text: '#c2416a', stroke: '#ffffff', name: '#5e2333', sub: '#a35a6c', ring: '#ff8fab', accent: '#ff5d8f', accentText: '#ffffff', bubble: '#ffffff', bubbleText: '#5e2333' },
  { value: 'snow', label: '눈 오는 날', desc: '함박눈이 내리는 눈 덮인 언덕', premium: true, animated: 'snow', bg: ['#d6e8ff', '#93b6e6'], text: '#2f5f9e', stroke: '#ffffff', name: '#1f3a5f', sub: '#56739a', ring: '#7fb2f0', accent: '#4a8fe7', accentText: '#ffffff', bubble: '#ffffff', bubbleText: '#1f3a5f' },
  { value: 'party', label: '축하 파티', desc: '색종이와 반짝이는 가랜드', premium: true, animated: 'party', bg: ['#fff9e6', '#ffd59a'], text: '#e0602f', stroke: '#ffffff', name: '#4a3226', sub: '#8a6a55', ring: '#ffb347', accent: '#7b5cff', accentText: '#ffffff', bubble: '#ffffff', bubbleText: '#4a3226' },
  { value: 'starry', label: '반짝이는 별밤', desc: '초승달 아래 별똥별이 지나가요', premium: true, animated: 'stars', bg: ['#10163a', '#3b2a70'], text: '#ffffff', stroke: '#1c1747', name: '#f1ecff', sub: '#c9bdf5', ring: '#ffd166', accent: '#ffd166', accentText: '#1c1747', bubble: '#3b3278', bubbleText: '#ffffff' },
  { value: 'constellation', label: '고양이 별자리', desc: '별이 이어져 고양이 별자리가 그려져요', premium: true, signature: true, animated: 'constellation', bg: ['#0b1030', '#33266b'], text: '#ffffff', stroke: '#1a1640', name: '#f1ecff', sub: '#c9bdf5', ring: '#9be7ff', accent: '#ff9ecb', accentText: '#1a1640', bubble: '#2e2766', bubbleText: '#ffffff' },
  { value: 'balloon', label: '냥이 풍선', desc: '고양이 얼굴 풍선이 둥실 떠올라요', premium: true, signature: true, animated: 'balloon', bg: ['#dff3ff', '#ffe1f0'], text: '#8a5cd6', stroke: '#ffffff', name: '#4a3a66', sub: '#7d6a9a', ring: '#c9b6ff', accent: '#ff7eb6', accentText: '#ffffff', bubble: '#ffffff', bubbleText: '#4a3a66' },
]

export const STATIC_THEMES = CARD_THEMES.filter((t) => !t.animated)
export const GIF_THEMES = CARD_THEMES.filter((t) => t.animated)

export const FREE_THEME_NAMES = STATIC_THEMES.map((t) => t.label).join('·')
export const GIF_THEME_NAMES = GIF_THEMES.map((t) => t.label).join('·')

export const themeOf = (value) => CARD_THEMES.find((t) => t.value === value) ?? CARD_THEMES[0]

// 카드 제목·작은 문구의 {이름}·{서버}·{인원}을 미리보기용 예시로 채운다
export const fillCard = (text) =>
  String(text ?? '').replaceAll('{이름}', '새 멤버').replaceAll('{유저}', '새 멤버').replaceAll('{서버}', '우리 서버').replaceAll('{인원}', '128')

// 입퇴장 문구를 미리보기 글자로({유저}·{서버}를 예시 이름으로, 디스코드 제목·꾸밈 기호는 뺌)
export const fillMessage = (text) =>
  String(text ?? '')
    .replace(/^[ \t]*(?:#{1,3}|-#|>{1,3})[ \t]+/gm, '')
    .replaceAll('{유저}', '새 멤버')
    .replaceAll('{서버}', '우리 서버')
    .replace(/\*\*|__|~~|\|\||`/g, '')

// 카드 아래 정보 칩(봇 welcomeMessage.js의 cardInfo와 같은 순서, 입장 카드의 인원은 스티커가 보여 줌)
export function previewInfo(options, join) {
  const info = []
  if (options.showCreatedAt) info.push(['📅', '계정 생성일', '2023년 5월 3일'])
  if (options.showJoinedAt) info.push(['🚪', '서버 입장일', '2026년 6월 18일'])
  if (join && options.showInviter) info.push(['✉️', '초대자', '모카'])
  if (!join && options.showLeftAt) info.push(['🕒', '퇴장 일시', '2026년 12월 4일 오후 3:12'])
  if (!join && options.showMemberCount) info.push(['👥', '현재 인원', '128명'])
  return info
}

// 「입퇴장카드」 이용권 상태 한 줄(이용권 API 응답: null=불러오는 중, { error }, { active, permanent, endDate, daysLeft })
export function passSummary(pass) {
  if (!pass) return '이용권 확인 중…'
  if (pass.error) return '이용권을 확인하지 못했어요'
  if (pass.active) {
    if (pass.permanent) return '💎 GIF 템플릿 이용 중 · 영구 이용권'
    return `💎 GIF 템플릿 이용 중 · ${pass.endDate}까지${pass.daysLeft === 0 ? ' (오늘까지)' : pass.daysLeft ? ` (${pass.daysLeft}일 남음)` : ''}`
  }
  return '🔒 GIF 템플릿 이용권 없음 · 기본 테마 4가지는 무료'
}
