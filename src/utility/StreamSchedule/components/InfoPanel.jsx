import { useRef, useState } from 'react'
import { LIMITS, PLATFORMS, readImageFile } from '../scheduleData'

// 칸 이름 옆에 「지금 글자 수 / 최대」를 보여 준다. 최대는 모든 템플릿·크기에서 글씨가 넘치지 않는 길이다.
export function Counter({ value, max }) {
  const n = [...(value || '')].length
  return (
    <em className={`sm-count${n >= max ? ' is-full' : ''}`} aria-label={`${max}자 중 ${n}자`}>
      {n}/{max}
    </em>
  )
}

function Field({ label, children, hint, value, max }) {
  return (
    <label className="sm-field">
      <span className="sm-field-label">
        {label}
        {max && <Counter value={value} max={max} />}
      </span>
      {children}
      {hint && <span className="sm-hint">{hint}</span>}
    </label>
  )
}

export function ImagePicker({ value, onChange, maxSide, label, emptyText, trim = false, tall = false }) {
  const inputRef = useRef(null)
  const [error, setError] = useState('')
  const pick = async (file) => {
    setError('')
    try {
      onChange(await readImageFile(file, maxSide, 0.86, { trim }))
    } catch (e) {
      setError(e.message)
    }
  }
  return (
    <div className="sm-image-picker">
      <div className={`sm-image-preview${tall ? ' is-tall' : ''}`}>
        {value ? <img src={value} alt="" /> : <span>{emptyText}</span>}
      </div>
      <div className="sm-image-actions">
        <button type="button" className="sm-btn sm-btn--soft" onClick={() => inputRef.current?.click()}>
          {value ? '바꾸기' : `${label} 올리기`}
        </button>
        {value && (
          <button type="button" className="sm-link-btn" onClick={() => onChange('')}>
            지우기
          </button>
        )}
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            pick(e.target.files?.[0])
            e.target.value = ''
          }}
        />
      </div>
      {error && <p className="sm-error">{error}</p>}
    </div>
  )
}

export default function InfoPanel({ state, actions, storageFull }) {
  const { update } = actions
  const unused = PLATFORMS.filter((p) => !state.platforms.some((x) => x.id === p.id))

  const setPlatform = (id, patch) =>
    update((s) => ({ platforms: s.platforms.map((p) => (p.id === id ? { ...p, ...patch } : p)) }))

  return (
    <div className="sm-panel-body">
      <section className="sm-group" data-tour="info">
        <h3 className="sm-group-title">일정표 글자</h3>
        <p className="sm-hint">칸마다 글자 수 제한이 있어서, 어떤 템플릿·크기로 바꿔도 글씨가 칸 밖으로 넘치지 않아요.</p>
        <Field label="제목" value={state.title} max={LIMITS.title}>
          <input className="sm-input" value={state.title} maxLength={LIMITS.title} onChange={(e) => update({ title: e.target.value })} />
        </Field>
        <div className="sm-field-row">
          <Field label="방송인 이름" value={state.name} max={LIMITS.name}>
            <input className="sm-input" value={state.name} maxLength={LIMITS.name} onChange={(e) => update({ name: e.target.value })} />
          </Field>
          <Field label="아이디" value={state.handle} max={LIMITS.handle}>
            <input
              className="sm-input"
              value={state.handle}
              maxLength={LIMITS.handle}
              placeholder="@아이디"
              onChange={(e) => update({ handle: e.target.value })}
            />
          </Field>
        </div>
        <Field label="공지 문구" hint="일정표 아래쪽에 작게 들어가요. 비워 두면 빠져요." value={state.notice} max={LIMITS.notice}>
          <textarea
            className="sm-input sm-textarea"
            rows={2}
            value={state.notice}
            maxLength={LIMITS.notice}
            onChange={(e) => update({ notice: e.target.value })}
          />
        </Field>
        <div className="sm-field-row">
          <Field label="휴방 표시" value={state.offLabel} max={LIMITS.offLabel}>
            <input className="sm-input" value={state.offLabel} maxLength={LIMITS.offLabel} onChange={(e) => update({ offLabel: e.target.value })} />
          </Field>
          <Field label="시간 기준" value={state.timezone} max={LIMITS.timezone}>
            <input
              className="sm-input"
              value={state.timezone}
              maxLength={LIMITS.timezone}
              placeholder="KST"
              onChange={(e) => update({ timezone: e.target.value })}
            />
          </Field>
        </div>
        <label className="sm-check">
          <input type="checkbox" checked={state.showDates} onChange={(e) => update({ showDates: e.target.checked })} />
          요일 옆에 날짜 보이기
        </label>
      </section>

      <CharacterSection state={state} update={update} storageFull={storageFull} />


      <section className="sm-group">
        <h3 className="sm-group-title">방송 채널</h3>
        <ul className="sm-platforms">
          {state.platforms.map((p) => {
            const meta = PLATFORMS.find((x) => x.id === p.id)
            return (
              <li key={p.id} className={`sm-platform${p.on ? '' : ' is-off'}`}>
                <label className="sm-check">
                  <input type="checkbox" checked={p.on} onChange={(e) => setPlatform(p.id, { on: e.target.checked })} />
                  {meta.label}
                </label>
                <input
                  className="sm-input"
                  value={p.text}
                  maxLength={LIMITS.platform}
                  placeholder="채널 이름 또는 주소"
                  aria-label={`${meta.label} 채널 이름`}
                  onChange={(e) => setPlatform(p.id, { text: e.target.value })}
                />
                <button
                  type="button"
                  className="sm-icon-btn"
                  aria-label={`${meta.label} 빼기`}
                  onClick={() => update((s) => ({ platforms: s.platforms.filter((x) => x.id !== p.id) }))}
                >
                  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                    <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                  </svg>
                </button>
              </li>
            )
          })}
        </ul>
        {unused.length > 0 && (
          <div className="sm-chips sm-chips--add">
            {unused.map((p) => (
              <button
                key={p.id}
                type="button"
                className="sm-chip"
                onClick={() => update((s) => ({ platforms: [...s.platforms, { id: p.id, on: true, text: '' }] }))}
              >
                + {p.label}
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

function Slider({ label, value, min, max, unit = '', onChange }) {
  return (
    <label className="sm-field">
      <span className="sm-field-label">
        {label} <b>{value > 0 && min < 0 ? `+${value}` : value}{unit}</b>
      </span>
      <input type="range" min={min} max={max} step="1" value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  )
}

// 자캐(캐릭터 그림). 어떤 템플릿이든 넣으면 화면을 나눠 한쪽은 캐릭터, 다른 쪽은 일정 칸이 된다.
function CharacterSection({ state, update, storageFull }) {
  const moved = state.charScale !== 100 || state.charX !== 0 || state.charY !== 0
  const slot = state.charSlot !== false
  return (
    <section className="sm-group" data-tour="character">
      <h3 className="sm-group-title">
        <CharIcon /> 자캐 · 캐릭터 그림
      </h3>
      <div className="sm-seg sm-seg--small" role="radiogroup" aria-label="자캐 자리">
        {[
          [true, '자캐 자리 두기'],
          [false, '자캐 없이'],
        ].map(([value, label]) => (
          <button
            key={label}
            type="button"
            role="radio"
            aria-checked={slot === value}
            className={slot === value ? 'is-on' : ''}
            onClick={() => update({ charSlot: value })}
          >
            {label}
          </button>
        ))}
      </div>
      {!slot && <p className="sm-hint">일정이 화면을 가득 채워요. 다시 「자캐 자리 두기」를 고르면 넣어 둔 그림이 돌아와요.</p>}
      {slot && (
        <>
          <ImagePicker
            value={state.char}
            onChange={(char) => update({ char, charSlot: true })}
            maxSide={1600}
            label="캐릭터"
            emptyText="없음"
            trim
            tall
          />
          <p className="sm-hint">
            모든 템플릿은 한쪽이 캐릭터 자리예요. 배경이 투명한 PNG(전신·반신 모두 좋아요)를 넣으면 그 자리에 크게 들어가고, 전신 그림은 허리 아래가 화면 밖으로 자연스럽게 잘려요.
          </p>
        </>
      )}
      {slot && (
        <label className="sm-check">
          <input type="checkbox" checked={state.charMark !== false} onChange={(e) => update({ charMark: e.target.checked })} />
          캐릭터 머리 위에 이름 크게 쓰기
        </label>
      )}
      {storageFull && <p className="sm-error">그림이 커서 브라우저에 다 저장하지 못했어요. 새로고침하면 그림만 빠질 수 있어요.</p>}
      {slot && state.char && (
        <>
          <div className="sm-seg sm-seg--small" role="radiogroup" aria-label="캐릭터 위치">
            {[
              ['left', '왼쪽에'],
              ['right', '오른쪽에'],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={state.charSide === value}
                className={state.charSide === value ? 'is-on' : ''}
                onClick={() => update({ charSide: value })}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="sm-seg sm-seg--small" role="radiogroup" aria-label="캐릭터와 일정표 겹침">
            {[
              ['auto', '자동'],
              ['front', '일정표 앞에'],
              ['behind', '일정표 뒤에'],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={(state.charLayer || 'auto') === value}
                className={(state.charLayer || 'auto') === value ? 'is-on' : ''}
                onClick={() => update({ charLayer: value })}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="sm-hint">미리보기에서 캐릭터를 끌어 옮기고, 마우스 휠(또는 위 막대의 −·+)로 크기를 바꿀 수 있어요.</p>
          <Slider label="크기" value={state.charScale} min={50} max={200} unit="%" onChange={(charScale) => update({ charScale })} />
          <Slider label="좌우 위치" value={state.charX} min={-100} max={100} onChange={(charX) => update({ charX })} />
          <Slider label="위아래 위치" value={state.charY} min={-100} max={100} onChange={(charY) => update({ charY })} />
          <div className="sm-row-btns">
            <label className="sm-check">
              <input type="checkbox" checked={state.charFlip} onChange={(e) => update({ charFlip: e.target.checked })} />
              좌우 뒤집기
            </label>
            {moved && (
              <button type="button" className="sm-link-btn" onClick={() => update({ charScale: 100, charX: 0, charY: 0 })}>
                크기·위치 처음대로
              </button>
            )}
          </div>
        </>
      )}
    </section>
  )
}

function CharIcon() {
  return (
    <svg className="sm-title-icon" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="7.5" r="4.2" fill="currentColor" />
      <path d="M4 21c.6-4.6 3.8-7.4 8-7.4s7.4 2.8 8 7.4Z" fill="currentColor" />
      <path d="m18.6 2.2.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6Z" fill="currentColor" />
    </svg>
  )
}
