import { useCallback, useEffect, useRef, useState } from 'react'
import {
  MAX_EVENTS,
  addDays,
  createDefaultState,
  emptyDays,
  loadState,
  newId,
  normalizeState,
  parseYmd,
  sampleDays,
  saveState,
  todayKst,
  weekStartOf,
} from './scheduleData'

const daysBetween = (a, b) => Math.round((parseYmd(b) - parseYmd(a)) / 86400000)

// 편집 상태와 바꾸는 함수들. 바뀔 때마다 잠깐 기다렸다가 브라우저(localStorage)에 저장한다.
export function useScheduleState() {
  const [state, setState] = useState(loadState)
  const [storageFull, setStorageFull] = useState(false)
  const timer = useRef(0)

  useEffect(() => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setStorageFull(!saveState(state)), 400)
    return () => clearTimeout(timer.current)
  }, [state])

  const update = useCallback((patch) => {
    setState((s) => ({ ...s, ...(typeof patch === 'function' ? patch(s) : patch) }))
  }, [])

  const updateDay = useCallback((index, fn) => {
    setState((s) => ({ ...s, days: s.days.map((d, i) => (i === index ? fn(d) : d)) }))
  }, [])

  const actions = {
    update,
    updateDay,
    setOff: (i, off) => updateDay(i, (d) => ({ ...d, off })),
    addEvent: (i) =>
      updateDay(i, (d) =>
        d.events.length >= MAX_EVENTS
          ? d
          : { ...d, off: false, events: [...d.events, { id: newId(), time: '', title: '', tag: 'none', tagText: '' }] },
      ),
    removeEvent: (i, id) => updateDay(i, (d) => ({ ...d, events: d.events.filter((e) => e.id !== id) })),
    editEvent: (i, id, patch) =>
      updateDay(i, (d) => ({ ...d, events: d.events.map((e) => (e.id === id ? { ...e, ...patch } : e)) })),
    // 날짜를 바꿔도 요일과 일정이 어긋나지 않게, 고른 날이 속한 주의 시작일로 맞춘다.
    pickDate: (ymd) => {
      if (!parseYmd(ymd)) return
      update((s) => ({ start: weekStartOf(ymd, s.weekStartsOn) }))
    },
    shiftWeeks: (n) => update((s) => ({ start: addDays(s.start, n * 7) })),
    thisWeek: () => update((s) => ({ start: weekStartOf(todayKst(), s.weekStartsOn) })),
    // 월요일 시작 ↔ 일요일 시작: 시작일을 옮기고 일정도 같이 돌려서 요일별 일정이 그대로 남게 한다.
    setWeekStartsOn: (value) =>
      update((s) => {
        if (s.weekStartsOn === value) return {}
        // 일요일 시작 → 월요일 시작은 바로 다음 날(월요일)부터, 반대는 바로 전날(일요일)부터 보여 준다.
        const start = weekStartOf(value === 1 ? addDays(s.start, 1) : s.start, value)
        const offset = ((daysBetween(start, s.start) % 7) + 7) % 7
        const days = s.days.map((_, i) => s.days[(i - offset + 7) % 7])
        return { weekStartsOn: value, start, days }
      }),
    fillSample: () => update({ days: sampleDays() }),
    clearAll: () => update({ days: emptyDays() }),
    reset: () => setState(createDefaultState()),
    importState: (raw) => setState(normalizeState(raw)),
  }

  return { state, storageFull, actions }
}
