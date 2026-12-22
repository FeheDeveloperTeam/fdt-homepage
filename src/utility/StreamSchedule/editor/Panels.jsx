import { useRef, useState } from 'react'
import { readImageFile } from '../scheduleData'
import { ICONS } from './editorDoc'
import { SHAPE_KINDS, shapePath } from './shapes'
import { TOOLS } from './tools'

// 왼쪽: 도구 막대 + 넣기(스티커·도형·그림·자캐·일정) + 레이어 목록

const Svg = ({ d, fill = false }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={d} fill={fill ? 'currentColor' : 'none'} stroke={fill ? 'none' : 'currentColor'} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

const TYPE_ICON = {
  text: 'M5 5h14M12 5v14M9 19h6',
  rect: 'M4 6h16v12H4z',
  ellipse: 'M12 5c4.4 0 8 3.1 8 7s-3.6 7-8 7-8-3.1-8-7 3.6-7 8-7Z',
  shape: 'm12 3 2.6 5.6 6 .7-4.5 4.2 1.2 6L12 16.6 6.7 19.5l1.2-6L3.4 9.3l6-.7Z',
  line: 'M4 20 20 4',
  path: 'M4 18c3-9 6-12 8-6s5 3 8-6',
  icon: 'M12 3c.5 4.4 4.1 8 8.5 8.5-4.4.5-8 4.1-8.5 8.5-.5-4.4-4.1-8-8.5-8.5C7.9 11 11.5 7.4 12 3Z',
  image: 'M4 5h16v14H4zM4 15l4.5-4.5 4 4 2.5-2.5L20 17M15.5 9.5h.01',
  schedule: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5M8 14h3M8 17h6',
  template: 'M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z',
  char: 'M12 4a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7ZM5 20c.6-4 3.4-6.5 7-6.5s6.4 2.5 7 6.5',
}

// 세로 도구 막대(피그마·포토샵처럼)
export function ToolRail({ tool, setTool }) {
  return (
    <div className="fx-rail" role="toolbar" aria-label="도구" data-tour="ed-tools">
      {TOOLS.map(([id, label, key, d]) => (
        <button key={id} type="button" className={`fx-rail-btn${tool === id ? ' is-on' : ''}`} title={`${label} (${key})`} aria-label={label} aria-pressed={tool === id} onClick={() => setTool(id)}>
          <Svg d={d} />
          <kbd>{key}</kbd>
        </button>
      ))}
    </div>
  )
}

export function Toolbox({ add, hasChar }) {
  const fileRef = useRef(null)
  const [error, setError] = useState('')
  const [tab, setTab] = useState('basic')
  return (
    <div className="fx-tools" data-tour="ed-insert">
      <p className="fx-panel-title">넣기</p>
      <div className="fx-seg fx-seg--full fx-seg--small" role="tablist" aria-label="넣을 것">
        {[
          ['basic', '기본'],
          ['shape', '도형'],
          ['sticker', '스티커'],
        ].map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? 'is-on' : ''} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>
      {tab === 'basic' && (
        <div className="fx-tool-grid">
          {[
            ['text', '글자'],
            ['rect', '사각형'],
            ['ellipse', '원'],
            ['line', '선'],
            ['schedule', '주간 일정'],
            ['template', '템플릿'],
          ].map(([type, label]) => (
            <button key={type} type="button" className="fx-tool" onClick={() => add(type)}>
              <Svg d={TYPE_ICON[type]} />
              <span>{label}</span>
            </button>
          ))}
          <button type="button" className="fx-tool" onClick={() => fileRef.current?.click()}>
            <Svg d={TYPE_ICON.image} />
            <span>그림</span>
          </button>
          <button
            type="button"
            className="fx-tool"
            onClick={() => (hasChar ? add('char') : fileRef.current?.click())}
            title={hasChar ? '메이커 「정보」 탭에 넣은 자캐를 크게 가져와요' : '자캐 그림을 올려요'}
          >
            <Svg d={TYPE_ICON.char} />
            <span>자캐</span>
          </button>
          <button type="button" className="fx-tool" onClick={() => add('image', { placeholder: true, name: '그림 자리' })} title="나중에 그림을 넣을 빈 자리">
            <Svg d="M4 5h16v14H4zM9 12h6M12 9v6" />
            <span>빈 자리</span>
          </button>
        </div>
      )}
      {tab === 'shape' && (
        <div className="fx-shape-grid fx-shape-grid--insert">
          {SHAPE_KINDS.map(([kind, label]) => (
            <button key={kind} type="button" title={label} aria-label={`${label} 넣기`} onClick={() => add('shape', { kind, name: label })}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={shapePath({ kind, sides: 6, points: kind === 'burst' ? 14 : 5, inner: 45 }, 20, 20).d} transform="translate(2 2)" fill="currentColor" fillRule={kind === 'ring' ? 'evenodd' : undefined} />
              </svg>
            </button>
          ))}
        </div>
      )}
      {tab === 'sticker' && (
        <div className="fx-icon-grid">
          {Object.entries(ICONS).map(([key, icon]) => (
            <button key={key} type="button" title={icon.label} aria-label={`${icon.label} 넣기`} onClick={() => add('icon', { icon: key, name: icon.label })}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={icon.d} fill="currentColor" fillRule={icon.evenOdd ? 'evenodd' : undefined} />
              </svg>
            </button>
          ))}
        </div>
      )}
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        hidden
        onChange={async (e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          setError('')
          try {
            add('image', { src: await readImageFile(file, 2000, 0.92, { trim: true }) })
          } catch (err) {
            setError(err.message)
          }
        }}
      />
      {error && <p className="fx-error">{error}</p>}
    </div>
  )
}

export function Layers({ doc, selected, select, editEl, move }) {
  const list = [...doc.els].reverse() // 위에 그려지는 것이 목록 위
  const [dragId, setDragId] = useState(null)
  const [overId, setOverId] = useState(null)
  const [renaming, setRenaming] = useState(null)
  const cancelRename = useRef(false)
  return (
    <div className="fx-layers" data-tour="ed-layers">
      <p className="fx-panel-title">
        레이어 <em>{doc.els.length}</em>
      </p>
      {!list.length && <p className="fx-tip">아직 아무것도 없어요. 왼쪽 도구로 그리거나 위에서 넣어 보세요.</p>}
      <ul>
        {list.map((el, i) => {
          const prev = list[i - 1]
          const groupStart = el.groupId && prev?.groupId !== el.groupId
          // 끌어 놓을 자리: 아래에 있던 것을 끌어 올리면 이 줄 위로, 위에 있던 것을 내리면 이 줄 아래로 들어간다.
          const over = dragId && overId === el.id && dragId !== el.id ? (list.findIndex((x) => x.id === dragId) > i ? ' is-over-top' : ' is-over-bottom') : ''
          return (
            <li
              key={el.id}
              className={`${selected.includes(el.id) ? 'is-on' : ''}${el.hidden ? ' is-hidden' : ''}${dragId === el.id ? ' is-drag' : ''}${el.groupId ? ' is-grouped' : ''}${groupStart ? ' is-group-start' : ''}${over}`}
              draggable={renaming !== el.id}
              onDragStart={(e) => {
                e.dataTransfer.setData('text/plain', el.name) // Firefox는 넣을 값이 있어야 끌기를 시작한다
                e.dataTransfer.effectAllowed = 'move'
                setDragId(el.id)
              }}
              onDragEnd={() => {
                setDragId(null)
                setOverId(null)
              }}
              onDragOver={(e) => {
                if (!dragId) return
                e.preventDefault()
                setOverId(el.id)
              }}
              onDrop={(e) => {
                e.preventDefault()
                setOverId(null)
                if (dragId && dragId !== el.id) move(dragId, el.id)
                setDragId(null)
              }}
            >
              {renaming === el.id ? (
                <input
                  className="fx-layer-rename"
                  defaultValue={el.name}
                  maxLength={40}
                  autoFocus
                  onFocus={(e) => e.target.select()}
                  onBlur={(e) => {
                    if (!cancelRename.current) editEl(el.id, { name: e.target.value.trim() || el.name })
                    cancelRename.current = false
                    setRenaming(null)
                  }}
                  onKeyDown={(e) => {
                    if (e.key !== 'Enter' && e.key !== 'Escape') return
                    e.stopPropagation()
                    cancelRename.current = e.key === 'Escape'
                    e.currentTarget.blur()
                  }}
                />
              ) : (
                <button type="button" className="fx-layer-name" onClick={(e) => select(el.id, e)} onDoubleClick={() => setRenaming(el.id)} title="두 번 누르면 이름 바꾸기">
                  <Svg d={TYPE_ICON[el.type] || TYPE_ICON.rect} />
                  <span>{el.name}</span>
                </button>
              )}
              <button type="button" className="fx-layer-btn" title={el.hidden ? '보이기' : '숨기기'} aria-label={el.hidden ? '보이기' : '숨기기'} onClick={() => editEl(el.id, { hidden: !el.hidden })}>
                <Svg d={el.hidden ? 'M3 3l18 18M10.6 6.1A9.8 9.8 0 0 1 12 6c5 0 8.5 4.5 9.5 6a16 16 0 0 1-2.6 3.2M6.6 7.6A15.6 15.6 0 0 0 2.5 12c1 1.5 4.5 6 9.5 6a9 9 0 0 0 4.4-1.1' : 'M2.5 12c1-1.5 4.5-6 9.5-6s8.5 4.5 9.5 6c-1 1.5-4.5 6-9.5 6s-8.5-4.5-9.5-6ZM12 9.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5Z'} />
              </button>
              <button type="button" className="fx-layer-btn" title={el.locked ? '잠금 풀기' : '잠그기'} aria-label={el.locked ? '잠금 풀기' : '잠그기'} onClick={() => editEl(el.id, { locked: !el.locked })}>
                <Svg d={el.locked ? 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3' : 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 6.8-1.2'} />
              </button>
            </li>
          )
        })}
      </ul>
      {doc.els.length > 1 && <p className="fx-tip">끌어서 순서를 바꿔요(위일수록 앞). 이름은 두 번 눌러 바꿔요. 보라 줄은 같은 그룹이에요.</p>}
    </div>
  )
}
