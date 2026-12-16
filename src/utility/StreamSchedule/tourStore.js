// 사용법 안내를 본 적 있는지 브라우저에 기록한다. 처음 들어온 사람에게만 안내를 자동으로 띄운다.
const TOUR_KEY = 'stream-schedule:tour-done'

export function tourSeen() {
  try {
    return localStorage.getItem(TOUR_KEY) === '1'
  } catch {
    return false
  }
}

export function markTourSeen() {
  try {
    localStorage.setItem(TOUR_KEY, '1')
  } catch {
    // 저장 공간이 막혀 있으면 다음에 또 보일 뿐이다.
  }
}
