import { useRef, useState } from 'react'
import { readImageFile } from '../scheduleData'
import { CATEGORIES, templatesOf } from '../templates/registry'
import { EDITOR_FONTS, FONT_GROUPS, ICONS, TOKENS } from './editorDoc'
import { ADJ_FIELDS, ADJ_PRESETS, BLEND_MODES, DEFAULT_ADJ, cssPaint, isColor } from './paint'
import { MASKS, SHAPE_KINDS, shapePath } from './shapes'

// 오른쪽 속성 칸. 고른 요소가 없으면 배경, 하나면 그 요소, 여러 개면 정렬·그룹·공통 속성.

// ── 색 도우미 ──
const toHex = (value) => {
  const v = String(value || '')
  if (/^#([0-9a-f]{6}|[0-9a-f]{8})$/i.test(v)) return v.slice(0, 7)
  if (/^#[0-9a-f]{3,4}$/i.test(v)) return `#${v.slice(1, 4).replace(/./g, (x) => x + x)}`
  const m = v.match(/rgba?\((\d+)[ ,]+(\d+)[ ,]+(\d+)/)
  if (m) return `#${[m[1], m[2], m[3]].map((n) => Number(n).toString(16).padStart(2, '0')).join('')}`
  return '#000000'
}
const alphaOf = (value) => {
  if (value === 'transparent') return 0
  const h = /^#(?:[0-9a-f]{3}([0-9a-f])|[0-9a-f]{6}([0-9a-f]{2}))$/i.exec(String(value || ''))
  if (h) return Math.round((parseInt(h[1] ? h[1] + h[1] : h[2], 16) / 255) * 100)
  const m = String(value || '').match(/rgba\([^)]*,\s*([\d.]+)\)/)
  return m ? Math.round(Number(m[1]) * 100) : 100
}
const rgba = (hex, alpha) => {
  if (alpha >= 100) return hex
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${Math.round(alpha) / 100})`
}

const SWATCH_KEY = 'fx-recent-colors'
const BASE_SWATCHES = ['#ffffff', '#000000', '#14121f', '#6a4cff', '#8d4dff', '#ff4fd8', '#ff4f8b', '#ff5c5c', '#ffb23f', '#ffd23f', '#7ff0c0', '#2fc48d', '#4fe3ff', '#2f8bff']
const recentColors = () => {
  try {
    return JSON.parse(localStorage.getItem(SWATCH_KEY) || '[]').slice(0, 10)
  } catch {
    return []
  }
}
const rememberColor = (c) => {
  try {
    const list = [c, ...recentColors().filter((x) => x !== c)].slice(0, 10)
    localStorage.setItem(SWATCH_KEY, JSON.stringify(list))
  } catch {
    /* 저장 공간이 없으면 기억하지 않는다 */
  }
}

// ── 입력 부품 ──
// 적는 동안은 적은 글자를 그대로 두고, 범위에 드는 값만 바로 반영한다(「120」을 적는 중의 「1」이 최솟값으로 튀지 않게).
// 나가거나 Enter를 누르면 범위에 맞춰 확정한다. live=false면 확정할 때만 반영한다.
function Num({ label, value, onChange, min = -99999, max = 99999, step = 1, suffix, live = true }) {
  const [draft, setDraft] = useState(null)
  const shown = Number.isFinite(value) ? Math.round(value * 10) / 10 : 0
  const send = (n) => {
    if (n !== shown) onChange(n)
  }
  const commit = () => {
    if (draft !== null && draft.trim() !== '' && Number.isFinite(Number(draft))) send(Math.min(max, Math.max(min, Number(draft))))
    setDraft(null)
  }
  return (
    <label className="fx-num">
      <span>{label}</span>
      <input
        type="number"
        value={draft ?? shown}
        min={min}
        max={max}
        step={step}
        onChange={(e) => {
          const raw = e.target.value
          const typed = Boolean(e.nativeEvent.inputType) // 위아래 화살표로 바꾼 값은 inputType이 없다
          setDraft(typed ? raw : null)
          const n = Number(raw)
          if ((live || !typed) && raw !== '' && n >= min && n <= max) send(n)
        }}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key !== 'Enter' && e.key !== 'Escape') return
          e.stopPropagation()
          if (e.key === 'Enter') e.currentTarget.blur()
          else setDraft(null)
        }}
      />
      {suffix && <em>{suffix}</em>}
    </label>
  )
}

function Range({ label, value, onChange, min, max, step = 1, suffix = '' }) {
  return (
    <label className="fx-range">
      <span>
        {label} <b>{Math.round(value * 10) / 10}{suffix}</b>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  )
}

function ColorField({ label, value, onChange, alpha = true }) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(null) // 적는 중인 색(올바른 색이 될 때만 반영한다)
  const typeColor = (raw) => {
    setDraft(raw)
    const v = raw.trim()
    const c = /^([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v) ? `#${v}` : v
    if (isColor(c)) onChange(c)
  }
  const endTyping = () => {
    if (draft !== null && isColor(value)) rememberColor(value)
    setDraft(null)
  }
  const hex = toHex(value)
  const a = alphaOf(value)
  const pick = (c) => {
    onChange(c)
    rememberColor(c)
  }
  const eyedropper = typeof window !== 'undefined' && 'EyeDropper' in window
  return (
    <div className="fx-colorfield">
      <div className="fx-color">
        {label && <span>{label}</span>}
        <button type="button" className="fx-chip" style={{ '--c': value || 'transparent' }} onClick={() => setOpen((o) => !o)} aria-label={`${label || '색'} 고르기`} />
        <input
          className="fx-hex"
          type="text"
          value={draft ?? value ?? ''}
          maxLength={30}
          spellCheck="false"
          aria-label={`${label || '색'} 값`}
          onChange={(e) => typeColor(e.target.value)}
          onBlur={endTyping}
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return
            e.stopPropagation()
            e.currentTarget.blur()
          }}
        />
        {eyedropper && (
          <button
            type="button"
            className="fx-mini-icon"
            title="화면에서 색 따기(스포이트)"
            aria-label="스포이트"
            onClick={async () => {
              try {
                const { sRGBHex } = await new window.EyeDropper().open()
                pick(rgba(sRGBHex, a))
              } catch {
                /* 취소 */
              }
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M19.5 4.5a2.1 2.1 0 0 0-3 0l-2.8 2.8-1.2-1.2-1.4 1.4 1.2 1.2-7.1 7.1V19h3.2l7.1-7.1 1.2 1.2 1.4-1.4-1.2-1.2 2.8-2.8a2.1 2.1 0 0 0 0-3Z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
            </svg>
          </button>
        )}
      </div>
      {open && (
        <div className="fx-colorpop">
          <div className="fx-colorpop-row">
            <input type="color" value={hex} onChange={(e) => onChange(rgba(e.target.value, a))} onBlur={() => rememberColor(value)} />
            {alpha && (
              <label className="fx-range fx-range--inline">
                <span>
                  불투명도 <b>{a}%</b>
                </span>
                <input type="range" min={0} max={100} value={a} onChange={(e) => onChange(rgba(hex, Number(e.target.value)))} />
              </label>
            )}
          </div>
          <div className="fx-swatches">
            {[...recentColors(), ...BASE_SWATCHES.filter((c) => !recentColors().includes(c))].slice(0, 21).map((c) => (
              <button key={c} type="button" style={{ '--c': c }} title={c} aria-label={c} onClick={() => pick(c)} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function Seg({ value, options, onChange, label }) {
  return (
    <div className="fx-seg fx-seg--full" role="radiogroup" aria-label={label}>
      {options.map(([v, text, title]) => (
        <button key={String(v)} type="button" role="radio" aria-checked={value === v} title={title} className={value === v ? 'is-on' : ''} onClick={() => onChange(v)}>
          {text}
        </button>
      ))}
    </div>
  )
}

function Check({ label, checked, onChange }) {
  return (
    <label className="fx-check">
      <input type="checkbox" checked={Boolean(checked)} onChange={(e) => onChange(e.target.checked)} /> {label}
    </label>
  )
}

function ImageButton({ label, onPick, maxSide = 2000, trim = false }) {
  const ref = useRef(null)
  const [error, setError] = useState('')
  return (
    <>
      <button type="button" className="fx-btn fx-btn--soft" onClick={() => ref.current?.click()}>
        {label}
      </button>
      <input
        ref={ref}
        type="file"
        accept="image/*"
        hidden
        onChange={async (e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          setError('')
          try {
            onPick(await readImageFile(file, maxSide, 0.92, { trim }))
          } catch (err) {
            setError(err.message)
          }
        }}
      />
      {error && <p className="fx-error">{error}</p>}
    </>
  )
}

// 접고 편 상태는 사용자가 누른 대로 기억한다(값이 바뀌었다고 저절로 접히지 않게).
const sectionChoice = new Map()
function Section({ title, id = title, children, open = true, badge }) {
  const [isOpen, setOpen] = useState(() => sectionChoice.get(id) ?? open)
  return (
    <details className="fx-sec" open={isOpen} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary onClick={() => sectionChoice.set(id, !isOpen)}>
        {title}
        {badge && <em>{badge}</em>}
      </summary>
      <div className="fx-sec-body">{children}</div>
    </details>
  )
}

// 칠: 없음·단색·선형·원형 그라데이션, 색 멈춤점 2~6개
function PaintField({ value, onChange, allowNone = true }) {
  const p = value
  // 단색의 색과 그라데이션 첫 색을 같이 맞춰 둬서, 「없음」이나 다른 종류로 갔다 와도 고른 색이 남는다.
  const set = (patch, key) => {
    const next = { ...p, ...patch }
    if (patch.color) next.stops = next.stops.map((s, i) => (i === 0 ? { ...s, c: patch.color } : s))
    else if (patch.stops) next.color = [...next.stops].sort((a, b) => a.p - b.p)[0].c
    onChange(next, key)
  }
  const setType = (type) => {
    if (type === p.type) return
    set(p.type === 'solid' || p.type === 'none' ? { type, color: p.color } : { type, stops: p.stops })
  }
  // 새 색은 가장 넓게 빈 곳 가운데에, 양옆 색을 섞어서 넣는다.
  const addStop = () => {
    const s = [...p.stops].sort((a, b) => a.p - b.p)
    let at = 0
    for (let i = 1; i < s.length - 1; i++) if (s[i + 1].p - s[i].p > s[at + 1].p - s[at].p) at = i
    const [x, y] = [s[at], s[at + 1]].map((q) => parseInt(toHex(q.c).slice(1), 16))
    const mix = [16, 8, 0].map((n) => Math.round((((x >> n) & 255) + ((y >> n) & 255)) / 2).toString(16).padStart(2, '0')).join('')
    s.splice(at + 1, 0, { c: `#${mix}`, p: Math.round((s[at].p + s[at + 1].p) / 2) })
    set({ stops: s })
  }
  const setStop = (i, patch, key) => set({ stops: p.stops.map((s, j) => (j === i ? { ...s, ...patch } : s)) }, key)
  return (
    <div className="fx-paint">
      <Seg
        label="칠 종류"
        value={p.type}
        onChange={setType}
        options={[...(allowNone ? [['none', '없음']] : []), ['solid', '단색'], ['linear', '선형'], ['radial', '원형']]}
      />
      {p.type === 'solid' && <ColorField value={p.color} onChange={(color) => set({ color }, 'fill')} />}
      {(p.type === 'linear' || p.type === 'radial') && (
        <>
          <div className="fx-gradbar" style={{ background: cssPaint({ ...p, type: 'linear', angle: 90 }) }} />
          {p.stops.map((s, i) => (
            <div key={i} className="fx-stop">
              <ColorField value={s.c} onChange={(c) => setStop(i, { c }, `stop${i}`)} />
              <input className="fx-stop-pos" type="range" min={0} max={100} value={s.p} onChange={(e) => setStop(i, { p: Number(e.target.value) }, `stopP${i}`)} aria-label="위치" />
              {p.stops.length > 2 && (
                <button type="button" className="fx-mini-icon" aria-label="이 색 빼기" title="이 색 빼기" onClick={() => set({ stops: p.stops.filter((_, j) => j !== i) })}>
                  ×
                </button>
              )}
            </div>
          ))}
          <div className="fx-row">
            {p.stops.length < 6 && (
              <button type="button" className="fx-mini" onClick={addStop}>
                + 색 더하기
              </button>
            )}
            <button type="button" className="fx-mini" onClick={() => set({ stops: p.stops.map((s) => ({ ...s, p: 100 - s.p })).reverse() })}>
              방향 뒤집기
            </button>
          </div>
          {p.type === 'linear' && <Range label="각도" value={p.angle} min={0} max={360} suffix="°" onChange={(angle) => set({ angle }, 'angle')} />}
        </>
      )}
    </div>
  )
}

function StrokeField({ value, onChange, dash = true, max = 60 }) {
  const set = (patch, key) => onChange({ ...value, ...patch }, key)
  return (
    <>
      <Range label="굵기" value={value.width} min={0} max={max} step={0.5} suffix="px" onChange={(width) => set({ width }, 'sw')} />
      {value.width > 0 && (
        <>
          <ColorField value={value.color} onChange={(color) => set({ color }, 'sc')} />
          {dash && (
            <Seg
              label="선 모양"
              value={value.dash}
              onChange={(d) => set({ dash: d })}
              options={[
                ['solid', '실선'],
                ['dashed', '점선'],
                ['dotted', '동그라미'],
              ]}
            />
          )}
        </>
      )}
    </>
  )
}

function EffectsField({ el, set, inner = false }) {
  const fx = el.fx
  const setPart = (key, patch, k) => set({ fx: { ...fx, [key]: { ...fx[key], ...patch } } }, `fx-${key}-${k || ''}`)
  return (
    <>
      <Check label="그림자" checked={fx.shadow.on} onChange={(on) => setPart('shadow', { on })} />
      {fx.shadow.on && (
        <div className="fx-indent">
          <div className="fx-grid2">
            <Num label="X" value={fx.shadow.x} min={-300} max={300} onChange={(x) => setPart('shadow', { x }, 'x')} />
            <Num label="Y" value={fx.shadow.y} min={-300} max={300} onChange={(y) => setPart('shadow', { y }, 'y')} />
          </div>
          <Range label="번짐" value={fx.shadow.blur} min={0} max={200} onChange={(blur) => setPart('shadow', { blur }, 'b')} />
          <ColorField value={fx.shadow.color} alpha={false} onChange={(color) => setPart('shadow', { color }, 'c')} />
          <Range label="진하기" value={fx.shadow.alpha} min={0} max={100} suffix="%" onChange={(alpha) => setPart('shadow', { alpha }, 'a')} />
        </div>
      )}
      <Check label="빛 번짐(외부 광선)" checked={fx.glow.on} onChange={(on) => setPart('glow', { on })} />
      {fx.glow.on && (
        <div className="fx-indent">
          <Range label="크기" value={fx.glow.blur} min={1} max={200} onChange={(blur) => setPart('glow', { blur }, 'b')} />
          <ColorField value={fx.glow.color} alpha={false} onChange={(color) => setPart('glow', { color }, 'c')} />
          <Range label="진하기" value={fx.glow.alpha} min={0} max={100} suffix="%" onChange={(alpha) => setPart('glow', { alpha }, 'a')} />
        </div>
      )}
      {inner && (
        <>
          <Check label="안쪽 그림자" checked={fx.inner.on} onChange={(on) => setPart('inner', { on })} />
          {fx.inner.on && (
            <div className="fx-indent">
              <div className="fx-grid2">
                <Num label="X" value={fx.inner.x} min={-300} max={300} onChange={(x) => setPart('inner', { x }, 'x')} />
                <Num label="Y" value={fx.inner.y} min={-300} max={300} onChange={(y) => setPart('inner', { y }, 'y')} />
              </div>
              <Range label="번짐" value={fx.inner.blur} min={0} max={200} onChange={(blur) => setPart('inner', { blur }, 'b')} />
              <ColorField value={fx.inner.color} alpha={false} onChange={(color) => setPart('inner', { color }, 'c')} />
              <Range label="진하기" value={fx.inner.alpha} min={0} max={100} suffix="%" onChange={(alpha) => setPart('inner', { alpha }, 'a')} />
            </div>
          )}
        </>
      )}
      <Range label="흐림(가우시안)" value={fx.blur} min={0} max={200} suffix="px" onChange={(blur) => set({ fx: { ...fx, blur } }, 'fx-blur')} />
    </>
  )
}

function AdjustField({ adj, onChange }) {
  const changed = ADJ_FIELDS.some(([k]) => adj[k] !== DEFAULT_ADJ[k])
  return (
    <>
      <div className="fx-presets">
        {ADJ_PRESETS.map(([name, values]) => (
          <button key={name} type="button" onClick={() => onChange({ ...values })}>
            {name}
          </button>
        ))}
      </div>
      {ADJ_FIELDS.map(([key, label, min, max, suffix]) => (
        <Range key={key} label={label} value={adj[key]} min={min} max={max} suffix={suffix} onChange={(v) => onChange({ ...adj, [key]: v }, `adj-${key}`)} />
      ))}
      {changed && (
        <button type="button" className="fx-mini" onClick={() => onChange({ ...DEFAULT_ADJ })}>
          보정 처음대로
        </button>
      )}
    </>
  )
}

function LayerField({ el, set }) {
  return (
    <>
      <Range label="불투명도" value={el.opacity} min={0} max={100} suffix="%" onChange={(opacity) => set({ opacity }, 'opacity')} />
      <label className="fx-select">
        <span>혼합 모드</span>
        <select value={el.blend} onChange={(e) => set({ blend: e.target.value })}>
          {BLEND_MODES.map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </select>
      </label>
    </>
  )
}

function FontSelect({ value, onChange }) {
  return (
    <label className="fx-select">
      <span>글꼴</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {FONT_GROUPS.map((g) => (
          <optgroup key={g} label={g}>
            {EDITOR_FONTS.filter((f) => f.group === g).map((f) => (
              <option key={f.key} value={f.key}>
                {f.label}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </label>
  )
}

const Icon = ({ d, fill = false }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={d} fill={fill ? 'currentColor' : 'none'} stroke={fill ? 'none' : 'currentColor'} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

const ALIGNS = [
  ['left', '왼쪽 맞춤', 'M4 3v18M8 7h12v4H8zM8 13h7v4H8z'],
  ['hcenter', '가로 가운데', 'M12 3v18M6 7h12v4H6zM8.5 13h7v4h-7z'],
  ['right', '오른쪽 맞춤', 'M20 3v18M4 7h12v4H4zM9 13h7v4H9z'],
  ['top', '위 맞춤', 'M3 4h18M7 8v12h4V8zM13 8v7h4V8z'],
  ['vcenter', '세로 가운데', 'M3 12h18M7 6v12h4V6zM13 8.5v7h4v-7z'],
  ['bottom', '아래 맞춤', 'M3 20h18M7 4v12h4V4zM13 9v7h4V9z'],
]

export default function Inspector({ doc, selEls, edit, editMany, editDoc, actions, state }) {
  // 고른 것 없음 → 배경
  if (!selEls.length) {
    const bg = doc.bg
    const setBg = (patch, key) => editDoc((d) => ({ ...d, bg: { ...d.bg, ...patch } }), key ? `bg-${key}` : null)
    return (
      <div className="fx-inspector">
        <Section title="배경 칠">
          <PaintField value={bg.fill} allowNone={false} onChange={(fill, key) => setBg({ fill }, key || 'fill')} />
        </Section>
        <Section title="배경 사진">
          <div className="fx-row">
            <ImageButton label={bg.image ? '배경 사진 바꾸기' : '배경 사진 올리기'} maxSide={2600} onPick={(image) => setBg({ image })} />
            {bg.image && (
              <button type="button" className="fx-mini" onClick={() => setBg({ image: '' })}>
                사진 빼기
              </button>
            )}
          </div>
          {bg.image && (
            <>
              <Range label="사진 가리기(배경색 덮기)" value={bg.dim} min={0} max={95} suffix="%" onChange={(dim) => setBg({ dim }, 'dim')} />
              <Range label="사진 흐림" value={bg.imageBlur} min={0} max={60} suffix="px" onChange={(imageBlur) => setBg({ imageBlur }, 'blur')} />
              <AdjustField adj={bg.imageAdj} onChange={(imageAdj, key) => setBg({ imageAdj }, key)} />
            </>
          )}
        </Section>
        <p className="fx-tip">
          왼쪽 도구로 끌어서 그리거나, 요소를 눌러 고르세요. 빈 곳을 끌면 여러 개를 고르고, Shift를 누르면 더하거나 빼요. 그림 파일을 캔버스에 끌어 놓거나 붙여 넣어도 돼요.
        </p>
      </div>
    )
  }

  const align = (
    <Section id="align" title={selEls.length > 1 ? `${selEls.length}개 정렬` : '캔버스에 맞추기'}>
      <div className="fx-icons-row">
        {ALIGNS.map(([key, label, d]) => (
          <button key={key} type="button" className="fx-iconbtn" title={label} aria-label={label} onClick={() => actions.align(key)}>
            <Icon d={d} />
          </button>
        ))}
      </div>
      {selEls.length > 2 && (
        <div className="fx-row">
          <button type="button" className="fx-btn fx-btn--soft" onClick={() => actions.distribute('x')}>
            가로 간격 같게
          </button>
          <button type="button" className="fx-btn fx-btn--soft" onClick={() => actions.distribute('y')}>
            세로 간격 같게
          </button>
        </div>
      )}
    </Section>
  )

  const styleRow = (
    <div className="fx-row">
      <button type="button" className="fx-btn fx-btn--soft" onClick={actions.copyStyle} title="Ctrl+Alt+C">
        스타일 복사
      </button>
      <button type="button" className="fx-btn fx-btn--soft" onClick={actions.pasteStyle} disabled={!actions.hasStyle} title="Ctrl+Alt+V">
        스타일 붙이기
      </button>
    </div>
  )

  if (selEls.length > 1) {
    const grouped = selEls.every((el) => el.groupId && el.groupId === selEls[0].groupId)
    const first = selEls[0]
    return (
      <div className="fx-inspector" key="many">
        {align}
        <Section title="함께 바꾸기">
          <div className="fx-row">
            {grouped ? (
              <button type="button" className="fx-btn fx-btn--soft" onClick={actions.ungroup} title="Ctrl+Shift+G">
                그룹 풀기
              </button>
            ) : (
              <button type="button" className="fx-btn fx-btn--soft" onClick={actions.group} title="Ctrl+G">
                그룹으로 묶기
              </button>
            )}
            <button type="button" className="fx-btn fx-btn--soft" onClick={actions.duplicate}>
              복제
            </button>
            <button type="button" className="fx-btn fx-btn--danger" onClick={actions.remove}>
              삭제
            </button>
          </div>
          <LayerField el={first} set={(patch, key) => editMany(patch, key)} />
          {styleRow}
          <p className="fx-tip">모서리 손잡이를 끌면 고른 것을 한꺼번에 키우고 줄여요(글자 크기도 함께).</p>
        </Section>
        <Section title="효과(모두에게)" open={false}>
          <EffectsField el={first} set={(patch, key) => editMany(patch, key)} />
        </Section>
      </div>
    )
  }

  const el = selEls[0]
  const set = (patch, key) => edit(el.id, patch, key)

  return (
    <div className="fx-inspector" key={el.id}>
      <Section title="위치·크기">
        <div className="fx-grid2">
          <Num label="X" value={el.x} onChange={(x) => set({ x }, 'x')} />
          <Num label="Y" value={el.y} onChange={(y) => set({ y }, 'y')} />
          <Num label="너비" value={el.w} min={4} live={false} onChange={(w) => set(el.type === 'template' || el.lockRatio ? { w, h: Math.round((w / el.w) * el.h) } : { w }, 'w')} />
          <Num label="높이" value={el.h} min={4} live={false} onChange={(h) => set(el.type === 'template' || el.lockRatio ? { h, w: Math.round((h / el.h) * el.w) } : { h }, 'h')} />
          <Num label="회전" value={el.rot} min={-180} max={180} suffix="°" onChange={(rot) => set({ rot }, 'rot')} />
        </div>
        <div className="fx-row">
          <button type="button" className={`fx-btn fx-btn--soft${el.flipX ? ' is-on' : ''}`} onClick={() => set({ flipX: !el.flipX })}>
            ⇋ 가로 뒤집기
          </button>
          <button type="button" className={`fx-btn fx-btn--soft${el.flipY ? ' is-on' : ''}`} onClick={() => set({ flipY: !el.flipY })}>
            ⇅ 세로 뒤집기
          </button>
        </div>
        {el.type !== 'template' && <Check label="비율 고정" checked={el.lockRatio} onChange={(lockRatio) => set({ lockRatio })} />}
      </Section>
      {align}
      <Section title="레이어">
        <LayerField el={el} set={set} />
      </Section>

      {el.type === 'text' && (
        <Section title="글자">
          <textarea className="fx-textarea" rows={3} value={el.text} onChange={(e) => set({ text: e.target.value }, 'text')} />
          <div className="fx-tokens">
            {TOKENS.map(([token, label]) => (
              <button key={token} type="button" title={`${label}(으)로 바뀌어요`} onClick={() => set({ text: `${el.text}${token}` })}>
                {token}
              </button>
            ))}
          </div>
          <FontSelect value={el.font} onChange={(font) => set({ font })} />
          <div className="fx-grid2">
            <Num label="크기" value={el.size} min={6} max={800} suffix="px" onChange={(size) => set({ size }, 'size')} />
            <label className="fx-select">
              <span>굵기</span>
              <select value={el.weight} onChange={(e) => set({ weight: Number(e.target.value) })}>
                {[100, 200, 300, 400, 500, 600, 700, 800, 900].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="fx-toggles">
            <button type="button" className={el.italic ? 'is-on' : ''} onClick={() => set({ italic: !el.italic })} title="기울임">
              <i>I</i>
            </button>
            <button type="button" className={el.underline ? 'is-on' : ''} onClick={() => set({ underline: !el.underline })} title="밑줄">
              <u>U</u>
            </button>
            <button type="button" className={el.strike ? 'is-on' : ''} onClick={() => set({ strike: !el.strike })} title="취소선">
              <s>S</s>
            </button>
            <button type="button" className={el.upper ? 'is-on' : ''} onClick={() => set({ upper: !el.upper })} title="영문 대문자">
              AA
            </button>
          </div>
          <Seg
            label="가로 정렬"
            value={el.align}
            onChange={(a) => set({ align: a })}
            options={[
              ['left', '왼쪽'],
              ['center', '가운데'],
              ['right', '오른쪽'],
              ['justify', '양끝'],
            ]}
          />
          <Seg
            label="세로 정렬"
            value={el.vAlign}
            onChange={(vAlign) => set({ vAlign })}
            options={[
              ['top', '위'],
              ['middle', '가운데'],
              ['bottom', '아래'],
            ]}
          />
          <button type="button" className="fx-btn fx-btn--soft" onClick={() => actions.fitText(el.id)} disabled={Boolean(el.curve)}>
            상자를 글에 맞추기
          </button>
          <Range label="줄 간격" value={el.lineHeight} min={60} max={240} suffix="%" onChange={(lineHeight) => set({ lineHeight }, 'lh')} />
          <Range label="자간" value={el.letterSpacing} min={-20} max={80} onChange={(letterSpacing) => set({ letterSpacing }, 'ls')} />
          <Range label="휘어 쓰기(한 줄)" value={el.curve} min={-100} max={100} onChange={(curve) => set({ curve }, 'curve')} />
          <p className="fx-tip">두 번 누르면 그 자리에서 고쳐요. 크기 손잡이를 Alt를 누른 채 끌면 글자 크기도 함께 바뀌어요.</p>
        </Section>
      )}
      {el.type === 'text' && (
        <Section title="글자 칠">
          <PaintField value={el.fill} onChange={(fill, key) => set({ fill }, key || 'fill')} />
        </Section>
      )}
      {el.type === 'text' && (
        <Section title="외곽선·형광펜" open={el.stroke.width > 0 || el.hl.on}>
          <StrokeField value={el.stroke} dash={false} max={40} onChange={(stroke, key) => set({ stroke }, key)} />
          <Check label="형광펜 배경" checked={el.hl.on} onChange={(on) => set({ hl: { ...el.hl, on } })} />
          {el.hl.on && (
            <div className="fx-indent">
              <ColorField value={el.hl.color} onChange={(color) => set({ hl: { ...el.hl, color } }, 'hlc')} />
              <Range label="여백" value={el.hl.pad} min={0} max={80} onChange={(pad) => set({ hl: { ...el.hl, pad } }, 'hlp')} />
              <Range label="둥글기" value={el.hl.radius} min={0} max={80} onChange={(radius) => set({ hl: { ...el.hl, radius } }, 'hlr')} />
            </div>
          )}
        </Section>
      )}

      {(el.type === 'rect' || el.type === 'ellipse' || el.type === 'shape' || el.type === 'icon' || (el.type === 'path' && el.closed)) && (
        <Section title="칠">
          <PaintField value={el.fill} onChange={(fill, key) => set({ fill }, key || 'fill')} />
        </Section>
      )}

      {el.type === 'shape' && (
        <Section title="도형 모양">
          <div className="fx-shape-grid">
            {SHAPE_KINDS.map(([kind, label]) => (
              <button key={kind} type="button" className={el.kind === kind ? 'is-on' : ''} title={label} aria-label={label} onClick={() => set({ kind, name: label })}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d={shapePath({ ...el, kind }, 20, 20).d} transform="translate(2 2)" fill="currentColor" fillRule={kind === 'ring' ? 'evenodd' : undefined} />
                </svg>
              </button>
            ))}
          </div>
          {el.kind === 'polygon' && <Range label="변 개수" value={el.sides} min={3} max={12} onChange={(sides) => set({ sides }, 'sides')} />}
          {(el.kind === 'star' || el.kind === 'burst') && <Range label="꼭짓점" value={el.points} min={el.kind === 'burst' ? 6 : 3} max={el.kind === 'burst' ? 32 : 24} onChange={(points) => set({ points }, 'points')} />}
          {['star', 'burst', 'ring', 'cross', 'arrow'].includes(el.kind) && <Range label={el.kind === 'arrow' ? '몸통 굵기' : '안쪽 크기'} value={el.inner} min={10} max={90} suffix="%" onChange={(inner) => set({ inner }, 'inner')} />}
        </Section>
      )}

      {el.type === 'rect' && (
        <Section title="모서리">
          <Range label="둥글기" value={el.radius} min={0} max={Math.round(Math.min(el.w, el.h) / 2)} onChange={(radius) => set({ radius }, 'radius')} />
        </Section>
      )}

      {['rect', 'ellipse', 'shape', 'icon', 'path', 'line'].includes(el.type) && (
        <Section title={el.type === 'line' || el.type === 'path' ? '선' : '테두리(선)'}>
          <StrokeField value={el.stroke} max={el.type === 'icon' ? 40 : 80} dash={el.type !== 'icon'} onChange={(stroke, key) => set({ stroke }, key)} />
          {(el.type === 'line' || el.type === 'path') && (
            <Seg
              label="선 끝"
              value={el.cap}
              onChange={(cap) => set({ cap })}
              options={[
                ['round', '둥글게'],
                ['butt', '평평하게'],
                ['square', '네모'],
              ]}
            />
          )}
          {el.type === 'line' && (
            <div className="fx-grid2">
              <label className="fx-select">
                <span>시작</span>
                <select value={el.startCap} onChange={(e) => set({ startCap: e.target.value })}>
                  <option value="none">없음</option>
                  <option value="arrow">화살촉</option>
                  <option value="dot">점</option>
                  <option value="bar">막대</option>
                </select>
              </label>
              <label className="fx-select">
                <span>끝</span>
                <select value={el.endCap} onChange={(e) => set({ endCap: e.target.value })}>
                  <option value="none">없음</option>
                  <option value="arrow">화살촉</option>
                  <option value="dot">점</option>
                  <option value="bar">막대</option>
                </select>
              </label>
            </div>
          )}
          {el.type === 'path' && (
            <>
              <Check label="닫힌 모양(처음과 끝 잇기)" checked={el.closed} onChange={(closed) => set({ closed, fill: closed && el.fill.type === 'none' ? { ...el.fill, type: 'solid', color: el.stroke.color } : el.fill })} />
              <button type="button" className="fx-btn fx-btn--soft" onClick={() => actions.editNodes(el.id)}>
                ✎ 점 편집 (두 번 누르기)
              </button>
              <p className="fx-tip">점 편집: 점을 끌어 옮기고, 손잡이로 곡선을 바꿔요(Alt는 손잡이 따로). 선 가운데 작은 점을 누르면 점이 하나 늘고, 점을 두 번 누르면 곡선↔꺾인 점, Delete로 점 지우기, Esc로 끝.</p>
            </>
          )}
        </Section>
      )}

      {el.type === 'icon' && (
        <Section title="스티커">
          <div className="fx-icon-grid">
            {Object.entries(ICONS).map(([key, icon]) => (
              <button key={key} type="button" title={icon.label} aria-label={icon.label} className={el.icon === key ? 'is-on' : ''} onClick={() => set({ icon: key, name: icon.label })}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d={icon.d} fill="currentColor" fillRule={icon.evenOdd ? 'evenodd' : undefined} />
                </svg>
              </button>
            ))}
          </div>
        </Section>
      )}

      {el.type === 'image' && (
        <Section title="그림">
          <div className="fx-row">
            <ImageButton label={el.src ? '그림 바꾸기' : '그림 올리기'} trim onPick={(src) => set({ src, placeholder: false })} />
            {state.char && (
              <button type="button" className="fx-btn fx-btn--soft" onClick={() => set({ src: state.char, placeholder: false })}>
                메이커의 자캐 쓰기
              </button>
            )}
          </div>
          <Seg
            label="채우는 방식"
            value={el.fit}
            onChange={(fit) => set({ fit })}
            options={[
              ['contain', '다 보이게'],
              ['cover', '꽉 채우기'],
              ['fill', '늘리기'],
            ]}
          />
          <p className="fx-panel-sub">모양 자르기(마스크)</p>
          <div className="fx-mask-grid">
            {MASKS.map(([kind, label]) => (
              <button key={kind} type="button" className={el.mask === kind ? 'is-on' : ''} onClick={() => set({ mask: kind })}>
                {label}
              </button>
            ))}
          </div>
          {(el.mask === 'rounded' || el.mask === 'none') && <Range label="모서리 둥글기" value={el.radius} min={0} max={Math.round(Math.min(el.w, el.h) / 2)} onChange={(radius) => set({ radius }, 'radius')} />}
          <p className="fx-panel-sub">자르기(틀 안에서 확대·옮기기)</p>
          <Range label="확대" value={el.crop.zoom} min={100} max={400} suffix="%" onChange={(zoom) => set({ crop: { ...el.crop, zoom } }, 'cz')} />
          <Range label="가로 위치" value={el.crop.x} min={0} max={100} suffix="%" onChange={(x) => set({ crop: { ...el.crop, x } }, 'cx')} />
          <Range label="세로 위치" value={el.crop.y} min={0} max={100} suffix="%" onChange={(y) => set({ crop: { ...el.crop, y } }, 'cy')} />
        </Section>
      )}

      {el.type === 'schedule' && (
        <Section title="주간 일정">
          <button type="button" className="fx-btn fx-btn--soft" onClick={actions.openInfo}>
            일정 내용 고치기
          </button>
          <Check label="칸에 맞게 글자 줄이기" checked={el.autoFit !== false} onChange={(autoFit) => set({ autoFit })} />
          <Seg
            label="모양"
            value={el.layout}
            onChange={(layout) => set({ layout })}
            options={[
              ['list', '목록'],
              ['grid', '카드'],
            ]}
          />
          {el.layout === 'grid' && <Range label="한 줄 칸 수" value={el.columns} min={1} max={7} onChange={(columns) => set({ columns }, 'cols')} />}
          <FontSelect value={el.font} onChange={(font) => set({ font })} />
          <Num label="글자 크기" value={el.size} min={8} max={160} suffix="px" onChange={(size) => set({ size }, 'size')} />
          <ColorField label="글자" value={el.color} onChange={(color) => set({ color }, 'color')} />
          <ColorField label="흐린 글자" value={el.muted} onChange={(muted) => set({ muted }, 'muted')} />
          <ColorField label="강조" value={el.accent} onChange={(accent) => set({ accent }, 'accent')} />
          <ColorField label="칸 색" value={el.cardBg} onChange={(cardBg) => set({ cardBg }, 'card')} />
          <Range label="칸 둥글기" value={el.radius} min={0} max={80} onChange={(radius) => set({ radius }, 'radius')} />
          <Range label="칸 사이" value={el.gap} min={0} max={80} onChange={(gap) => set({ gap }, 'gap')} />
          <Check label="날짜 보이기" checked={el.showDate} onChange={(showDate) => set({ showDate })} />
          <Check label="분류 보이기" checked={el.showTags} onChange={(showTags) => set({ showTags })} />
        </Section>
      )}

      {el.type === 'template' && (
        <Section title="템플릿 그림">
          <label className="fx-select">
            <span>템플릿</span>
            <select value={el.templateId} onChange={(e) => set({ templateId: e.target.value })}>
              {CATEGORIES.map((c) => (
                <optgroup key={c.id} label={c.name}>
                  {templatesOf(c.id).map((t) => (
                    <option key={t.id} value={t.id}>
                      {c.name} · {t.paletteName || t.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
          {state.char && <Check label="메이커의 자캐 함께 보이기" checked={el.showChar} onChange={(showChar) => set({ showChar })} />}
          <Range label="모서리 둥글기" value={el.radius} min={0} max={160} onChange={(radius) => set({ radius }, 'radius')} />
          <p className="fx-tip">비율은 출력 크기와 같게 유지돼요. 잠금을 풀면 크기·위치를 바꿀 수 있어요.</p>
        </Section>
      )}

      <Section title="효과" open={el.fx.shadow.on || el.fx.glow.on || el.fx.inner.on || el.fx.blur > 0}>
        <EffectsField el={el} set={set} inner={el.type === 'rect' || el.type === 'ellipse'} />
      </Section>
      <Section title="보정(밝기·대비·색)" open={el.type === 'image' && Boolean(el.src)} badge={ADJ_FIELDS.some(([k]) => el.adj[k] !== DEFAULT_ADJ[k]) ? '적용 중' : null}>
        <AdjustField adj={el.adj} onChange={(adj, key) => set({ adj }, key)} />
      </Section>

      <Section title="요소">
        <label className="fx-select">
          <span>이름</span>
          <input type="text" value={el.name} maxLength={40} onChange={(e) => set({ name: e.target.value }, 'name')} />
        </label>
        <div className="fx-row">
          <button type="button" className="fx-btn fx-btn--soft" onClick={actions.duplicate}>
            복제
          </button>
          <button type="button" className="fx-btn fx-btn--soft" onClick={() => set({ locked: !el.locked })}>
            {el.locked ? '잠금 풀기' : '잠그기'}
          </button>
          <button type="button" className="fx-btn fx-btn--danger" onClick={actions.remove}>
            삭제
          </button>
        </div>
        {styleRow}
        {el.groupId && (
          <button type="button" className="fx-mini" onClick={actions.ungroup}>
            그룹에서 빼기
          </button>
        )}
      </Section>
    </div>
  )
}
