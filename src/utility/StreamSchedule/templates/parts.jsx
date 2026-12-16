// 여러 템플릿이 같이 쓰는 작은 부품. 클래스 이름은 템플릿마다 접두사(p)를 붙여 서로 섞이지 않게 한다.

export function Avatar({ state, view, className }) {
  if (state.avatar) return <img className={className} src={state.avatar} alt="" draggable="false" />
  return (
    <div className={`${className} is-mono`} aria-hidden="true">
      <span>{view.initial}</span>
    </div>
  )
}

// 하루치 일정 목록. 휴방·미정은 템플릿이 따로 그린다.
export function Events({ day, p, timeFirst = true, tagInline = false }) {
  return (
    <ul className={`${p}-events`} data-count={day.events.length}>
      {day.events.map((e) => (
        <li key={e.id} className={`${p}-ev`} data-tag={e.tagKey}>
          {timeFirst && e.time && <span className={`${p}-time`}>{e.time}</span>}
          <span className={`${p}-what`}>
            {e.title && <span className={`${p}-title`}>{e.title}</span>}
            {tagInline && e.tagLabel && <span className={`${p}-tag`}>{e.tagLabel}</span>}
          </span>
          {!tagInline && e.tagLabel && <span className={`${p}-tag`}>{e.tagLabel}</span>}
          {!timeFirst && e.time && <span className={`${p}-time`}>{e.time}</span>}
        </li>
      ))}
    </ul>
  )
}

export function Platforms({ view, p }) {
  if (!view.platforms.length) return null
  return (
    <ul className={`${p}-platforms`}>
      {view.platforms.map((pf) => (
        <li key={pf.id} className={`${p}-pf`} data-pf={pf.id}>
          <span className={`${p}-pf-name`}>{pf.label}</span>
          <span className={`${p}-pf-text`}>{pf.text}</span>
        </li>
      ))}
    </ul>
  )
}

export function MoonIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z" fill="currentColor" />
    </svg>
  )
}

export function SparkleIcon({ className, style }) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 0c.7 6.2 5.8 11.3 12 12-6.2.7-11.3 5.8-12 12-.7-6.2-5.8-11.3-12-12C6.2 11.3 11.3 6.2 12 0Z" fill="currentColor" />
    </svg>
  )
}

export function HeartIcon({ className, style }) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 21.2 10.6 20C5.4 15.3 2 12.2 2 8.4 2 5.3 4.4 3 7.5 3c1.7 0 3.4.8 4.5 2.1C13.1 3.8 14.8 3 16.5 3 19.6 3 22 5.3 22 8.4c0 3.8-3.4 6.9-8.6 11.6L12 21.2Z" fill="currentColor" />
    </svg>
  )
}

export function StarIcon({ className, style }) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" aria-hidden="true">
      <path d="m12 1.8 3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.9l-6.4 3.5L7 14.3l-5.3-5 7.2-.9L12 1.8Z" fill="currentColor" />
    </svg>
  )
}

export function PawIcon({ className, style }) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" aria-hidden="true">
      <ellipse cx="12" cy="16" rx="5.2" ry="4.4" fill="currentColor" />
      <ellipse cx="5" cy="10.5" rx="2.2" ry="2.8" fill="currentColor" />
      <ellipse cx="9.2" cy="6.2" rx="2.2" ry="2.9" fill="currentColor" />
      <ellipse cx="14.8" cy="6.2" rx="2.2" ry="2.9" fill="currentColor" />
      <ellipse cx="19" cy="10.5" rx="2.2" ry="2.8" fill="currentColor" />
    </svg>
  )
}

