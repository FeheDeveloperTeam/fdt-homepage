// 템플릿이 같이 쓰는 작은 함수(컴포넌트가 아닌 것은 parts.jsx와 따로 둔다).

export const dayClass = (p, day) =>
  [`${p}-day`, day.off && 'is-off', day.empty && 'is-empty', day.isSat && 'is-sat', day.isSun && 'is-sun']
    .filter(Boolean)
    .join(' ')

// 0~1 사이 값을 늘 같은 순서로 내는 난수(별·꽃잎 위치를 매번 똑같이 그리기 위해)
export function seeded(seed) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}
