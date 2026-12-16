// 편집기 도구 목록과 그룹 고르기 도우미

export const TOOLS = [
  ['select', '고르기', 'V', 'M5 3l13 8-6 1.5L9 19Z'],
  ['hand', '손(화면 옮기기)', 'H', 'M8 11V5.5a1.5 1.5 0 0 1 3 0V10m0-5.5V4a1.5 1.5 0 0 1 3 0v6m0-4.5a1.5 1.5 0 0 1 3 0V12m0-3.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1.5a6 6 0 0 1-5-2.7L4 14.5a1.6 1.6 0 0 1 2.6-1.8L8 14'],
  ['text', '글자', 'T', 'M5 5h14M12 5v14M9 19h6'],
  ['rect', '사각형', 'R', 'M4 6h16v12H4z'],
  ['ellipse', '원', 'O', 'M12 5c4.4 0 8 3.1 8 7s-3.6 7-8 7-8-3.1-8-7 3.6-7 8-7Z'],
  ['shape', '도형', 'U', 'm12 3 2.6 5.6 6 .7-4.5 4.2 1.2 6L12 16.6 6.7 19.5l1.2-6L3.4 9.3l6-.7Z'],
  ['line', '선·화살표', 'L', 'M4 20 20 4M14 4h6v6'],
  ['pen', '펜(곡선)', 'P', 'M12 19l7-7 3 3-7 7-3-3ZM18 13l-1.5-7.5L2 2l3.5 14.5L13 18M2 2l7.6 7.6M11 13a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z'],
  ['brush', '붓', 'B', 'M9.1 14.9 3 21M14.6 4.4l5 5-8.6 8.6c-1.7 1.7-4.5 1.6-6-.1l-.3-.3c-1.5-1.7-1.4-4.2.3-5.8ZM14.6 4.4 17 2l5 5-2.4 2.4'],
]
export const TOOL_KEYS = Object.fromEntries(TOOLS.map(([id, , key]) => [key.toLowerCase(), id]))
export const DRAW_TOOLS = new Set(['text', 'rect', 'ellipse', 'shape', 'line', 'pen', 'brush'])

// 그룹으로 묶인 것까지 넓혀서 고르기
export function withGroups(els, ids) {
  const groups = new Set(els.filter((el) => ids.includes(el.id) && el.groupId).map((el) => el.groupId))
  if (!groups.size) return ids
  return [...new Set([...ids, ...els.filter((el) => groups.has(el.groupId)).map((el) => el.id)])]
}
