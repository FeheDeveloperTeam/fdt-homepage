import { useRef, useState } from 'react'
import { readImageFile } from '../scheduleData'
import { CATEGORIES, templatesOf } from '../templates/registry'
import { EDITOR_FONTS, ICONS, TOKENS } from './editorDoc'

// 오른쪽 속성 칸. 고른 요소가 없으면 배경, 하나면 그 요소, 여러 개면 정렬만 보여 준다.

const toHex = (value) => {
  const v = String(value || '')
  if (/^#[0-9a-f]{6}$/i.test(v)) return v
  const m = v.match(/rgba?\((\d+)[ ,]+(\d+)[ ,]+(\d+)/)
  if (m) return `#${[m[1], m[2], m[3]].map((n) => Number(n).toString(16).padStart(2, '0')).join('')}`
  return '#000000'
}
const alphaOf = (value) => {
  const m = String(value || '').match(/rgba\([^)]*,\s*([\d.]+)\)/)
  return m ? Math.round(Number(m[1]) * 100) : 100
}
const rgba = (hex, alpha) => {
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${Math.round(alpha) / 100})`
}

function Num({ label, value, onChange, min = -99999, max = 99999, step = 1, suffix }) {
  return (
    <label className="fx-num">
      <span>{label}</span>
      <input
        type="number"
        value={Number.isFinite(value) ? value : 0}
        min={min}
        max={max}
        step={step}
        onChange={(e) => {
          const n = Number(e.target.value)
          if (Number.isFinite(n)) onChange(Math.min(max, Math.max(min, n)))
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
        {label} <b>{value}{suffix}</b>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  )
}

function Color({ label, value, onChange, allowEmpty = false }) {
  return (
    <label className="fx-color">
      <span>{label}</span>
      <input type="color" value={toHex(value)} onChange={(e) => onChange(e.target.value)} />
      <input className="fx-hex" type="text" value={value || ''} placeholder={allowEmpty ? '없음' : ''} maxLength={30} onChange={(e) => onChange(e.target.value)} />
      {allowEmpty && value && (
        <button type="button" className="fx-mini" onClick={() => onChange('')}>
          지우기
        </button>
      )}
    </label>
  )
}

function Seg({ value, options, onChange, label }) {
  return (
    <div className="fx-seg" role="radiogroup" aria-label={label}>
      {options.map(([v, text]) => (
        <button key={String(v)} type="button" role="radio" aria-checked={value === v} className={value === v ? 'is-on' : ''} onClick={() => onChange(v)}>
          {text}
        </button>
      ))}
    </div>
  )
}

function ImageButton({ label, onPick, maxSide = 1800, trim = false }) {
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
            onPick(await readImageFile(file, maxSide, 0.9, { trim }))
          } catch (err) {
            setError(err.message)
          }
        }}
      />
      {error && <p className="fx-error">{error}</p>}
    </>
  )
}

function Section({ title, children }) {
  return (
    <section className="fx-sec">
      <h3>{title}</h3>
      {children}
    </section>
  )
}

const ALIGNS = [
  ['left', '왼쪽 맞춤', 'M4 3v18M8 7h12v4H8zM8 13h7v4H8z'],
  ['hcenter', '가로 가운데', 'M12 3v18M6 7h12v4H6zM8.5 13h7v4h-7z'],
  ['right', '오른쪽 맞춤', 'M20 3v18M4 7h12v4H4zM9 13h7v4H9z'],
  ['top', '위 맞춤', 'M3 4h18M7 8v12h4V8zM13 8v7h4V8z'],
  ['vcenter', '세로 가운데', 'M3 12h18M7 6v12h4V6zM13 8.5v7h4v-7z'],
  ['bottom', '아래 맞춤', 'M3 20h18M7 4v12h4V4zM13 9v7h4V9z'],
]

export default function Inspector({ doc, selEls, edit, editDoc, actions, state }) {
  // 고른 것 없음 → 배경
  if (!selEls.length) {
    const bg = doc.bg
    const setBg = (patch) => editDoc((d) => ({ ...d, bg: { ...d.bg, ...patch } }), 'bg')
    return (
      <div className="fx-inspector">
        <Section title="배경">
          <Color label="색" value={bg.color} onChange={(color) => setBg({ color })} />
          <Color label="그라데이션" value={bg.color2} onChange={(color2) => setBg({ color2 })} allowEmpty />
          {bg.color2 && <Range label="방향" value={bg.angle} min={0} max={360} suffix="°" onChange={(angle) => setBg({ angle })} />}
          <div className="fx-row">
            <ImageButton label={bg.image ? '배경 사진 바꾸기' : '배경 사진 올리기'} maxSide={2400} onPick={(image) => setBg({ image })} />
            {bg.image && (
              <button type="button" className="fx-mini" onClick={() => setBg({ image: '' })}>
                사진 빼기
              </button>
            )}
          </div>
          {bg.image && <Range label="사진 가리기" value={bg.dim} min={0} max={90} suffix="%" onChange={(dim) => setBg({ dim })} />}
        </Section>
        <p className="fx-tip">
          캔버스에서 요소를 누르면 고를 수 있어요. 빈 곳을 끌면 여러 개를 한 번에 고르고, Shift를 누른 채 누르면 더하거나 뺄 수 있어요.
        </p>
      </div>
    )
  }

  const align = (
    <Section title={selEls.length > 1 ? `${selEls.length}개 정렬` : '캔버스에 맞추기'}>
      <div className="fx-icons-row">
        {ALIGNS.map(([key, label, d]) => (
          <button key={key} type="button" className="fx-iconbtn" title={label} aria-label={label} onClick={() => actions.align(key)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={d} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
            </svg>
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

  if (selEls.length > 1) {
    return (
      <div className="fx-inspector">
        {align}
        <Section title="함께 바꾸기">
          <div className="fx-row">
            <button type="button" className="fx-btn fx-btn--soft" onClick={actions.duplicate}>
              복제
            </button>
            <button type="button" className="fx-btn fx-btn--danger" onClick={actions.remove}>
              삭제
            </button>
          </div>
        </Section>
      </div>
    )
  }

  const el = selEls[0]
  const set = (patch, key) => edit(el.id, patch, key)

  return (
    <div className="fx-inspector">
      <Section title="위치·크기">
        <div className="fx-grid2">
          <Num label="X" value={el.x} onChange={(x) => set({ x }, 'x')} />
          <Num label="Y" value={el.y} onChange={(y) => set({ y }, 'y')} />
          <Num label="너비" value={el.w} min={8} onChange={(w) => set(el.type === 'template' ? { w, h: Math.round((w / el.w) * el.h) } : { w }, 'w')} />
          <Num label="높이" value={el.h} min={8} onChange={(h) => set(el.type === 'template' ? { h, w: Math.round((h / el.h) * el.w) } : { h }, 'h')} />
          <Num label="회전" value={el.rot} min={-180} max={180} suffix="°" onChange={(rot) => set({ rot }, 'rot')} />
          <Num label="투명도" value={el.opacity} min={0} max={100} suffix="%" onChange={(opacity) => set({ opacity }, 'opacity')} />
        </div>
      </Section>
      {align}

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
          <label className="fx-select">
            <span>글꼴</span>
            <select value={el.font} onChange={(e) => set({ font: e.target.value })}>
              {EDITOR_FONTS.map((f) => (
                <option key={f.key} value={f.key}>
                  {f.label}
                </option>
              ))}
            </select>
          </label>
          <div className="fx-grid2">
            <Num label="크기" value={el.size} min={6} max={600} suffix="px" onChange={(size) => set({ size }, 'size')} />
            <label className="fx-select">
              <span>굵기</span>
              <select value={el.weight} onChange={(e) => set({ weight: Number(e.target.value) })}>
                {[400, 500, 700, 800, 900].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <Color label="색" value={el.color} onChange={(color) => set({ color }, 'color')} />
          <Seg
            label="글자 정렬"
            value={el.align}
            onChange={(alignValue) => set({ align: alignValue })}
            options={[
              ['left', '왼쪽'],
              ['center', '가운데'],
              ['right', '오른쪽'],
            ]}
          />
          <Range label="줄 간격" value={el.lineHeight} min={70} max={220} suffix="%" onChange={(lineHeight) => set({ lineHeight }, 'lh')} />
          <Range label="자간" value={el.letterSpacing} min={-10} max={60} onChange={(letterSpacing) => set({ letterSpacing }, 'ls')} />
          <label className="fx-check">
            <input type="checkbox" checked={el.italic} onChange={(e) => set({ italic: e.target.checked })} /> 기울임
          </label>
          <Range label="외곽선" value={el.strokeWidth} min={0} max={30} suffix="px" onChange={(strokeWidth) => set({ strokeWidth }, 'sw')} />
          {el.strokeWidth > 0 && <Color label="외곽선 색" value={el.strokeColor} onChange={(strokeColor) => set({ strokeColor }, 'sc')} />}
          <Range label="그림자" value={el.shadow} min={0} max={100} onChange={(shadow) => set({ shadow }, 'shadow')} />
          <p className="fx-tip">캔버스에서 글자를 두 번 누르면 그 자리에서 고칠 수 있어요. {'{이름}'} 같은 낱말은 메이커에 적은 내용으로 바뀌어요.</p>
        </Section>
      )}

      {(el.type === 'rect' || el.type === 'ellipse') && (
        <Section title="도형">
          <Color label="색" value={el.fill} onChange={(fill) => set({ fill }, 'fill')} />
          <Color label="그라데이션" value={el.fill2} onChange={(fill2) => set({ fill2 }, 'fill2')} allowEmpty />
          {el.fill2 && <Range label="방향" value={el.angle} min={0} max={360} suffix="°" onChange={(angle) => set({ angle }, 'angle')} />}
          {el.type === 'rect' && <Range label="모서리 둥글기" value={el.radius} min={0} max={Math.round(Math.min(el.w, el.h) / 2)} onChange={(radius) => set({ radius }, 'radius')} />}
          <Range label="테두리" value={el.strokeWidth} min={0} max={40} suffix="px" onChange={(strokeWidth) => set({ strokeWidth }, 'sw')} />
          {el.strokeWidth > 0 && <Color label="테두리 색" value={el.strokeColor} onChange={(strokeColor) => set({ strokeColor }, 'sc')} />}
          <Range label="그림자" value={el.shadow} min={0} max={100} onChange={(shadow) => set({ shadow }, 'shadow')} />
          <Range label="흐림(빛 번짐)" value={el.blur} min={0} max={200} suffix="px" onChange={(blur) => set({ blur }, 'blur')} />
        </Section>
      )}

      {el.type === 'icon' && (
        <Section title="스티커">
          <div className="fx-icon-grid">
            {Object.entries(ICONS).map(([key, icon]) => (
              <button key={key} type="button" title={icon.label} aria-label={icon.label} className={el.icon === key ? 'is-on' : ''} onClick={() => set({ icon: key, name: icon.label })}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d={icon.d} fill="currentColor" />
                </svg>
              </button>
            ))}
          </div>
          <Color label="색" value={el.fill} onChange={(fill) => set({ fill }, 'fill')} />
          <Range label="그림자" value={el.shadow} min={0} max={100} onChange={(shadow) => set({ shadow }, 'shadow')} />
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
          <p className="fx-tip">투명 PNG는 둘레의 빈 곳을 잘라서 넣어요.</p>
          <Seg
            label="채우는 방식"
            value={el.fit}
            onChange={(fit) => set({ fit })}
            options={[
              ['contain', '다 보이게'],
              ['cover', '꽉 채우기'],
            ]}
          />
          <Range label="모서리 둥글기" value={el.radius} min={0} max={Math.round(Math.min(el.w, el.h) / 2)} onChange={(radius) => set({ radius }, 'radius')} />
          <Range label="그림자" value={el.shadow} min={0} max={100} onChange={(shadow) => set({ shadow }, 'shadow')} />
          <label className="fx-check">
            <input type="checkbox" checked={el.flip} onChange={(e) => set({ flip: e.target.checked })} /> 좌우 뒤집기
          </label>
        </Section>
      )}

      {el.type === 'schedule' && (
        <Section title="주간 일정">
          <p className="fx-tip">일정 내용은 메이커의 「일정」 탭에 적은 것이 그대로 들어와요.</p>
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
          <label className="fx-select">
            <span>글꼴</span>
            <select value={el.font} onChange={(e) => set({ font: e.target.value })}>
              {EDITOR_FONTS.map((f) => (
                <option key={f.key} value={f.key}>
                  {f.label}
                </option>
              ))}
            </select>
          </label>
          <Num label="글자 크기" value={el.size} min={8} max={120} suffix="px" onChange={(size) => set({ size }, 'size')} />
          <Color label="글자" value={el.color} onChange={(color) => set({ color }, 'color')} />
          <Color label="흐린 글자" value={el.muted} onChange={(muted) => set({ muted }, 'muted')} />
          <Color label="강조(시간·요일)" value={el.accent} onChange={(accent) => set({ accent }, 'accent')} />
          <Color label="칸 색" value={toHex(el.cardBg)} onChange={(hex) => set({ cardBg: rgba(hex, alphaOf(el.cardBg)) }, 'card')} />
          <Range label="칸 진하기" value={alphaOf(el.cardBg)} min={0} max={100} suffix="%" onChange={(a) => set({ cardBg: rgba(toHex(el.cardBg), a) }, 'cardA')} />
          <Range label="칸 둥글기" value={el.radius} min={0} max={80} onChange={(radius) => set({ radius }, 'radius')} />
          <Range label="칸 사이" value={el.gap} min={0} max={80} onChange={(gap) => set({ gap }, 'gap')} />
          <label className="fx-check">
            <input type="checkbox" checked={el.showDate} onChange={(e) => set({ showDate: e.target.checked })} /> 날짜 보이기
          </label>
          <label className="fx-check">
            <input type="checkbox" checked={el.showTags} onChange={(e) => set({ showTags: e.target.checked })} /> 분류 보이기
          </label>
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
          <Range label="모서리 둥글기" value={el.radius} min={0} max={120} onChange={(radius) => set({ radius }, 'radius')} />
          <Range label="그림자" value={el.shadow} min={0} max={100} onChange={(shadow) => set({ shadow }, 'shadow')} />
          <p className="fx-tip">비율은 출력 크기와 같게 유지돼요. 잠금을 풀면 크기·위치를 바꿀 수 있어요.</p>
        </Section>
      )}

      <Section title="요소">
        <label className="fx-select">
          <span>이름</span>
          <input type="text" value={el.name} maxLength={30} onChange={(e) => set({ name: e.target.value }, 'name')} />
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
      </Section>
    </div>
  )
}
