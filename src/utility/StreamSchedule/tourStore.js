// 사용법 안내를 본 적 있는지 브라우저에 기록한다. 처음 들어온 사람에게만 안내를 자동으로 띄운다.
// 메이커와 프리미엄 편집기는 안내를 따로 기록한다(key).
const TOUR_KEY = 'stream-schedule:tour-done'
export const EDITOR_TOUR_KEY = 'stream-schedule:editor-tour-done'

export function tourSeen(key = TOUR_KEY) {
  try {
    return localStorage.getItem(key) === '1'
  } catch {
    return false
  }
}

export function markTourSeen(key = TOUR_KEY) {
  try {
    localStorage.setItem(key, '1')
  } catch {
    // 저장 공간이 막혀 있으면 다음에 또 보일 뿐이다.
  }
}
