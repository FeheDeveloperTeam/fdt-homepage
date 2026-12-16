import { LIMITS, MAX_EVENTS, TAGS, buildView } from '../scheduleData'

function Switch({ checked, onChange, label }) {
  return (
    <label className="sm-switch">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="sm-switch-track" aria-hidden="true" />
      <span className="sm-switch-label">{label}</span>
    </label>
  )
}

function EventRow({ dayIndex, event, order, actions, canRemove }) {
  const edit = (patch) => actions.editEvent(dayIndex, event.id, patch)
  return (
    <li className="sm-ev">
      <input
        className="sm-input sm-ev-time"
        value={event.time}
        onChange={(e) => edit({ time: e.target.value })}
        placeholder="20:00"
        maxLength={LIMITS.time}
        aria-label={`${order}번째 방송 시간`}
      />
      <span className="sm-ev-titlebox">
        <input
          className="sm-input sm-ev-title"
          value={event.title}
          onChange={(e) => edit({ title: e.target.value })}
          placeholder="방송 제목"
          maxLength={LIMITS.eventTitle}
          aria-label={`${order}번째 방송 제목 (${LIMITS.eventTitle}자까지)`}
        />
        {[...event.title].length >= LIMITS.eventTitle - 5 && (
          <em className={`sm-count${[...event.title].length >= LIMITS.eventTitle ? ' is-full' : ''}`} aria-hidden="true">
            {[...event.title].length}/{LIMITS.eventTitle}
          </em>
        )}
      </span>
      <select
        className="sm-input sm-ev-tag"
        value={event.tag}
        onChange={(e) => edit({ tag: e.target.value })}
        aria-label={`${order}번째 방송 분류`}
      >
        {TAGS.map((t) => (
          <option key={t.id} value={t.id}>
            {t.label}
          </option>
        ))}
      </select>
      <button
        type="button"
        className="sm-icon-btn"
        onClick={() => actions.removeEvent(dayIndex, event.id)}
        aria-label={`${order}번째 방송 지우기`}
        disabled={!canRemove}
      >
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
          <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      </button>
      {event.tag === 'custom' && (
        <input
          className="sm-input sm-ev-custom"
          value={event.tagText}
          onChange={(e) => edit({ tagText: e.target.value })}
          placeholder={`분류 이름 (${LIMITS.tagText}자까지, 예: 공략)`}
          maxLength={LIMITS.tagText}
          aria-label={`${order}번째 방송 분류 이름`}
        />
      )}
    </li>
  )
}

export default function SchedulePanel({ state, actions }) {
  const view = buildView(state)

  return (
    <div className="sm-panel-body">
      <section className="sm-group">
        <h3 className="sm-group-title">어느 주인가요?</h3>
        <div className="sm-week">
          <button type="button" className="sm-btn sm-btn--soft" onClick={() => actions.shiftWeeks(-1)} aria-label="지난주">
            ‹
          </button>
          <label className="sm-week-date">
            <span className="sm-visually-hidden">시작 날짜</span>
            <input type="date" className="sm-input" value={state.start} onChange={(e) => actions.pickDate(e.target.value)} />
          </label>
          <button type="button" className="sm-btn sm-btn--soft" onClick={() => actions.shiftWeeks(1)} aria-label="다음 주">
            ›
          </button>
          <button type="button" className="sm-btn sm-btn--soft" onClick={actions.thisWeek}>
            이번 주
          </button>
        </div>
        <p className="sm-hint">
          {view.year}년 {view.range} · 「다음 주」로 넘겨도 요일별 일정은 그대로예요.
        </p>
        <div className="sm-seg sm-seg--small" role="radiogroup" aria-label="한 주의 시작 요일">
          {[
            [1, '월요일부터'],
            [0, '일요일부터'],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={state.weekStartsOn === value}
              className={state.weekStartsOn === value ? 'is-on' : ''}
              onClick={() => actions.setWeekStartsOn(value)}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      <section className="sm-group" data-tour="schedule">
        <div className="sm-group-head">
          <h3 className="sm-group-title">요일별 방송</h3>
          <div className="sm-group-tools">
            <button type="button" className="sm-link-btn" onClick={actions.fillSample}>
              예시 채우기
            </button>
            <button type="button" className="sm-link-btn" onClick={actions.clearAll}>
              모두 비우기
            </button>
          </div>
        </div>
        <ol className="sm-days">
          {state.days.map((day, i) => {
            const v = view.days[i]
            return (
              <li key={v.key} className={`sm-day${day.off ? ' is-off' : ''}`}>
                <div className="sm-day-head">
                  <span className={`sm-day-name${v.isSun ? ' is-sun' : ''}${v.isSat ? ' is-sat' : ''}`}>
                    {v.dowKo}
                    <small>{v.md}</small>
                  </span>
                  <Switch checked={day.off} onChange={(off) => actions.setOff(i, off)} label="휴방" />
                </div>
                {!day.off && (
                  <>
                    <ul className="sm-evs">
                      {day.events.map((event, order) => (
                        <EventRow
                          key={event.id}
                          dayIndex={i}
                          event={event}
                          order={order + 1}
                          actions={actions}
                          canRemove
                        />
                      ))}
                    </ul>
                    {day.events.length < MAX_EVENTS && (
                      <button type="button" className="sm-add" onClick={() => actions.addEvent(i)}>
                        + 방송 추가
                      </button>
                    )}
                  </>
                )}
              </li>
            )
          })}
        </ol>
        <p className="sm-hint">하루에 방송을 {MAX_EVENTS}개까지 넣을 수 있어요. 시간은 {LIMITS.time}자, 제목은 {LIMITS.eventTitle}자까지예요. 휴방이 아닌데 비워 두면 「미정」으로 나와요.</p>
      </section>
    </div>
  )
}
