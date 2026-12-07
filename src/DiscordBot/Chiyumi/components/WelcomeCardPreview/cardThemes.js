// 입퇴장 이미지 카드 테마(봇 src/utils/welcomeCard.js의 THEMES와 같은 색).
// 크림만 무료, premium은 「입퇴장카드」 유료 이용권이 있어야 고를 수 있다(api/guild.js가 저장 때 한 번 더 확인).
export const CARD_THEMES = [
  { value: 'cream', label: '크림', desc: '따뜻한 기본 테마', bg: ['#fff6ea', '#f3d9b1'], text: '#6b4a3a', stroke: '#ffffff', name: '#4a3226', sub: '#8a6a55', ring: '#e1aa74', accent: '#ff9f43', accentText: '#ffffff', bubble: '#ffffff', bubbleText: '#4a3226' },
  { value: 'pink', label: '벚꽃 핑크', desc: '봄날처럼 사랑스럽게', premium: true, bg: ['#ffe3e8', '#f8b9c6'], text: '#8a3c50', stroke: '#ffffff', name: '#5e2333', sub: '#a35a6c', ring: '#ff8fab', accent: '#ff5d8f', accentText: '#ffffff', bubble: '#ffffff', bubbleText: '#5e2333' },
  { value: 'night', label: '밤하늘', desc: '별빛 가득 어두운 테마', premium: true, bg: ['#1f1b2e', '#3a2f5b'], text: '#ffffff', stroke: '#2a2342', name: '#f1ecff', sub: '#c9bdf5', ring: '#b9a6ff', accent: '#ffd166', accentText: '#2a2342', bubble: '#4a3d78', bubbleText: '#ffffff' },
  { value: 'mint', label: '민트', desc: '산뜻하고 시원하게', premium: true, bg: ['#e6fff6', '#a8e6cf'], text: '#2f5d50', stroke: '#ffffff', name: '#1f4238', sub: '#4f7f71', ring: '#4fc3a1', accent: '#16a596', accentText: '#ffffff', bubble: '#ffffff', bubbleText: '#1f4238' },
]

export const PREMIUM_THEME_NAMES = CARD_THEMES.filter((t) => t.premium)
  .map((t) => t.label)
  .join('·')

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
    if (pass.permanent) return '💎 유료 테마 이용 중 · 영구 이용권'
    return `💎 유료 테마 이용 중 · ${pass.endDate}까지${pass.daysLeft === 0 ? ' (오늘까지)' : pass.daysLeft ? ` (${pass.daysLeft}일 남음)` : ''}`
  }
  return '🔒 유료 테마 이용권 없음 · 크림 테마는 무료'
}
