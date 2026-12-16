import { useRef, useState } from 'react'
import { getTemplate, siblingsOf } from '../templates/registry'
import { ImagePicker } from './InfoPanel'
import { downloadBlob } from '../exportImage'

const ACCENTS = ['#ff4d6d', '#ff8a3d', '#f5c518', '#2fbf71', '#14b8c4', '#3d7bff', '#7c5cff', '#e056c1', '#1f1f24']
const INKS = ['#ffffff', '#111111', '#fff3b0', '#ffd1e0', '#c9f2ff', '#ff5c7a', '#ffcf3d', '#4de1ff', '#3b2a1a']

// 글자색 한 줄: 추천 색 + 직접 고르기 + 템플릿 색으로 되돌리기
function InkPicker({ label, value, fallback, onChange }) {
  return (
    <div className="sm-ink">
      <div className="sm-group-head">
        <span className="sm-field-label">{label}</span>
        {value && (
          <button type="button" className="sm-link-btn" onClick={() => onChange('')}>
            템플릿 색으로
          </button>
        )}
      </div>
      <div className="sm-accents">
        {INKS.map((c) => (
          <button
            key={c}
            type="button"
            className={`sm-accent sm-accent--ink${value === c ? ' is-on' : ''}`}
            style={{ background: c }}
            aria-label={`${label} ${c}`}
            onClick={() => onChange(c)}
          />
        ))}
        <label className="sm-accent sm-accent--custom" title="직접 고르기">
          <input type="color" value={value || fallback} onChange={(e) => onChange(e.target.value)} aria-label={`${label} 직접 고르기`} />
        </label>
      </div>
    </div>
  )
}

// 팔레트 값 중 #rrggbb만 색 고르기 칸의 시작값으로 쓸 수 있다.
const hexOr = (value, fallback) => (/^#[0-9a-f]{6}$/i.test(value || '') ? value : fallback)

export default function StylePanel({ state, actions }) {
  const { update } = actions
  const tpl = getTemplate(state.templateId)
  const fileRef = useRef(null)
  const [message, setMessage] = useState(null)
  const accentNow = state.accent || tpl.vars['--accent']

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(state)], { type: 'application/json' })
    downloadBlob(blob, `방송일정표_설정_${state.start}.json`)
    setMessage({ text: '설정 파일을 저장했어요. 다른 기기에서 「불러오기」로 이어서 만들 수 있어요.' })
  }

  const importJson = async (file) => {
    if (!file) return
    try {
      const text = await file.text()
      actions.importState(JSON.parse(text))
      setMessage({ text: '설정을 불러왔어요.' })
    } catch {
      setMessage({ error: true, text: '이 파일은 읽을 수 없어요. 여기서 저장한 설정 파일(.json)인지 확인해 주세요.' })
    }
  }

  return (
    <div className="sm-panel-body">
      <section className="sm-group">
        <h3 className="sm-group-title">색 조합 · {tpl.name}</h3>
        <div className="sm-palettes" role="radiogroup" aria-label="색 조합">
          {siblingsOf(tpl.id).map((t) => (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={t.id === tpl.id}
              className={`sm-palette${t.id === tpl.id ? ' is-on' : ''}`}
              onClick={() => update({ templateId: t.id })}
            >
              <span className="sm-palette-dots" aria-hidden="true">
                {t.swatch.map((c) => (
                  <i key={c} style={{ background: c }} />
                ))}
              </span>
              {t.paletteName}
            </button>
          ))}
        </div>
      </section>

      <section className="sm-group">
        <div className="sm-group-head">
          <h3 className="sm-group-title">강조색</h3>
          {state.accent && (
            <button type="button" className="sm-link-btn" onClick={() => update({ accent: '' })}>
              템플릿 색으로
            </button>
          )}
        </div>
        <div className="sm-accents">
          {ACCENTS.map((c) => (
            <button
              key={c}
              type="button"
              className={`sm-accent${state.accent === c ? ' is-on' : ''}`}
              style={{ background: c }}
              aria-label={`강조색 ${c}`}
              onClick={() => update({ accent: c })}
            />
          ))}
          <label className="sm-accent sm-accent--custom" title="직접 고르기">
            <input type="color" value={accentNow} onChange={(e) => update({ accent: e.target.value })} aria-label="강조색 직접 고르기" />
          </label>
        </div>
        <p className="sm-hint">시간·포인트에 들어가는 색이에요. 템플릿마다 쓰이는 곳이 조금씩 달라요.</p>
      </section>

      <section className="sm-group" data-tour="style">
        <h3 className="sm-group-title">글자색</h3>
        <InkPicker
          label="제목·이름"
          value={state.titleColor}
          fallback={hexOr(tpl.vars['--ink'], '#ffffff')}
          onChange={(titleColor) => update({ titleColor })}
        />
        <InkPicker
          label="일정 글자"
          value={state.textColor}
          fallback={hexOr(tpl.vars['--ink'], '#ffffff')}
          onChange={(textColor) => update({ textColor })}
        />
        <p className="sm-hint">
          「일정 글자」는 시간·제목·요일 같은 본문 글자색을 바꿔요. 바탕과 비슷한 색이면 잘 안 보이니 미리보기로 확인해 주세요.
        </p>
      </section>

      <section className="sm-group">
        <h3 className="sm-group-title">배경 사진</h3>
        <ImagePicker
          value={state.bg}
          onChange={(bg) => update({ bg })}
          maxSide={2000}
          label="배경"
          emptyText="없음"
        />
        {state.bg && (
          <label className="sm-field">
            <span className="sm-field-label">
              사진 가리기 <b>{state.bgDim}%</b>
            </span>
            <input
              type="range"
              min="0"
              max="90"
              step="5"
              value={state.bgDim}
              onChange={(e) => update({ bgDim: Number(e.target.value) })}
            />
          </label>
        )}
        <p className="sm-hint">템플릿 바탕색을 사진 위에 얇게 덮어서 글자가 잘 읽히게 해요. 숫자가 클수록 사진이 흐려져요.</p>
      </section>

      <section className="sm-group">
        <h3 className="sm-group-title">설정 백업</h3>
        <div className="sm-row-btns">
          <button type="button" className="sm-btn sm-btn--soft" onClick={exportJson}>
            설정 파일로 저장
          </button>
          <button type="button" className="sm-btn sm-btn--soft" onClick={() => fileRef.current?.click()}>
            불러오기
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              importJson(e.target.files?.[0])
              e.target.value = ''
            }}
          />
        </div>
        <button
          type="button"
          className="sm-link-btn sm-danger"
          onClick={() => {
            if (window.confirm('입력한 일정과 사진을 모두 지우고 처음 상태로 돌릴까요?')) actions.reset()
          }}
        >
          처음 상태로 되돌리기
        </button>
        {message && <p className={message.error ? 'sm-error' : 'sm-hint'}>{message.text}</p>}
      </section>
    </div>
  )
}
