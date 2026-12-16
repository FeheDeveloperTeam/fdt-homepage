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
