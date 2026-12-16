import { useRef, useState } from 'react'
import { readImageFile } from '../scheduleData'

// 왼쪽: 넣기 도구 + 레이어 목록

const Svg = ({ d, fill = false }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={d} fill={fill ? 'currentColor' : 'none'} stroke={fill ? 'none' : 'currentColor'} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

const TYPE_ICON = {
  text: 'M5 5h14M12 5v14M9 19h6',
  rect: 'M4 6h16v12H4z',
  ellipse: 'M12 5c4.4 0 8 3.1 8 7s-3.6 7-8 7-8-3.1-8-7 3.6-7 8-7Z',
  icon: 'm12 3 2.6 5.6 6 .7-4.5 4.2 1.2 6L12 16.6 6.7 19.5l1.2-6L3.4 9.3l6-.7Z',
  image: 'M4 5h16v14H4zM4 15l4.5-4.5 4 4 2.5-2.5L20 17M15.5 9.5h.01',
  schedule: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5M8 14h3M8 17h6',
  template: 'M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z',
  char: 'M12 4a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7ZM5 20c.6-4 3.4-6.5 7-6.5s6.4 2.5 7 6.5',
}

export function Toolbox({ add, hasChar }) {
  const fileRef = useRef(null)
  const [error, setError] = useState('')
  const tools = [
    ['text', '글자'],
    ['rect', '사각형'],
    ['ellipse', '원'],
    ['icon', '스티커'],
    ['schedule', '주간 일정'],
    ['template', '템플릿 그림'],
  ]
  return (
    <div className="fx-tools">
      <p className="fx-panel-title">넣기</p>
      <div className="fx-tool-grid">
        {tools.map(([type, label]) => (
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
          title={hasChar ? '메이커 「정보」 탭에 넣은 자캐를 가져와요' : '자캐 그림을 올려요'}
        >
          <Svg d={TYPE_ICON.char} />
          <span>자캐</span>
        </button>
      </div>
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
            add('image', { src: await readImageFile(file, 1800, 0.9, { trim: true }) })
          } catch (err) {
            setError(err.message)
          }
        }}
      />
      {error && <p className="fx-error">{error}</p>}
    </div>
  )
}

export function Layers({ doc, selected, setSelected, editEl, move }) {
  const list = [...doc.els].reverse() // 위에 그려지는 것이 목록 위
  const [dragId, setDragId] = useState(null)
  return (
    <div className="fx-layers">
      <p className="fx-panel-title">
        레이어 <em>{doc.els.length}</em>
      </p>
      {!list.length && <p className="fx-tip">아직 아무것도 없어요. 위에서 넣어 보세요.</p>}
      <ul>
        {list.map((el) => (
          <li
            key={el.id}
            className={`${selected.includes(el.id) ? 'is-on' : ''}${el.hidden ? ' is-hidden' : ''}${dragId === el.id ? ' is-drag' : ''}`}
            draggable
            onDragStart={() => setDragId(el.id)}
            onDragEnd={() => setDragId(null)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => {
              if (dragId && dragId !== el.id) move(dragId, el.id)
              setDragId(null)
            }}
          >
            <button
              type="button"
              className="fx-layer-name"
              onClick={(e) =>
                setSelected(e.shiftKey ? (selected.includes(el.id) ? selected.filter((id) => id !== el.id) : [...selected, el.id]) : [el.id])
              }
            >
              <Svg d={TYPE_ICON[el.type] || TYPE_ICON.rect} />
              <span>{el.name}</span>
            </button>
            <button type="button" className="fx-layer-btn" title={el.hidden ? '보이기' : '숨기기'} aria-label={el.hidden ? '보이기' : '숨기기'} onClick={() => editEl(el.id, { hidden: !el.hidden })}>
              <Svg d={el.hidden ? 'M3 3l18 18M10.6 6.1A9.8 9.8 0 0 1 12 6c5 0 8.5 4.5 9.5 6a16 16 0 0 1-2.6 3.2M6.6 7.6A15.6 15.6 0 0 0 2.5 12c1 1.5 4.5 6 9.5 6a9 9 0 0 0 4.4-1.1' : 'M2.5 12c1-1.5 4.5-6 9.5-6s8.5 4.5 9.5 6c-1 1.5-4.5 6-9.5 6s-8.5-4.5-9.5-6ZM12 9.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5Z'} />
            </button>
            <button type="button" className="fx-layer-btn" title={el.locked ? '잠금 풀기' : '잠그기'} aria-label={el.locked ? '잠금 풀기' : '잠그기'} onClick={() => editEl(el.id, { locked: !el.locked })}>
              <Svg d={el.locked ? 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3' : 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 6.8-1.2'} />
            </button>
          </li>
        ))}
      </ul>
      {doc.els.length > 1 && <p className="fx-tip">끌어서 순서를 바꿔요. 위에 있을수록 앞에 보여요.</p>}
    </div>
  )
}
