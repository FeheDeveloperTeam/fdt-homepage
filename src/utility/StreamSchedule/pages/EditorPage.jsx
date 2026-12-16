import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Seo from '../../../components/Seo/Seo'
import { SEO_DATA } from '../../../seoData'
import { SIZES, buildView, loadState, newId, sizeOf } from '../scheduleData'
import { getTemplate } from '../templates/registry'
import { downloadBlob, renderPng } from '../exportImage'
import { ensureFonts } from '../fonts'
import { SCHEDULE_PATH } from '../scheduleMeta'
import Canvas from '../editor/Canvas'
import Inspector from '../editor/Inspector'
import { Layers, Toolbox } from '../editor/Panels'
import { LoginButton, PremiumModal } from '../editor/Premium'
import { passLabel, useAccount } from '../editor/account'
import { EDITOR_FONTS, PRESETS, docFontKeys, loadDoc, makeElement, presetDoc, resizeDoc, saveDoc } from '../editor/editorDoc'
import '../editor/editor.css'

const HISTORY_MAX = 80
const EDITOR_SEO_PATH = `${SCHEDULE_PATH}/editor`
const isTyping = (el) => el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)

// 프리미엄 편집기: 피그마처럼 요소를 자유롭게 놓고 꾸미는 캔버스. 누구나 써 볼 수 있고, PNG 저장은 이용권이 있어야 한다.
export default function EditorPage() {
  const account = useAccount()
  const [state] = useState(loadState) // 메이커에 적은 일정(읽기만)
  const view = useMemo(() => buildView(state), [state])
  const [doc, setDocState] = useState(null)
  const [loaded, setLoaded] = useState(false)
  const [starting, setStarting] = useState(false)
  const [selected, setSelected] = useState([])
  const [editingId, setEditingId] = useState(null)
  const [zoom, setZoom] = useState(0.4)
  const [fit, setFit] = useState(true)
  const [premiumOpen, setPremiumOpen] = useState(false)
  const [busy, setBusy] = useState('')
  const [message, setMessage] = useState(null)
  const [, setTick] = useState(0) // 실행 취소 버튼 상태를 다시 그리려고
  const docRef = useRef(null)
  const past = useRef([])
  const future = useRef([])
  const lastKey = useRef({ key: null, at: 0 })
  const clipboard = useRef([])
  const areaRef = useRef(null)
  const pageRef = useRef(null)

  docRef.current = doc

  // 처음: 브라우저에 남은 작업을 불러오고, 없으면 시작 구성을 고르게 한다.
  useEffect(() => {
    ensureFonts(EDITOR_FONTS.map((f) => f.key))
    loadDoc().then((saved) => {
      if (saved) setDocState(saved)
      else setStarting(true)
      setLoaded(true)
    })
  }, [])

  // 바뀌면 잠시 뒤 저장(IndexedDB)
  useEffect(() => {
    if (!doc) return undefined
    const t = setTimeout(() => saveDoc(doc), 500)
    return () => clearTimeout(t)
  }, [doc])

  // ── 실행 취소 기록 ── key가 같은 연속 변경(슬라이더 끌기 등)은 한 번으로 묶는다.
  const checkpoint = useCallback((key = null) => {
    const now = Date.now()
    if (key && lastKey.current.key === key && now - lastKey.current.at < 700) {
      lastKey.current.at = now
      return
    }
    lastKey.current = { key, at: now }
    if (!docRef.current) return
    past.current.push(docRef.current)
    if (past.current.length > HISTORY_MAX) past.current.shift()
    future.current = []
    setTick((n) => n + 1)
  }, [])

  const change = useCallback(
    (updater, commit = true) => {
      if (commit) checkpoint()
      setDocState((d) => (d ? updater(d) : d))
    },
    [checkpoint],
  )

  const undo = useCallback(() => {
    if (!past.current.length) return
    future.current.push(docRef.current)
    const prev = past.current.pop()
    setDocState(prev)
    setSelected((ids) => ids.filter((id) => prev.els.some((el) => el.id === id)))
    lastKey.current = { key: null, at: 0 }
    setTick((n) => n + 1)
  }, [])

  const redo = useCallback(() => {
    if (!future.current.length) return
    past.current.push(docRef.current)
    const next = future.current.pop()
    setDocState(next)
    setSelected((ids) => ids.filter((id) => next.els.some((el) => el.id === id)))
    lastKey.current = { key: null, at: 0 }
    setTick((n) => n + 1)
  }, [])

  // ── 화면에 맞춰 보기 ──
  const fitZoom = useCallback(() => {
    const area = areaRef.current
    if (!area || !docRef.current) return
    const { w, h } = sizeOf(docRef.current.size)
    const z = Math.min((area.clientWidth - 64) / w, (area.clientHeight - 64) / h)
    setZoom(Math.max(0.08, Math.min(2, z)))
  }, [])

  useEffect(() => {
    if (!fit) return undefined
    fitZoom()
    const ro = new ResizeObserver(fitZoom)
    if (areaRef.current) ro.observe(areaRef.current)
    return () => ro.disconnect()
  }, [fit, fitZoom, doc?.size, loaded])

  const zoomBy = (k) => {
    setFit(false)
    setZoom((z) => Math.max(0.08, Math.min(3, Math.round(z * k * 100) / 100)))
  }

  // ── 요소 다루기 ──
  const selEls = doc ? doc.els.filter((el) => selected.includes(el.id)) : []

  const editEl = useCallback(
    (id, patch, key) => {
      checkpoint(key ? `${id}:${key}` : null)
      setDocState((d) => ({ ...d, els: d.els.map((el) => (el.id === id ? { ...el, ...patch } : el)) }))
    },
    [checkpoint],
  )

  const editDoc = useCallback(
    (updater, key) => {
      checkpoint(key)
      setDocState((d) => updater(d))
    },
    [checkpoint],
  )

  const add = (type, extra = {}) => {
    let el
    if (type === 'char') {
      const { w: W, h: H } = sizeOf(doc.size)
      const h = Math.round(H * 0.85)
      el = { ...makeElement('image', doc.size), src: state.char, name: '자캐', x: Math.round(W * 0.62), y: H - h, w: Math.round(h * 0.55), h }
    } else {
      el = makeElement(type, doc.size, extra)
      if (type === 'template') el.templateId = state.templateId
      if (type === 'image' && extra.src) el.name = '그림'
    }
    change((d) => ({ ...d, els: [...d.els, el] }))
    setSelected([el.id])
  }

  const remove = () => {
    if (!selected.length) return
    change((d) => ({ ...d, els: d.els.filter((el) => !selected.includes(el.id) || el.locked) }))
    setSelected([])
  }

  const cloneEls = (els, offset = 24) => els.map((el) => ({ ...el, id: newId(), x: el.x + offset, y: el.y + offset, locked: false }))

  const duplicate = () => {
    if (!selEls.length) return
    const copies = cloneEls(selEls)
    change((d) => ({ ...d, els: [...d.els, ...copies] }))
    setSelected(copies.map((el) => el.id))
  }

  const align = (key) => {
    const els = selEls.filter((el) => !el.locked)
    if (!els.length) return
    const { w: W, h: H } = sizeOf(doc.size)
    const box =
      els.length > 1
        ? {
            x0: Math.min(...els.map((e) => e.x)),
            y0: Math.min(...els.map((e) => e.y)),
            x1: Math.max(...els.map((e) => e.x + e.w)),
            y1: Math.max(...els.map((e) => e.y + e.h)),
          }
        : { x0: 0, y0: 0, x1: W, y1: H }
    const pos = (el) => {
      if (key === 'left') return { x: box.x0 }
      if (key === 'right') return { x: box.x1 - el.w }
      if (key === 'hcenter') return { x: Math.round((box.x0 + box.x1 - el.w) / 2) }
      if (key === 'top') return { y: box.y0 }
      if (key === 'bottom') return { y: box.y1 - el.h }
      return { y: Math.round((box.y0 + box.y1 - el.h) / 2) }
    }
    const ids = els.map((el) => el.id)
    change((d) => ({ ...d, els: d.els.map((el) => (ids.includes(el.id) ? { ...el, ...pos(el) } : el)) }))
  }

  const distribute = (axis) => {
    const els = selEls.filter((el) => !el.locked)
    if (els.length < 3) return
    const p = axis === 'x' ? 'x' : 'y'
    const s = axis === 'x' ? 'w' : 'h'
    const sorted = [...els].sort((a, b) => a[p] - b[p])
    const start = sorted[0][p]
    const end = sorted.at(-1)[p] + sorted.at(-1)[s]
    const gap = (end - start - sorted.reduce((n, el) => n + el[s], 0)) / (sorted.length - 1)
    const next = new Map()
    let cur = start
    for (const el of sorted) {
      next.set(el.id, Math.round(cur))
      cur += el[s] + gap
    }
    change((d) => ({ ...d, els: d.els.map((el) => (next.has(el.id) ? { ...el, [p]: next.get(el.id) } : el)) }))
  }

  // 순서: 배열 뒤쪽일수록 앞에 그려진다.
  const reorder = (dir) => {
    if (!selected.length) return
    change((d) => {
      const els = [...d.els]
      const picked = els.filter((el) => selected.includes(el.id))
      const rest = els.filter((el) => !selected.includes(el.id))
      if (dir === 'front') return { ...d, els: [...rest, ...picked] }
      if (dir === 'back') return { ...d, els: [...picked, ...rest] }
      const step = dir === 'forward' ? 1 : -1
      const order = step > 0 ? [...els.keys()].reverse() : [...els.keys()]
      for (const i of order) {
        if (!selected.includes(els[i].id)) continue
        const j = i + step
        if (j < 0 || j >= els.length || selected.includes(els[j].id)) continue
        ;[els[i], els[j]] = [els[j], els[i]]
      }
      return { ...d, els }
    })
  }

  // 레이어 목록에서 끌어 놓기: dragId를 targetId 자리로
  const moveLayer = (dragId, targetId) => {
    change((d) => {
      const els = d.els.filter((el) => el.id !== dragId)
      const dragged = d.els.find((el) => el.id === dragId)
      const ti = els.findIndex((el) => el.id === targetId)
      const from = d.els.findIndex((el) => el.id === dragId)
      const to = d.els.findIndex((el) => el.id === targetId)
      els.splice(from < to ? ti + 1 : ti, 0, dragged)
      return { ...d, els }
    })
  }

  const actions = { align, distribute, duplicate, remove }

  // ── 단축키 ──
  useEffect(() => {
    const onKey = (e) => {
      if (!docRef.current || starting || premiumOpen) return
      if (isTyping(document.activeElement)) return
      const mod = e.ctrlKey || e.metaKey
      const k = e.key.toLowerCase()
      if (mod && k === 'z') {
        e.preventDefault()
        if (e.shiftKey) redo()
        else undo()
      } else if (mod && k === 'y') {
        e.preventDefault()
        redo()
      } else if (mod && k === 'd') {
        e.preventDefault()
        duplicate()
      } else if (mod && k === 'c') {
        if (selEls.length) clipboard.current = selEls.map((el) => ({ ...el }))
      } else if (mod && k === 'v') {
        if (!clipboard.current.length) return
        e.preventDefault()
        const copies = cloneEls(clipboard.current, 30)
        clipboard.current = copies
        change((d) => ({ ...d, els: [...d.els, ...copies] }))
        setSelected(copies.map((el) => el.id))
      } else if (mod && k === 'a') {
        e.preventDefault()
        setSelected(docRef.current.els.filter((el) => !el.locked && !el.hidden).map((el) => el.id))
      } else if (mod && (e.key === ']' || e.key === '[')) {
        e.preventDefault()
        reorder(e.key === ']' ? (e.shiftKey ? 'front' : 'forward') : e.shiftKey ? 'back' : 'backward')
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selected.length) {
          e.preventDefault()
          remove()
        }
      } else if (e.key === 'Escape') {
        setSelected([])
      } else if (e.key === 'Enter' && selEls.length === 1 && selEls[0].type === 'text' && !selEls[0].locked) {
        e.preventDefault()
        setEditingId(selEls[0].id)
      } else if (e.key.startsWith('Arrow') && selected.length) {
        e.preventDefault()
        const n = e.shiftKey ? 10 : 1
        const dx = e.key === 'ArrowLeft' ? -n : e.key === 'ArrowRight' ? n : 0
        const dy = e.key === 'ArrowUp' ? -n : e.key === 'ArrowDown' ? n : 0
        checkpoint('nudge')
        setDocState((d) => ({ ...d, els: d.els.map((el) => (selected.includes(el.id) && !el.locked ? { ...el, x: el.x + dx, y: el.y + dy } : el)) }))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  // ── 시작·크기 ──
  const start = (presetId, size) => {
    if (doc) checkpoint()
    setDocState(presetDoc(presetId, size, state))
    setSelected([])
    setStarting(false)
    setFit(true)
  }

  const changeSize = (size) => {
    if (!doc || size === doc.size) return
    change((d) => resizeDoc(d, size))
    setFit(true)
  }

  // ── 저장(PNG) ── 저장하는 동안만 자리 표시(빈 그림 칸)를 숨긴다.
  const withExporting = async (run) => {
    const page = pageRef.current
    page.classList.add('is-exporting')
    try {
      return await run()
    } finally {
      page.classList.remove('is-exporting')
    }
  }

  const exportPng = async (pixelRatio) => {
    if (!account.active) {
      setPremiumOpen(true)
      return
    }
    setBusy(pixelRatio === 2 ? 'hq' : 'png')
    setMessage(null)
    setEditingId(null)
    try {
      const { w, h } = sizeOf(doc.size)
      const fontKeys = docFontKeys(doc, (id) => getTemplate(id).fonts)
      const blob = await withExporting(() => renderPng(pageRef.current, { width: w, height: h, pixelRatio, fontKeys }))
      downloadBlob(blob, `방송일정표-편집기-${doc.size}${pixelRatio === 2 ? '@2x' : ''}.png`)
      setMessage({ type: 'ok', text: 'PNG로 저장했어요.' })
    } catch (err) {
      setMessage({ type: 'error', text: err.message || '저장하지 못했어요.' })
    } finally {
      setBusy('')
    }
  }

  // 개발 서버 전용: 이용권 없이 저장 결과를 확인하는 점검용 함수(배포 빌드에서는 빠진다)
  useEffect(() => {
    if (!import.meta.env.DEV || !doc) return undefined
    window.__fxExport = async () => {
      const { w, h } = sizeOf(doc.size)
      const blob = await withExporting(() => renderPng(pageRef.current, { width: w, height: h, pixelRatio: 1, fontKeys: docFontKeys(doc, (id) => getTemplate(id).fonts) }))
      return new Promise((resolve) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result)
        reader.readAsDataURL(blob)
      })
    }
    return () => {
      delete window.__fxExport
    }
  }, [doc])

  const userName = account.user?.global_name || account.user?.username

  return (
    <div className="fx-page-wrap">
      <Seo {...SEO_DATA[EDITOR_SEO_PATH]} path={EDITOR_SEO_PATH} />
      <div className="fx-topbar">
        <Link className="fx-back" to={SCHEDULE_PATH}>
          ← 메이커
        </Link>
        <h1 className="fx-brand">
          <span className="fx-gem" aria-hidden="true">
            💎
          </span>
          프리미엄 편집기
        </h1>
        {doc && (
          <div className="fx-seg fx-seg--top" role="radiogroup" aria-label="캔버스 크기">
            {SIZES.map((s) => (
              <button key={s.id} type="button" role="radio" aria-checked={doc.size === s.id} className={doc.size === s.id ? 'is-on' : ''} onClick={() => changeSize(s.id)} title={`${s.w}×${s.h}`}>
                {s.label}
              </button>
            ))}
          </div>
        )}
        <div className="fx-top-group">
          <button type="button" className="fx-iconbtn" onClick={undo} disabled={!past.current.length} title="실행 취소 (Ctrl+Z)" aria-label="실행 취소">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M9 7 4 12l5 5M4 12h11a5 5 0 0 1 0 10h-2" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button type="button" className="fx-iconbtn" onClick={redo} disabled={!future.current.length} title="다시 실행 (Ctrl+Shift+Z)" aria-label="다시 실행">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m15 7 5 5-5 5M20 12H9a5 5 0 0 0 0 10h2" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <span className="fx-sep" />
          <button type="button" className="fx-iconbtn" onClick={() => zoomBy(1 / 1.2)} title="작게 보기" aria-label="작게 보기">
            −
          </button>
          <button type="button" className={`fx-zoom${fit ? ' is-on' : ''}`} onClick={() => setFit(true)} title="화면에 맞추기">
            {Math.round(zoom * 100)}%
          </button>
          <button type="button" className="fx-iconbtn" onClick={() => zoomBy(1.2)} title="크게 보기" aria-label="크게 보기">
            +
          </button>
          <span className="fx-sep" />
          <button type="button" className="fx-btn fx-btn--soft" onClick={() => setStarting(true)}>
            새로 시작
          </button>
        </div>
        <div className="fx-top-right">
          <button type="button" className={`fx-pass${account.active ? ' is-active' : ''}`} onClick={() => setPremiumOpen(true)}>
            {account.loading ? '확인 중…' : account.active ? `💎 ${passLabel(account.pass)}` : '💎 이용권 문의'}
          </button>
          <button type="button" className="fx-btn fx-btn--soft" onClick={() => exportPng(2)} disabled={!doc || Boolean(busy)}>
            {busy === 'hq' ? '만드는 중…' : '2배 고화질'}
          </button>
          <button type="button" className="fx-btn fx-btn--primary" onClick={() => exportPng(1)} disabled={!doc || Boolean(busy)}>
            {!account.active && !account.loading && <span aria-hidden="true">🔒 </span>}
            {busy === 'png' ? '만드는 중…' : 'PNG 저장'}
          </button>
        </div>
      </div>

      {!account.loading && !account.active && (
        <button type="button" className="fx-trial" onClick={() => setPremiumOpen(true)}>
          <span className="fx-trial-shine" aria-hidden="true" />
          <b>체험 중</b> 편집은 마음껏 해 보세요. PNG로 저장하려면 <strong>💎 프리미엄 이용권</strong>이 필요해요 — 서포트 서버 또는 <strong>help@fehe.dev</strong>로 문의
          <em>자세히 →</em>
        </button>
      )}
      {message && <p className={`fx-msg is-${message.type}`}>{message.text}</p>}

      <div className="fx-body">
        <aside className="fx-left">
          {doc && <Toolbox add={add} hasChar={Boolean(state.char)} />}
          {doc && <Layers doc={doc} selected={selected} setSelected={setSelected} editEl={(id, patch) => editEl(id, patch)} move={moveLayer} />}
        </aside>

        <div
          className="fx-area"
          ref={areaRef}
          onWheel={(e) => {
            if (!e.ctrlKey && !e.metaKey) return
            e.preventDefault()
            zoomBy(e.deltaY < 0 ? 1.1 : 1 / 1.1)
          }}
          onPointerDown={(e) => {
            if (e.target === e.currentTarget) {
              setSelected([])
              setEditingId(null)
            }
          }}
        >
          {!loaded && <p className="fx-loading">불러오는 중…</p>}
          {doc && (
            <Canvas
              doc={doc}
              state={state}
              view={view}
              zoom={zoom}
              selected={selected}
              setSelected={setSelected}
              change={change}
              checkpoint={checkpoint}
              editingId={editingId}
              setEditingId={setEditingId}
              pageRef={pageRef}
            />
          )}
        </div>

        <aside className="fx-right">
          {doc && <Inspector doc={doc} selEls={selEls} edit={editEl} editDoc={editDoc} actions={actions} state={state} />}
          {doc && (
            <details className="fx-keys">
              <summary>단축키</summary>
              <ul>
                <li><kbd>Ctrl</kbd>+<kbd>Z</kbd> 실행 취소 · <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>Z</kbd> 다시</li>
                <li><kbd>Ctrl</kbd>+<kbd>D</kbd> 복제 · <kbd>Ctrl</kbd>+<kbd>C</kbd>/<kbd>V</kbd> 복사·붙여넣기</li>
                <li><kbd>Delete</kbd> 삭제 · 방향키 1px (<kbd>Shift</kbd> 10px)</li>
                <li><kbd>Ctrl</kbd>+<kbd>]</kbd>/<kbd>[</kbd> 앞으로·뒤로 (<kbd>Shift</kbd> 맨 앞·뒤)</li>
                <li>끌 때 <kbd>Shift</kbd> 한 방향 · <kbd>Alt</kbd> 맞춤선 끄기</li>
                <li><kbd>Ctrl</kbd>+휠 확대·축소 · 글자 두 번 눌러 고치기</li>
              </ul>
            </details>
          )}
        </aside>
      </div>
      <p className="fx-mobile-note">편집기는 마우스가 있는 PC 화면에서 쓰기 가장 좋아요.</p>

      {starting && (
        <StartDialog
          canClose={Boolean(doc)}
          onClose={() => setStarting(false)}
          onPick={start}
          initialSize={doc?.size || state.size}
          userName={userName}
          account={account}
        />
      )}
      {premiumOpen && <PremiumModal account={account} onClose={() => setPremiumOpen(false)} />}
    </div>
  )
}

function StartDialog({ canClose, onClose, onPick, initialSize, account, userName }) {
  const [size, setSize] = useState(initialSize)
  return (
    <div className="fx-start-back" onClick={canClose ? onClose : undefined}>
      <div className="fx-start" onClick={(e) => e.stopPropagation()}>
        <p className="fx-start-kicker">💎 PREMIUM EDITOR</p>
        <h2>무엇으로 시작할까요?</h2>
        <p className="fx-start-lead">일정·이름·채널은 메이커에 적은 내용이 그대로 들어와요. {canClose && '새로 시작하면 지금 작업은 실행 취소로 되돌릴 수 있어요.'}</p>
        <div className="fx-seg" role="radiogroup" aria-label="캔버스 크기">
          {SIZES.map((s) => (
            <button key={s.id} type="button" role="radio" aria-checked={size === s.id} className={size === s.id ? 'is-on' : ''} onClick={() => setSize(s.id)}>
              {s.label} <small>{s.w}×{s.h}</small>
            </button>
          ))}
        </div>
        <div className="fx-start-grid">
          {PRESETS.map((p) => (
            <button key={p.id} type="button" className={`fx-start-card is-${p.id}`} onClick={() => onPick(p.id, size)}>
              <i aria-hidden="true" />
              <strong>{p.label}</strong>
              <small>{p.desc}</small>
            </button>
          ))}
        </div>
        <div className="fx-start-foot">
          {account.loading ? null : account.active ? (
            <span className="fx-pass is-active">💎 {userName} 님 · {passLabel(account.pass)}</span>
          ) : account.user ? (
            <span>체험으로 써 볼 수 있어요. 저장은 이용권이 있어야 해요.</span>
          ) : (
            <>
              <span>이용권이 있다면 로그인해 주세요.</span>
              <LoginButton />
            </>
          )}
          {canClose && (
            <button type="button" className="fx-btn fx-btn--soft" onClick={onClose}>
              닫기
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
