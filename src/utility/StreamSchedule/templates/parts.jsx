// 여러 템플릿이 같이 쓰는 작은 부품. 클래스 이름은 템플릿마다 접두사(p)를 붙여 서로 섞이지 않게 한다.

// 방송 시간. 끝 시간이 있으면 「20:00 ~ 23:00」으로 쓰고, 칸이 좁으면 「~ 23:00」이 다음 줄로 내려간다(base.css .st-range).
// 클래스 이름이 「-time」으로 끝나야 템플릿 CSS와 base.css의 줄바꿈 막기가 그대로 먹는다.
export function Time({ e, p, fallback = '' }) {
  const start = e.time || fallback
  if (!e.end) return start ? <span className={`${p}-time`}>{start}</span> : null
  return (
    <span className={`st-range ${p}-time`}>
      {start && <span className="st-start">{start}</span>}
      <span className="st-end">~&nbsp;{e.end}</span>
    </span>
  )
}

// 휴방 사유. 휴방 표시 옆·아래에 작은 글씨로 쓴다(사유를 안 적었으면 아무것도 그리지 않는다).
export function OffWhy({ day, p, as: Tag = 'small' }) {
  if (!day.offReason) return null
  return <Tag className={`st-offwhy ${p}-offwhy`}>{day.offReason}</Tag>
}

// 하루치 일정 목록. 휴방·미정은 템플릿이 따로 그린다.
export function Events({ day, p, timeFirst = true, tagInline = false }) {
  return (
    <ul className={`${p}-events`} data-count={day.events.length}>
      {day.events.map((e) => (
        <li key={e.id} className={`${p}-ev`} data-tag={e.tagKey}>
          {timeFirst && <Time e={e} p={p} />}
          <span className={`${p}-what`}>
            {e.title && <span className={`${p}-title`}>{e.title}</span>}
            {tagInline && e.tagLabel && <span className={`${p}-tag`}>{e.tagLabel}</span>}
          </span>
          {!tagInline && e.tagLabel && <span className={`${p}-tag`}>{e.tagLabel}</span>}
          {!timeFirst && <Time e={e} p={p} />}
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
