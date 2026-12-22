import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { SIZES, buildView, newId, readImageFile, sizeOf } from '../scheduleData'
import { useScheduleState } from '../useScheduleState'
import InfoPanel from '../components/InfoPanel'
import SchedulePanel from '../components/SchedulePanel'
import { getTemplate } from '../templates/registry'
import { copyImage, downloadBlob, renderPng } from '../exportImage'
import { ensureFonts } from '../fonts'
import { MAKER_PATH } from '../account'
import Tour from '../components/Tour'
import { EDITOR_TOUR_KEY, tourSeen } from '../tourStore'
import Canvas from './Canvas'
import Inspector from './Inspector'
import { Layers, ToolRail, Toolbox } from './Panels'
import { EDITOR_FONTS, PRESETS, aabb, docFontKeys, docFromFile, docToFile, loadDoc, makeElement, presetDoc, resizeDoc, saveDoc } from './editorDoc'
import { SHAPE_KINDS } from './shapes'
import { TOOL_KEYS, isTextField, keyOf, ownsKey, withGroups } from './tools'
import './editor.css'

const HISTORY_MAX = 100
const CLIP_MARK = 'fehe-stream-schedule-editor:elements'
// 스타일 복사·붙이기로 옮기는 값(요소에 그 값이 있을 때만 붙인다)
const STYLE_KEYS = ['fill', 'stroke', 'fx', 'adj', 'blend', 'opacity', 'font', 'size', 'weight', 'italic', 'underline', 'strike', 'upper', 'align', 'vAlign', 'lineHeight', 'letterSpacing', 'hl', 'radius', 'cap', 'mask']

const DEFAULT_TOOL_OPTS = {
  fill: '#6a4cff',
  stroke: '#ffffff',
  strokeWidth: 8,
  textColor: '#ffffff',
  shapeKind: 'star',
  lineEnd: 'none',
  penFill: false,
  brushColor: '#ff4fd8',
  brushWidth: 14,
  brushOpacity: 100,
}

const loadImageSize = (src) =>
  new Promise((resolve) => {
    const img = new Image()
    img.onload = () => resolve({ w: img.naturalWidth || 1, h: img.naturalHeight || 1 })
    img.onerror = () => resolve({ w: 1, h: 1 })
    img.src = src
  })

// JPG·WEBP는 PNG를 캔버스에 다시 그려 바꾼다.
async function convertBlob(png, type) {
  if (type === 'image/png') return png
  const bitmap = await createImageBitmap(png)
  const canvas = document.createElement('canvas')
  canvas.width = bitmap.width
  canvas.height = bitmap.height
  const ctx = canvas.getContext('2d')
  if (type === 'image/jpeg') {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
  }
  ctx.drawImage(bitmap, 0, 0)
  // Safari처럼 WEBP를 못 만드는 브라우저는 말없이 PNG를 주므로 형식까지 확인한다.
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b && b.type === type ? resolve(b) : reject(new Error('이 브라우저는 이 형식으로 저장하지 못해요. PNG로 저장해 주세요.'))), type, 0.93))
}

// 고른 요소만 내보낼 때: 효과(그림자·빛·흐림)가 잘리지 않을 만큼 여유를 두고 잘라 낸다.
function exportBox(els, W, H) {
  const boxes = els.map((el) => {
    const b = aabb(el)
    const fx = el.fx
    const pad = Math.ceil(2 + (el.stroke?.width || 0) + fx.blur * 2 + (fx.glow.on ? fx.glow.blur * 2 : 0) + (fx.shadow.on ? fx.shadow.blur * 2 + Math.max(Math.abs(fx.shadow.x), Math.abs(fx.shadow.y)) : 0))
    return { x0: b.x - pad, y0: b.y - pad, x1: b.x + b.w + pad, y1: b.y + b.h + pad }
  })
  const x = Math.max(0, Math.floor(Math.min(...boxes.map((b) => b.x0))))
  const y = Math.max(0, Math.floor(Math.min(...boxes.map((b) => b.y0))))
  const x1 = Math.min(W, Math.ceil(Math.max(...boxes.map((b) => b.x1))))
  const y1 = Math.min(H, Math.ceil(Math.max(...boxes.map((b) => b.y1))))
  return { x, y, w: x1 - x, h: y1 - y }
}
async function cropBlob(png, box, scale) {
  if (box.w < 1 || box.h < 1) throw new Error('고른 요소가 캔버스 밖에 있어요.')
  const bitmap = await createImageBitmap(png)
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(box.w * scale)
  canvas.height = Math.round(box.h * scale)
  canvas.getContext('2d').drawImage(bitmap, -box.x * scale, -box.y * scale)
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('그림을 자르지 못했어요.'))), 'image/png'))
}

const FORMATS = [
  ['png', 'PNG', 'image/png'],
  ['jpg', 'JPG', 'image/jpeg'],
  ['webp', 'WEBP', 'image/webp'],
]

// 프리미엄 편집기 본체. 이용권이 확인된 뒤에만 불러온다(EditorPage가 잠금 화면을 먼저 보여 준다).
// 프리미엄 편집기 사용법 안내(메이커와 같은 Tour 화면). target은 data-tour 값.
const EDITOR_TOUR = [
  {
    title: '프리미엄 편집기에 오신 걸 환영해요',
    body: '템플릿 틀 없이 포토샵처럼 처음부터 일정표를 만드는 곳이에요. 화면 구성을 1분 안에 짚어 드릴게요. 건너뛰어도 「사용법」 버튼으로 언제든 다시 볼 수 있어요.',
  },
  { target: 'ed-tools', title: '① 도구', body: '고르기(V)·손(H)·글자(T)·사각형(R)·원(O)·도형(U)·선(L)·펜(P)·붓(B). 도구를 고르고 캔버스에서 끌면 그려져요. 괄호 안 글자가 단축키예요.' },
  { target: 'ed-insert', title: '② 넣기', body: '글자·도형·스티커, 메이커에 적은 「주간 일정」, 메이커 「템플릿」 그림, 사진·자캐, 나중에 그림을 넣을 「빈 자리」를 한 번에 올려요.' },
  { target: 'ed-layers', title: '③ 레이어', body: '올린 것들이 위에서부터 쌓인 순서대로 보여요. 끌어서 순서를 바꾸고, 숨기기·잠그기·이름 바꾸기를 할 수 있어요.' },
  { target: 'ed-canvas', title: '④ 캔버스', body: '요소를 눌러 고르고 끌어 옮겨요. 빈 곳을 끌면 여러 개, Alt+끌기는 복제, Shift는 비율 고정, 오른쪽 클릭은 메뉴예요. 그림 파일을 끌어 놓거나 붙여 넣어도 돼요. Ctrl+휠로 확대해요.' },
  { target: 'ed-inspector', title: '⑤ 속성', body: '고른 요소의 색(단색·그라데이션)·글꼴·크기·회전·그림자·빛 번짐·흐림·보정·혼합 모드를 바꿔요. 아무것도 고르지 않으면 배경 색과 배경 사진을 바꿀 수 있어요.' },
  { target: 'ed-size', title: '⑥ 크기', body: '가로 16:9 · 정사각 · 세로 4:5 · 스토리 9:16 중에서 골라요. 크기를 바꾸면 올려 둔 것들도 비율에 맞춰 옮겨져요.' },
  { target: 'ed-info', title: '⑦ 일정 내용', body: '메이커에 적은 일정·이름·채널을 여기서 바로 고칠 수 있어요. 「주간 일정」과 {제목}·{이름} 같은 글자에 바로 반영돼요.' },
  { target: 'ed-file', title: '⑧ 파일', body: '새로 시작하기(시작 구성 고르기), 프로젝트 파일로 저장·불러오기가 있어요. 작업은 이 브라우저에 자동 저장되고, 다른 PC로 옮길 땐 프로젝트 파일을 쓰세요.' },
  { target: 'ed-export', title: '⑨ 내보내기', body: 'PNG·JPG·WEBP로 1~3배 크기, 투명 배경까지 골라 저장해요. 이용권이 있으니 횟수 제한도 워터마크도 없어요.' },
  { target: 'ed-help', title: '다시 보고 싶을 때', body: '이 「사용법」 버튼을 누르면 언제든 이 안내를 다시 볼 수 있어요. 멋진 일정표 만들어 보세요!' },
]

export default function EditorWorkspace() {
  const { state, storageFull, actions: scheduleActions } = useScheduleState() // 메이커와 같은 일정(여기서도 고칠 수 있다)
  const view = useMemo(() => buildView(state), [state])
  const [doc, setDocState] = useState(null)
  const [loaded, setLoaded] = useState(false)
  const [starting, setStarting] = useState(false)
  // 처음 쓰는 사람에게는 시작 구성을 고른 뒤 사용법 안내를 한 번 띄운다(「사용법」 버튼으로 다시 볼 수 있다).
  const [touring, setTouring] = useState(false)
  const [selected, setSelected] = useState([])
  const [editingId, setEditingId] = useState(null)
  const [nodeEditId, setNodeEditId] = useState(null)
  const [zoom, setZoom] = useState(0.4)
  const [fit, setFit] = useState(true)
  const [tool, setTool] = useState('select')
  const [toolOpts, setToolOpts] = useState(DEFAULT_TOOL_OPTS)
  const [grid, setGrid] = useState({ show: false, snap: false, size: 40 })
  const [spaceDown, setSpaceDown] = useState(false)
  const [menu, setMenu] = useState(null) // 오른쪽 클릭 메뉴 {x, y, id}
  const [fileOpen, setFileOpen] = useState(false)
  const [exportOpen, setExportOpen] = useState(false)
  const [message, setMessage] = useState(null)
  const [styleClip, setStyleClip] = useState(null)
  const [saved, setSaved] = useState('saved') // 자동 저장 상태: saving·saved·error
  const [infoOpen, setInfoOpen] = useState(false) // 일정 내용 고치기 칸
  const [, setTick] = useState(0) // 실행 취소 버튼 상태를 다시 그리려고
  const docRef = useRef(null)
  const past = useRef([])
  const future = useRef([])
  const lastKey = useRef({ key: null, at: 0 })
  const clipboard = useRef([])
  const areaRef = useRef(null)
  const pageRef = useRef(null)
  const openRef = useRef(null)
  const panRef = useRef(null)
  const busyRef = useRef(false) // 캔버스에서 끄는 중
  const marqueeRef = useRef(null)
  const savedDoc = useRef(null) // 마지막으로 저장된(또는 불러온) 문서
  const dirtyRef = useRef(false)
  const sizeTrip = useRef({ base: null, last: null })
  const pickRef = useRef(null) // 그림 요소를 두 번 눌렀을 때 여는 파일 고르기
  const pickId = useRef(null)
  const zoomRef = useRef(zoom)
  const anchorRef = useRef(null) // 확대할 때 커서 아래에 그대로 둘 문서 위 점

  docRef.current = doc
  const panning = tool === 'hand' || spaceDown

  // 처음: 브라우저에 남은 작업을 불러오고, 없으면 시작 구성을 고르게 한다.
  useEffect(() => {
    ensureFonts(EDITOR_FONTS.map((f) => f.key))
    loadDoc().then((last) => {
      savedDoc.current = last
      if (last) setDocState(last)
      else setStarting(true)
      setLoaded(true)
    })
  }, [])

  // 처음 쓰는 사람: 작업을 불러오고 시작 구성 창이 닫힌 뒤 사용법 안내를 띄운다.
  const hasDoc = Boolean(doc)
  useEffect(() => {
    if (loaded && hasDoc && !starting && !tourSeen(EDITOR_TOUR_KEY)) setTouring(true)
  }, [loaded, hasDoc, starting])

  // 바뀌면 잠시 뒤 저장(IndexedDB)
  useEffect(() => {
    if (!doc || savedDoc.current === doc) return undefined
    dirtyRef.current = true
    setSaved('saving')
    const t = setTimeout(async () => {
      dirtyRef.current = false
      const ok = await saveDoc(doc)
      if (ok) savedDoc.current = doc
      if (docRef.current === doc) setSaved(ok ? 'saved' : 'error')
    }, 500)
    return () => clearTimeout(t)
  }, [doc])

  // 고치자마자 메이커로 돌아가거나 탭을 닫아도 마지막 변경이 남게 바로 저장한다.
  useEffect(() => {
    const flush = () => {
      if (!dirtyRef.current || !docRef.current) return
      dirtyRef.current = false
      saveDoc(docRef.current)
    }
    const onHide = () => document.visibilityState === 'hidden' && flush()
    // 그림 파일을 캔버스 바깥에 떨어뜨려도 브라우저가 그 파일을 열어 편집기를 떠나지 않게 한다.
    const noDrop = (e) => [...(e.dataTransfer?.types || [])].includes('Files') && e.preventDefault()
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('dragover', noDrop)
    window.addEventListener('drop', noDrop)
    return () => {
      window.removeEventListener('pagehide', flush)
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('dragover', noDrop)
      window.removeEventListener('drop', noDrop)
      flush()
    }
  }, [])

  useEffect(() => {
    if (!message) return undefined
    const t = setTimeout(() => setMessage(null), message.type === 'error' ? 6000 : 3500)
    return () => clearTimeout(t)
  }, [message])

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

  const restore = (next) => {
    setDocState(next)
    setEditingId(null)
    setSelected((ids) => ids.filter((id) => next.els.some((el) => el.id === id)))
    setNodeEditId(null)
    lastKey.current = { key: null, at: 0 }
    setTick((n) => n + 1)
  }
  const undo = () => {
    if (!past.current.length) return
    future.current.push(docRef.current)
    restore(past.current.pop())
  }
  const redo = () => {
    if (!future.current.length) return
    past.current.push(docRef.current)
    restore(future.current.pop())
  }

  // ── 화면에 맞춰 보기 ──
  const fitZoom = useCallback(() => {
    const area = areaRef.current
    if (!area || !docRef.current) return
    const { w, h } = sizeOf(docRef.current.size)
    const z = Math.min((area.clientWidth - 64) / w, (area.clientHeight - 64) / h)
    setZoom(Math.max(0.05, Math.min(2, z)))
  }, [])

  useEffect(() => {
    if (!fit) return undefined
    fitZoom()
    const ro = new ResizeObserver(fitZoom)
    if (areaRef.current) ro.observe(areaRef.current)
    return () => ro.disconnect()
  }, [fit, fitZoom, doc?.size, loaded])

  // 확대·축소: 커서(없으면 화면 한가운데) 아래에 있던 곳이 그 자리에 그대로 있게 한다.
  zoomRef.current = zoom
  const zoomBy = useCallback((k, cx, cy) => {
    const area = areaRef.current
    const stage = area?.querySelector('.fx-stage')
    if (!stage) return
    const z0 = anchorRef.current?.z ?? zoomRef.current
    const z = Math.max(0.05, Math.min(8, Math.round(z0 * k * 1000) / 1000))
    if (z === z0) return
    const a = area.getBoundingClientRect()
    const s = stage.getBoundingClientRect()
    const px = cx ?? a.left + area.clientWidth / 2
    const py = cy ?? a.top + area.clientHeight / 2
    const at = anchorRef.current ?? { x: (px - s.left) / zoomRef.current, y: (py - s.top) / zoomRef.current }
    anchorRef.current = { ...at, px, py, z }
    setFit(false)
    setZoom(z)
  }, [])
  useLayoutEffect(() => {
    const a = anchorRef.current
    anchorRef.current = null
    const area = areaRef.current
    const stage = area?.querySelector('.fx-stage')
    if (!a || !stage) return
    const s = stage.getBoundingClientRect()
    area.scrollLeft += s.left + a.x * zoom - a.px
    area.scrollTop += s.top + a.y * zoom - a.py
  }, [zoom])

  // Ctrl+휠은 React의 onWheel로 받으면 막을 수 없어(passive) 브라우저 화면까지 같이 커진다. 직접 붙인다.
  useEffect(() => {
    const area = areaRef.current
    const onWheel = (e) => {
      if (!e.ctrlKey && !e.metaKey) return
      e.preventDefault()
      zoomBy(Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) / 400), e.clientX, e.clientY)
    }
    area.addEventListener('wheel', onWheel, { passive: false })
    return () => area.removeEventListener('wheel', onWheel)
  }, [zoomBy])

  // ── 요소 다루기 ──
  const selEls = doc ? doc.els.filter((el) => selected.includes(el.id)) : []
  const say = (text, type = 'ok') => setMessage({ type, text })

  const editEl = useCallback(
    (id, patch, key) => {
      const cur = docRef.current?.els.find((el) => el.id === id)
      if (!cur || Object.entries(patch).every(([k, v]) => cur[k] === v)) return // 바뀐 게 없으면 기록하지 않는다
      checkpoint(key ? `${id}:${key}` : null)
      setDocState((d) => ({ ...d, els: d.els.map((el) => (el.id === id ? { ...el, ...patch } : el)) }))
    },
    [checkpoint],
  )

  const editMany = (patch, key) => {
    checkpoint(key ? `many:${key}` : null)
    setDocState((d) => ({ ...d, els: d.els.map((el) => (selected.includes(el.id) && !el.locked ? { ...el, ...patch } : el)) }))
  }

  const editDoc = useCallback(
    (updater, key) => {
      checkpoint(key)
      setDocState((d) => updater(d))
    },
    [checkpoint],
  )

  const insert = (els) => {
    change((d) => ({ ...d, els: [...d.els, ...els] }))
    setSelected(els.map((el) => el.id))
    setTool('select')
  }

  // 그림 넣기: 원래 비율 그대로, big이면 버튜버처럼 크게 오른쪽 아래에, at이 있으면 그 자리에
  const addImage = async (src, { name = '그림', big = false, at = null } = {}) => {
    const d = docRef.current
    if (!d) return
    const { w: W, h: H } = sizeOf(d.size)
    const { w: iw, h: ih } = await loadImageSize(src)
    const ratio = iw / ih
    let w
    let h
    if (big) {
      h = Math.round(H * 0.94)
      w = Math.round(h * ratio)
      if (w > W * 0.6) {
        w = Math.round(W * 0.6)
        h = Math.round(w / ratio)
      }
    } else {
      const k = Math.min((W * 0.6) / iw, (H * 0.6) / ih, 1)
      w = Math.max(20, Math.round(iw * k))
      h = Math.max(20, Math.round(ih * k))
    }
    const x = big ? Math.round(W - w - W * 0.02) : at ? Math.round(at.x - w / 2) : Math.round((W - w) / 2)
    const y = big ? H - h : at ? Math.round(at.y - h / 2) : Math.round((H - h) / 2)
    insert([{ ...makeElement('image', d.size), src, name, x, y, w, h }])
  }

  const add = (type, extra = {}) => {
    if (type === 'char') {
      addImage(state.char, { name: '자캐', big: true })
      return
    }
    if (type === 'image' && extra.src) {
      addImage(extra.src)
      return
    }
    const el = makeElement(type, doc.size, extra)
    if (type === 'template') el.templateId = state.templateId
    insert([el])
  }

  const remove = () => {
    if (!selEls.length) return
    if (selEls.every((el) => el.locked)) {
      say('잠긴 요소예요. 잠금을 풀고(Ctrl+Shift+L) 지워 주세요.', 'error')
      return
    }
    change((d) => ({ ...d, els: d.els.filter((el) => !selected.includes(el.id) || el.locked) }))
    setSelected([])
    setNodeEditId(null)
  }

  // 복사본: 새 id, 그룹도 새 그룹으로
  const cloneEls = (els, offset = 24) => {
    const groups = new Map()
    return els.map((el) => {
      let groupId = null
      if (el.groupId) {
        if (!groups.has(el.groupId)) groups.set(el.groupId, newId())
        groupId = groups.get(el.groupId)
      }
      return { ...structuredClone(el), id: newId(), x: el.x + offset, y: el.y + offset, locked: false, groupId }
    })
  }

  const duplicate = () => {
    if (!selEls.length) return
    insert(cloneEls(selEls))
  }

  const copy = () => {
    if (selEls.length) clipboard.current = selEls.map((el) => structuredClone(el))
  }

  // 오른쪽 메뉴의 복사도 시스템 클립보드에 표시를 남긴다(Ctrl+V가 예전에 복사한 글을 붙이지 않게).
  const markClipboard = () => navigator.clipboard?.writeText?.(CLIP_MARK).catch(() => {})

  const pasteEls = () => {
    if (!clipboard.current.length) return
    const copies = cloneEls(clipboard.current, 30)
    clipboard.current = copies
    insert(copies)
  }

  const align = (key) => {
    const els = selEls.filter((el) => !el.locked)
    if (!els.length) return
    const { w: W, h: H } = sizeOf(doc.size)
    const box =
      els.length > 1
        ? {
            x0: Math.min(...els.map((e) => aabb(e).x)),
            y0: Math.min(...els.map((e) => aabb(e).y)),
            x1: Math.max(...els.map((e) => aabb(e).x + aabb(e).w)),
            y1: Math.max(...els.map((e) => aabb(e).y + aabb(e).h)),
          }
        : { x0: 0, y0: 0, x1: W, y1: H }
    // 돌아간 요소는 눈에 보이는 바깥 상자로 맞춘다.
    const pos = (el) => {
      const b = aabb(el)
      if (key === 'left') return { x: Math.round(box.x0 + el.x - b.x) }
      if (key === 'right') return { x: Math.round(box.x1 - b.w + el.x - b.x) }
      if (key === 'hcenter') return { x: Math.round((box.x0 + box.x1 - el.w) / 2) }
      if (key === 'top') return { y: Math.round(box.y0 + el.y - b.y) }
      if (key === 'bottom') return { y: Math.round(box.y1 - b.h + el.y - b.y) }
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
    const sorted = els.map((el) => ({ el, b: aabb(el) })).sort((a, b) => a.b[p] - b.b[p])
    const start = sorted[0].b[p]
    const end = sorted.at(-1).b[p] + sorted.at(-1).b[s]
    const gap = (end - start - sorted.reduce((n, { b }) => n + b[s], 0)) / (sorted.length - 1)
    const next = new Map()
    let cur = start
    for (const { el, b } of sorted) {
      next.set(el.id, Math.round(cur + el[p] - b[p]))
      cur += b[s] + gap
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

  // 그룹: 고른 것을 한 묶음으로(가장 위 요소 자리에 모은다)
  const group = () => {
    const ids = selEls.filter((el) => !el.locked).map((el) => el.id)
    if (ids.length < 2) return
    const gid = newId()
    change((d) => {
      const picked = d.els.filter((el) => ids.includes(el.id)).map((el) => ({ ...el, groupId: gid }))
      const top = Math.max(...ids.map((id) => d.els.findIndex((el) => el.id === id)))
      const before = d.els.slice(0, top + 1).filter((el) => !ids.includes(el.id))
      const after = d.els.slice(top + 1)
      return { ...d, els: [...before, ...picked, ...after] }
    })
    say('그룹으로 묶었어요. 누르면 함께 골라지고, Ctrl을 누른 채 누르면 하나만 골라요.')
  }

  const ungroup = () => {
    if (!selEls.some((el) => el.groupId)) return
    change((d) => {
      const els = d.els.map((el) => (selected.includes(el.id) ? { ...el, groupId: null } : el))
      // 하나만 남은 그룹은 그룹이 아니다.
      const count = new Map()
      for (const el of els) if (el.groupId) count.set(el.groupId, (count.get(el.groupId) || 0) + 1)
      return { ...d, els: els.map((el) => (el.groupId && count.get(el.groupId) < 2 ? { ...el, groupId: null } : el)) }
    })
  }

  const flip = (axis) => {
    if (!selEls.length) return
    const key = axis === 'x' ? 'flipX' : 'flipY'
    change((d) => ({ ...d, els: d.els.map((el) => (selected.includes(el.id) && !el.locked ? { ...el, [key]: !el[key] } : el)) }))
  }

  const copyStyle = () => {
    const el = selEls[0]
    if (!el) return
    setStyleClip(Object.fromEntries(STYLE_KEYS.filter((k) => k in el).map((k) => [k, structuredClone(el[k])])))
    say('스타일을 복사했어요. 다른 요소를 고르고 「스타일 붙이기」(Ctrl+Alt+V)를 눌러요.')
  }

  const pasteStyle = () => {
    if (!styleClip || !selEls.length) return
    change((d) => ({
      ...d,
      els: d.els.map((el) => {
        if (!selected.includes(el.id) || el.locked) return el
        const patch = Object.fromEntries(Object.entries(styleClip).filter(([k]) => k in el).map(([k, v]) => [k, structuredClone(v)]))
        if (el.type === 'text' && patch.fill?.type === 'none') delete patch.fill // 글자가 안 보이게 되지 않도록
        return { ...el, ...patch }
      }),
    }))
  }

  const toggleLock = () => {
    if (!selEls.length) return
    const lock = !selEls.every((el) => el.locked)
    change((d) => ({ ...d, els: d.els.map((el) => (selected.includes(el.id) ? { ...el, locked: lock } : el)) }))
    if (lock) setSelected([])
  }

  // 레이어 목록에서 끌어 놓기: dragId를 targetId 자리로
  const moveLayer = (dragId, targetId) => {
    change((d) => {
      const els = d.els.filter((el) => el.id !== dragId)
      const dragged = d.els.find((el) => el.id === dragId)
      const ti = els.findIndex((el) => el.id === targetId)
      const from = d.els.findIndex((el) => el.id === dragId)
      const to = d.els.findIndex((el) => el.id === targetId)
      els.splice(from < to ? ti + 1 : ti, 0, { ...dragged, groupId: els[ti]?.groupId === dragged.groupId ? dragged.groupId : null })
      return { ...d, els }
    })
  }

  // 레이어 목록에서 고르기: Shift는 더하기·빼기, Ctrl은 그룹 안 하나만
  const selectLayer = (id, e) => {
    setNodeEditId(null)
    if (e.shiftKey) setSelected((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]))
    else if (e.ctrlKey || e.metaKey) setSelected([id])
    else setSelected(withGroups(doc.els, [id]))
  }

  // 글 상자를 지금 글에 딱 맞춘다(화면에 그려진 글의 실제 크기로).
  const fitText = (id) => {
    const el = docRef.current?.els.find((x) => x.id === id)
    const body = pageRef.current?.querySelector(`[data-id="${CSS.escape(id)}"] > .fx-fxwrap > .fx-text > .fx-text-body`)
    if (!el || !body) return
    const range = document.createRange()
    range.selectNodeContents(body)
    // 돌아간 글은 화면 상자가 기울어져 가로를 잴 수 없으므로 높이만 맞춘다.
    const w = el.rot ? el.w : Math.min(el.w, Math.ceil(range.getBoundingClientRect().width / zoomRef.current) + 4)
    const h = Math.ceil(body.offsetHeight)
    const x = el.align === 'center' ? el.x + (el.w - w) / 2 : el.align === 'right' ? el.x + el.w - w : el.x
    const y = el.vAlign === 'middle' ? el.y + (el.h - h) / 2 : el.vAlign === 'bottom' ? el.y + el.h - h : el.y
    editEl(id, { x: Math.round(x), y: Math.round(y), w, h })
  }

  // 그림 요소를 두 번 누르거나 빈 자리에 파일을 놓으면 그 자리에 그림을 넣는다.
  const pickImage = (id) => {
    pickId.current = id
    pickRef.current?.click()
  }
  const setImage = async (id, file) => {
    try {
      const src = await readImageFile(file, 2400, 0.92, { trim: true })
      editEl(id, { src, placeholder: false })
      setSelected([id])
    } catch (err) {
      say(err.message, 'error')
    }
  }

  const actions = {
    align,
    fitText,
    openInfo: () => setInfoOpen(true),
    distribute,
    duplicate,
    remove,
    group,
    ungroup,
    copyStyle,
    pasteStyle,
    hasStyle: Boolean(styleClip),
    editNodes: (id) => {
      setSelected([id])
      setNodeEditId(id)
    },
  }

  // ── 단축키 ──
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && starting && docRef.current) setStarting(false)
      if (!docRef.current || starting || exportOpen || touring) return
      if (e.key === 'Escape' && (menu || fileOpen)) {
        setMenu(null)
        setFileOpen(false)
        return
      }
      if (editingId || ownsKey(document.activeElement, e)) return
      const mod = e.ctrlKey || e.metaKey
      const k = keyOf(e)
      if (e.key === 'Alt') e.preventDefault() // Alt+끌기 뒤에 브라우저 메뉴로 초점이 넘어가지 않게
      if (e.code === 'Space' && !mod) {
        e.preventDefault()
        if (!e.repeat) setSpaceDown(true)
        return
      }
      if (busyRef.current) return // 끄는 중에 지우거나 되돌리면 꼬인다
      setMenu(null)
      if (mod && k === 'z') {
        e.preventDefault()
        if (e.shiftKey) redo()
        else undo()
      } else if (mod && k === 'y') {
        e.preventDefault()
        redo()
      } else if (mod && e.altKey && e.code === 'KeyC') {
        e.preventDefault()
        copyStyle()
      } else if (mod && e.altKey && e.code === 'KeyV') {
        e.preventDefault()
        pasteStyle()
      } else if (mod && k === 'd') {
        e.preventDefault()
        duplicate()
      } else if (mod && k === 'g') {
        e.preventDefault()
        if (e.shiftKey) ungroup()
        else group()
      } else if (mod && k === 'a') {
        e.preventDefault()
        setNodeEditId(null)
        setSelected(docRef.current.els.filter((el) => !el.locked && !el.hidden).map((el) => el.id))
      } else if (mod && k === 's') {
        e.preventDefault()
        saveProject()
      } else if (mod && k === 'e') {
        e.preventDefault()
        setExportOpen(true)
      } else if (mod && k === "'") {
        e.preventDefault()
        setGrid((g) => ({ ...g, show: !g.show }))
      } else if (mod && k === '0') {
        e.preventDefault()
        setFit(true)
      } else if (mod && k === '=') {
        e.preventDefault()
        zoomBy(1.2)
      } else if (mod && k === '-') {
        e.preventDefault()
        zoomBy(1 / 1.2)
      } else if (mod && (k === ']' || k === '[')) {
        e.preventDefault()
        reorder(k === ']' ? (e.shiftKey ? 'front' : 'forward') : e.shiftKey ? 'back' : 'backward')
      } else if (mod && e.shiftKey && k === 'l') {
        e.preventDefault()
        toggleLock()
      } else if (!mod && e.shiftKey && k === 'h') {
        flip('x')
      } else if (!mod && e.shiftKey && k === 'v') {
        flip('y')
      } else if (!mod && !e.altKey && !e.shiftKey && TOOL_KEYS[k]) {
        setTool(TOOL_KEYS[k])
        setNodeEditId(null)
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selected.length) {
          e.preventDefault()
          remove()
        }
      } else if (e.key === 'Escape') {
        if (tool !== 'select') setTool('select')
        else setSelected([])
      } else if (e.key === 'Enter' && selEls.length === 1 && !selEls[0].locked) {
        if (selEls[0].type === 'text') {
          e.preventDefault()
          setEditingId(selEls[0].id)
        } else if (selEls[0].type === 'path') {
          e.preventDefault()
          setNodeEditId(selEls[0].id)
        }
      } else if (e.key.startsWith('Arrow') && selEls.some((el) => !el.locked)) {
        e.preventDefault()
        const n = e.shiftKey ? 10 : 1
        const dx = e.key === 'ArrowLeft' ? -n : e.key === 'ArrowRight' ? n : 0
        const dy = e.key === 'ArrowUp' ? -n : e.key === 'ArrowDown' ? n : 0
        checkpoint('nudge')
        setDocState((d) => ({ ...d, els: d.els.map((el) => (selected.includes(el.id) && !el.locked ? { ...el, x: el.x + dx, y: el.y + dy } : el)) }))
      }
    }
    const onKeyUp = (e) => {
      if (e.code === 'Space') setSpaceDown(false)
    }
    const onBlur = () => setSpaceDown(false)
    // 복사: 시스템 클립보드에 표시를 남겨, 나중에 밖에서 복사한 그림과 구분한다.
    const blocked = () => isTextField(document.activeElement) || editingId || starting || exportOpen || touring
    const onCopy = (e) => {
      if (blocked() || !selEls.length) return
      copy()
      e.clipboardData?.setData('text/plain', CLIP_MARK)
      e.preventDefault()
    }
    const onCut = (e) => {
      if (blocked() || !selEls.length) return
      copy()
      e.clipboardData?.setData('text/plain', CLIP_MARK)
      e.preventDefault()
      remove()
    }
    // 붙여넣기: 그림 파일이면 그림으로, 아니면 복사해 둔 요소를
    const onPaste = (e) => {
      if (blocked() || !docRef.current) return
      const file = [...(e.clipboardData?.files || [])].find((f) => f.type.startsWith('image/'))
      if (file) {
        e.preventDefault()
        readImageFile(file, 2400, 0.92)
          .then((src) => addImage(src))
          .catch((err) => say(err.message, 'error'))
        return
      }
      // 밖에서 복사한 글이면 글자 요소로, 아니면 편집기에서 복사해 둔 요소로
      const text = e.clipboardData?.getData('text/plain') || ''
      if (text.trim() && text !== CLIP_MARK) {
        e.preventDefault()
        insert([makeElement('text', docRef.current.size, { text: text.trim().slice(0, 500) })])
      } else if (clipboard.current.length) {
        e.preventDefault()
        pasteEls()
      }
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    window.addEventListener('copy', onCopy)
    window.addEventListener('cut', onCut)
    window.addEventListener('paste', onPaste)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
      window.removeEventListener('copy', onCopy)
      window.removeEventListener('cut', onCut)
      window.removeEventListener('paste', onPaste)
    }
  })

  // 손 도구·Space·휠 버튼: 끌어서 화면 옮기기
  const startPan = (e) => {
    const area = areaRef.current
    panRef.current = { x: e.clientX, y: e.clientY, sl: area.scrollLeft, st: area.scrollTop }
    area.setPointerCapture?.(e.pointerId)
  }
  const movePan = (e) => {
    const p = panRef.current
    if (!p) return
    areaRef.current.scrollLeft = p.sl - (e.clientX - p.x)
    areaRef.current.scrollTop = p.st - (e.clientY - p.y)
  }

  // 그림 파일을 캔버스에 끌어 놓기
  const dropFiles = async (e) => {
    const files = [...(e.dataTransfer?.files || [])].filter((f) => f.type.startsWith('image/') || f.name.endsWith('.json'))
    if (!files.length) return
    e.preventDefault()
    const json = files.find((f) => f.name.endsWith('.json'))
    if (json) {
      openProject(json)
      return
    }
    const rect = pageRef.current?.getBoundingClientRect()
    const at = rect ? { x: (e.clientX - rect.left) / zoom, y: (e.clientY - rect.top) / zoom } : null
    // 비어 있는 그림 자리 위에 놓으면 그 자리를 채운다.
    const slot = at && docRef.current?.els.findLast((el) => el.type === 'image' && !el.src && !el.hidden && !el.locked && at.x > el.x && at.x < el.x + el.w && at.y > el.y && at.y < el.y + el.h)
    if (slot) await setImage(slot.id, files.shift())
    for (const [i, file] of files.slice(0, 8).entries()) {
      try {
        await addImage(await readImageFile(file, 2400, 0.92), { at: at && { x: at.x + i * 30, y: at.y + i * 30 } })
      } catch (err) {
        say(err.message, 'error')
      }
    }
  }

  // ── 시작·크기·프로젝트 파일 ──
  const start = (presetId, size) => {
    if (doc) checkpoint()
    setDocState(presetDoc(presetId, size, state))
    setSelected([])
    setEditingId(null)
    setNodeEditId(null)
    setStarting(false)
    setFit(true)
  }

  const changeSize = (size) => {
    if (!doc || size === doc.size) return
    // 고치지 않고 크기만 이리저리 바꿔 볼 때는 늘 처음 배치에서 계산한다(되돌아오면 원래 배치 그대로).
    if (sizeTrip.current.last !== doc) sizeTrip.current.base = doc
    const { base } = sizeTrip.current
    const next = size === base.size ? base : resizeDoc(base, size)
    sizeTrip.current.last = next
    change(() => next)
    setFit(true)
  }

  function saveProject() {
    if (!docRef.current) return
    downloadBlob(docToFile(docRef.current), `방송일정표-프로젝트-${docRef.current.size}.json`)
    say('프로젝트 파일(.json)을 내려받았어요. 「열기」로 언제든 이어서 고칠 수 있어요.')
    setFileOpen(false)
  }

  async function openProject(file) {
    try {
      const next = await docFromFile(file)
      if (docRef.current) checkpoint()
      setDocState(next)
      setSelected([])
      setEditingId(null)
      setNodeEditId(null)
      setStarting(false)
      setFit(true)
      say('프로젝트를 열었어요.')
    } catch (err) {
      say(err.message, 'error')
    }
    setFileOpen(false)
  }

  // ── 그림으로 내보내기 ── 내보내는 동안만 자리 표시(빈 그림 칸)를 숨기고, 투명 배경이면 배경을 뺀다.
  // only가 있으면 그 요소들만 투명 바탕으로 그려 잘라 낸다.
  const renderBlob = async ({ scale = 1, transparent = false, type = 'image/png', only = null } = {}) => {
    const page = pageRef.current
    const d = docRef.current
    const { w, h } = sizeOf(d.size)
    setEditingId(null)
    page.classList.add('is-exporting')
    if (transparent || only) page.classList.add('is-transparent')
    const leftOut = only ? [...page.children].filter((node) => node.dataset.id && !only.includes(node.dataset.id)) : []
    leftOut.forEach((node) => node.classList.add('is-left-out'))
    try {
      const fontKeys = docFontKeys(d, (id) => getTemplate(id).fonts)
      const png = await renderPng(page, { width: w, height: h, pixelRatio: scale, fontKeys })
      const cut = only ? await cropBlob(png, exportBox(d.els.filter((el) => only.includes(el.id) && !el.hidden), w, h), scale) : png
      return await convertBlob(cut, type)
    } finally {
      leftOut.forEach((node) => node.classList.remove('is-left-out'))
      page.classList.remove('is-exporting', 'is-transparent')
    }
  }

  // 개발 서버 전용: 저장 결과를 확인하는 점검용 함수(배포 빌드에서는 빠진다)
  useEffect(() => {
    if (!import.meta.env.DEV || !doc) return undefined
    window.__fxExport = async (opts) => {
      const blob = await renderBlob(opts)
      return new Promise((resolve) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result)
        reader.readAsDataURL(blob)
      })
    }
    return () => {
      delete window.__fxExport
    }
  })

  const onContext = (e, id) => {
    setMenu({ x: e.clientX, y: e.clientY, id })
  }

  const opt = (patch) => setToolOpts((o) => ({ ...o, ...patch }))

  // 버튼을 마우스로 누른 뒤에는 초점을 놓아, 이어서 누르는 Space·Enter가 그 버튼을 또 누르지 않게 한다.
  const releaseFocus = (e) => {
    const el = document.activeElement
    if (e.detail > 0 && el && (['BUTTON', 'SUMMARY'].includes(el.tagName) || el.type === 'checkbox') && e.currentTarget.contains(el)) el.blur()
  }

  return (
    <div className="fx-page-wrap" onClick={releaseFocus}>
      <div className="fx-topbar">
        <Link className="fx-back" to={MAKER_PATH}>
          ← 메이커
        </Link>
        <h1 className="fx-brand">
          프리미엄 편집기
          <span className="fx-pro">PRO</span>
        </h1>
        <div className="fx-menu-wrap" data-tour="ed-file">
          <button type="button" className="fx-btn fx-btn--soft" onClick={() => setFileOpen((o) => !o)} aria-expanded={fileOpen}>
            파일 ▾
          </button>
          {fileOpen && <div className="fx-menu-shade" onPointerDown={() => setFileOpen(false)} />}
          {fileOpen && (
            <div className="fx-dropdown">
              <button type="button" onClick={() => (setStarting(true), setFileOpen(false))}>
                새로 시작…
              </button>
              <button type="button" onClick={() => openRef.current?.click()}>
                프로젝트 열기(.json)…
              </button>
              <button type="button" onClick={saveProject} disabled={!doc}>
                프로젝트 파일로 저장 <kbd>Ctrl+S</kbd>
              </button>
              <hr />
              <button type="button" onClick={() => (setExportOpen(true), setFileOpen(false))} disabled={!doc}>
                그림으로 내보내기 <kbd>Ctrl+E</kbd>
              </button>
            </div>
          )}
          <input
            ref={openRef}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (file) openProject(file)
            }}
          />
        </div>
        {doc && (
          <div className="fx-seg fx-seg--top" role="radiogroup" aria-label="캔버스 크기" data-tour="ed-size">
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
          <button type="button" className="fx-iconbtn" onClick={() => zoomBy(1 / 1.2)} title="작게 보기 (Ctrl+-)" aria-label="작게 보기">
            −
          </button>
          <button type="button" className={`fx-zoom${fit ? ' is-on' : ''}`} onClick={() => setFit(true)} title="화면에 맞추기 (Ctrl+0)">
            {Math.round(zoom * 100)}%
          </button>
          <button type="button" className="fx-iconbtn" onClick={() => zoomBy(1.2)} title="크게 보기 (Ctrl+=)" aria-label="크게 보기">
            +
          </button>
        </div>
        <div className="fx-top-right">
          {doc && (
            <span className={`fx-saved is-${saved}`} role="status" title="작업은 이 브라우저에 저장돼요. 다른 PC로 옮기려면 「파일 → 프로젝트 파일로 저장」을 쓰세요.">
              {saved === 'saving' ? '저장 중…' : saved === 'error' ? '자동 저장 실패 · 프로젝트 파일로 저장해 주세요' : '자동 저장됨'}
            </span>
          )}
          <button type="button" className="fx-btn fx-btn--soft fx-help" onClick={() => setTouring(true)} data-tour="ed-help" disabled={!doc}>
            사용법
          </button>
          <button type="button" className={`fx-btn fx-btn--soft${infoOpen ? ' is-on' : ''}`} onClick={() => setInfoOpen((o) => !o)} aria-expanded={infoOpen} data-tour="ed-info">
            일정 내용
          </button>
          <button type="button" className="fx-btn fx-btn--primary" onClick={() => setExportOpen(true)} disabled={!doc} data-tour="ed-export">
            내보내기
          </button>
        </div>
      </div>

      {doc && <OptionsBar tool={tool} opts={toolOpts} opt={opt} grid={grid} setGrid={setGrid} />}
      {message && (
        <p className={`fx-msg is-${message.type}`} role="status">
          {message.text}
        </p>
      )}

      <div className={`fx-body${infoOpen ? ' has-drawer' : ''}`}>
        <ToolRail
          tool={tool}
          setTool={(t) => {
            setTool(t)
            setNodeEditId(null)
          }}
        />
        <aside className="fx-left">
          {doc && <Toolbox add={add} hasChar={Boolean(state.char)} />}
          {doc && <Layers doc={doc} selected={selected} select={selectLayer} editEl={(id, patch) => editEl(id, patch)} move={moveLayer} />}
        </aside>

        <div
          className={`fx-area${panning ? ' is-panning' : ''}`}
          ref={areaRef}
          data-tour="ed-canvas"
          onPointerDownCapture={() => {
            // 속성 칸에 남은 초점을 먼저 놓아야 적던 값이 확정되고, Delete·화살표가 캔버스로 간다.
            const el = document.activeElement
            if (el && el !== document.body && !areaRef.current.contains(el)) el.blur()
          }}
          onMouseDown={(e) => e.button === 1 && e.preventDefault()}
          onPointerDown={(e) => {
            if ((panning && e.button === 0) || e.button === 1) {
              startPan(e)
              return
            }
            const area = e.currentTarget
            const rect = area.getBoundingClientRect()
            const onScrollbar = e.clientX > rect.left + area.clientWidth || e.clientY > rect.top + area.clientHeight
            if (e.target !== area || onScrollbar || e.button !== 0) return
            if (doc && tool === 'select') marqueeRef.current?.(e)
            else setSelected([])
          }}
          onPointerMove={movePan}
          onPointerUp={() => {
            panRef.current = null
          }}
          onPointerCancel={() => {
            panRef.current = null
          }}
          onDragOver={(e) => {
            if ([...(e.dataTransfer?.types || [])].includes('Files')) e.preventDefault()
          }}
          onDrop={dropFiles}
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
              tool={tool}
              setTool={setTool}
              toolOpts={toolOpts}
              grid={grid}
              panning={panning}
              nodeEditId={nodeEditId}
              setNodeEditId={setNodeEditId}
              onContext={onContext}
              onPickImage={pickImage}
              busyRef={busyRef}
              marqueeRef={marqueeRef}
            />
          )}
          <input
            ref={pickRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (file && pickId.current) setImage(pickId.current, file)
            }}
          />
          {menu && (
            <ContextMenu
              menu={menu}
              selEls={selEls}
              hasClip={clipboard.current.length > 0}
              hasStyle={Boolean(styleClip)}
              grid={grid}
              close={() => setMenu(null)}
              run={{
                copy: () => (copy(), markClipboard()),
                cut: () => (copy(), markClipboard(), remove()),
                paste: pasteEls,
                duplicate,
                remove,
                reorder,
                group,
                ungroup,
                flip,
                toggleLock,
                copyStyle,
                pasteStyle,
                editNodes: () => selEls[0] && setNodeEditId(selEls[0].id),
                editText: () => selEls[0] && setEditingId(selEls[0].id),
                selectAll: () => setSelected(doc.els.filter((el) => !el.locked && !el.hidden).map((el) => el.id)),
                toggleGrid: () => setGrid((g) => ({ ...g, show: !g.show })),
                fit: () => setFit(true),
              }}
            />
          )}
        </div>

        <aside className="fx-right" data-tour="ed-inspector">
          {doc && <Inspector doc={doc} selEls={selEls} edit={editEl} editMany={editMany} editDoc={editDoc} actions={actions} state={state} />}
          {doc && <KeysHelp />}
        </aside>
        {infoOpen && <InfoDrawer state={state} actions={scheduleActions} storageFull={storageFull} onClose={() => setInfoOpen(false)} />}
      </div>
      <p className="fx-mobile-note">편집기는 마우스와 키보드가 있는 PC 화면에서 쓰기 가장 좋아요.</p>

      {touring && <Tour steps={EDITOR_TOUR} storeKey={EDITOR_TOUR_KEY} onClose={() => setTouring(false)} />}
      {starting && <StartDialog canClose={Boolean(doc)} onClose={() => setStarting(false)} onPick={start} initialSize={doc?.size || state.size} />}
      {exportOpen && doc && <ExportDialog size={doc.size} picked={selEls.filter((el) => !el.hidden).map((el) => el.id)} render={renderBlob} onClose={() => setExportOpen(false)} say={say} />}
    </div>
  )
}

// 도구별 옵션 줄(포토샵의 옵션 막대처럼)
function OptionsBar({ tool, opts, opt, grid, setGrid }) {
  const color = (label, key) => (
    <label className="fx-opt-color" title={label}>
      <span>{label}</span>
      <input type="color" value={opts[key]} onChange={(e) => opt({ [key]: e.target.value })} />
    </label>
  )
  const width = (label, key, max = 80) => (
    <label className="fx-opt-range">
      <span>
        {label} <b>{opts[key]}</b>
      </span>
      <input type="range" min={1} max={max} value={opts[key]} onChange={(e) => opt({ [key]: Number(e.target.value) })} />
    </label>
  )
  const HINTS = {
    select: '누르면 고르기 · 빈 곳을 끌면 여러 개 · Alt+끌기 복제 · Shift 비율 고정 · 오른쪽 클릭 메뉴',
    hand: '끌어서 화면을 옮겨요. 다른 도구를 쓰다가도 Space를 누르고 있으면 손 도구가 돼요.',
    text: '끌어서 글 상자를 만들거나 한 번 눌러 바로 적어요.',
    rect: '끌어서 그려요 · Shift 정사각형 · Alt 가운데에서부터',
    ellipse: '끌어서 그려요 · Shift 정원 · Alt 가운데에서부터',
    shape: '모양을 고르고 끌어서 그려요 · Shift 비율 고정',
    line: '끌어서 선을 그려요 · Shift 45° 단위',
    pen: '누르면 점, 끌면 곡선 · 첫 점을 누르면 닫혀요 · Enter/Esc 끝내기 · Backspace 마지막 점 지우기',
    brush: '자유롭게 그리면 부드러운 선으로 다듬어져요. 끝난 뒤 점 편집으로 고칠 수 있어요.',
  }
  return (
    <div className="fx-optbar">
      <strong className="fx-opt-tool">{
        { select: '고르기', hand: '손', text: '글자', rect: '사각형', ellipse: '원', shape: '도형', line: '선', pen: '펜', brush: '붓' }[tool]
      }</strong>
      {tool === 'text' && color('글자색', 'textColor')}
      {(tool === 'rect' || tool === 'ellipse' || tool === 'shape') && (
        <>
          {color('칠', 'fill')}
          {tool === 'shape' && (
            <label className="fx-opt-select">
              <span>모양</span>
              <select value={opts.shapeKind} onChange={(e) => opt({ shapeKind: e.target.value })}>
                {SHAPE_KINDS.map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          )}
        </>
      )}
      {(tool === 'line' || tool === 'pen') && (
        <>
          {color('선', 'stroke')}
          {width('굵기', 'strokeWidth')}
        </>
      )}
      {tool === 'line' && (
        <label className="fx-opt-select">
          <span>끝</span>
          <select value={opts.lineEnd} onChange={(e) => opt({ lineEnd: e.target.value })}>
            <option value="none">그냥 선</option>
            <option value="arrow">화살표</option>
            <option value="dot">점</option>
          </select>
        </label>
      )}
      {tool === 'pen' && (
        <>
          <label className="fx-check">
            <input type="checkbox" checked={opts.penFill} onChange={(e) => opt({ penFill: e.target.checked })} /> 닫으면 칠하기
          </label>
          {opts.penFill && color('칠', 'fill')}
        </>
      )}
      {tool === 'brush' && (
        <>
          {color('색', 'brushColor')}
          {width('굵기', 'brushWidth', 120)}
          <label className="fx-opt-range">
            <span>
              불투명도 <b>{opts.brushOpacity}%</b>
            </span>
            <input type="range" min={5} max={100} value={opts.brushOpacity} onChange={(e) => opt({ brushOpacity: Number(e.target.value) })} />
          </label>
        </>
      )}
      <span className="fx-opt-hint">{HINTS[tool]}</span>
      <span className="fx-opt-grid">
        <label className="fx-check" title="격자 보이기 (Ctrl+')">
          <input type="checkbox" checked={grid.show} onChange={(e) => setGrid((g) => ({ ...g, show: e.target.checked }))} /> 격자
        </label>
        <label className="fx-check" title="움직일 때 격자에 붙이기">
          <input type="checkbox" checked={grid.snap} onChange={(e) => setGrid((g) => ({ ...g, snap: e.target.checked }))} /> 붙이기
        </label>
        <select value={grid.size} onChange={(e) => setGrid((g) => ({ ...g, size: Number(e.target.value) }))} aria-label="격자 간격">
          {[10, 20, 40, 60, 80, 120].map((n) => (
            <option key={n} value={n}>
              {n}px
            </option>
          ))}
        </select>
      </span>
    </div>
  )
}

function ContextMenu({ menu, selEls, hasClip, hasStyle, grid, close, run }) {
  const ref = useRef(null)
  const [pos, setPos] = useState(null)
  // 누른 자리에 띄우되 화면 밖으로 나가면 안쪽으로 당긴다.
  useLayoutEffect(() => {
    const { offsetWidth: w, offsetHeight: h } = ref.current
    setPos({ left: Math.max(8, Math.min(menu.x, window.innerWidth - w - 8)), top: Math.max(8, Math.min(menu.y, window.innerHeight - h - 8)) })
  }, [menu])
  // 메뉴 바깥 어디를 누르거나 굴려도 닫는다.
  useEffect(() => {
    const away = (e) => !ref.current?.contains(e.target) && close()
    window.addEventListener('pointerdown', away, true)
    window.addEventListener('wheel', away, { passive: true })
    window.addEventListener('resize', close)
    return () => {
      window.removeEventListener('pointerdown', away, true)
      window.removeEventListener('wheel', away)
      window.removeEventListener('resize', close)
    }
  })
  const one = selEls.length === 1 ? selEls[0] : null
  const grouped = selEls.some((el) => el.groupId)
  const item = (label, fn, key, disabled = false) => (
    <button
      type="button"
      disabled={disabled}
      onClick={() => {
        fn()
        close()
      }}
    >
      <span>{label}</span>
      {key && <kbd>{key}</kbd>}
    </button>
  )
  return (
    <div ref={ref} className="fx-ctx" style={pos ?? { left: menu.x, top: menu.y, visibility: 'hidden' }} onPointerDown={(e) => e.stopPropagation()} onContextMenu={(e) => e.preventDefault()} role="menu">
      {menu.id && selEls.length ? (
        <>
          {one?.type === 'text' && item('글자 고치기', run.editText, 'Enter')}
          {one?.type === 'path' && item('점 편집', run.editNodes, 'Enter')}
          {item('복사', run.copy, 'Ctrl+C')}
          {item('잘라내기', run.cut, 'Ctrl+X')}
          {item('붙여넣기', run.paste, 'Ctrl+V', !hasClip)}
          {item('복제', run.duplicate, 'Ctrl+D')}
          <hr />
          {item('맨 앞으로', () => run.reorder('front'), 'Ctrl+Shift+]')}
          {item('앞으로', () => run.reorder('forward'), 'Ctrl+]')}
          {item('뒤로', () => run.reorder('backward'), 'Ctrl+[')}
          {item('맨 뒤로', () => run.reorder('back'), 'Ctrl+Shift+[')}
          <hr />
          {selEls.length > 1 && item('그룹으로 묶기', run.group, 'Ctrl+G')}
          {grouped && item('그룹 풀기', run.ungroup, 'Ctrl+Shift+G')}
          {item('가로 뒤집기', () => run.flip('x'), 'Shift+H')}
          {item('세로 뒤집기', () => run.flip('y'), 'Shift+V')}
          {item('스타일 복사', run.copyStyle, 'Ctrl+Alt+C')}
          {item('스타일 붙이기', run.pasteStyle, 'Ctrl+Alt+V', !hasStyle)}
          {item(selEls.every((el) => el.locked) ? '잠금 풀기' : '잠그기', run.toggleLock, 'Ctrl+Shift+L')}
          <hr />
          {item('삭제', run.remove, 'Delete')}
        </>
      ) : (
        <>
          {item('붙여넣기', run.paste, 'Ctrl+V', !hasClip)}
          {item('모두 고르기', run.selectAll, 'Ctrl+A')}
          <hr />
          {item(grid.show ? '격자 숨기기' : '격자 보이기', run.toggleGrid, "Ctrl+'")}
          {item('화면에 맞추기', run.fit, 'Ctrl+0')}
        </>
      )}
    </div>
  )
}

function ExportDialog({ size, picked, render, onClose, say }) {
  const [onlyPicked, setOnlyPicked] = useState(false)
  const [format, setFormat] = useState('png')
  const [scale, setScale] = useState(1)
  const [transparent, setTransparent] = useState(false)
  const [busy, setBusy] = useState('')
  const { w, h } = sizeOf(size)
  const [, , type] = FORMATS.find(([id]) => id === format)
  const canTransparent = format !== 'jpg'
  const only = onlyPicked && picked.length ? picked : null // 고른 요소만(투명 바탕으로 잘라서)
  const opts = { scale, type, transparent: canTransparent && transparent, only }

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const download = async () => {
    setBusy('save')
    try {
      const blob = await render(opts)
      downloadBlob(blob, `방송일정표-${only ? '고른요소' : `편집기-${size}`}${scale > 1 ? `@${scale}x` : ''}.${format}`)
      say(`${format.toUpperCase()}로 저장했어요.`)
      onClose()
    } catch (err) {
      say(err.message || '저장하지 못했어요.', 'error')
    } finally {
      setBusy('')
    }
  }

  const copy = async () => {
    setBusy('copy')
    try {
      await copyImage(render({ ...opts, type: 'image/png' }))
      say('이미지를 복사했어요. 디스코드·트위터에 바로 붙여 넣을 수 있어요.')
      onClose()
    } catch (err) {
      say(err.message || '복사하지 못했어요.', 'error')
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="fx-start-back" onClick={onClose}>
      <div className="fx-start fx-export" role="dialog" aria-modal="true" aria-labelledby="fx-export-title" onClick={(e) => e.stopPropagation()}>
        <p className="fx-start-kicker">내보내기 · 저장 무제한</p>
        <h2 id="fx-export-title">그림으로 내보내기</h2>
        <div className="fx-export-row">
          <span>형식</span>
          <div className="fx-seg" role="radiogroup" aria-label="형식">
            {FORMATS.map(([id, label]) => (
              <button key={id} type="button" role="radio" aria-checked={format === id} className={format === id ? 'is-on' : ''} onClick={() => setFormat(id)}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="fx-export-row">
          <span>크기</span>
          <div className="fx-seg" role="radiogroup" aria-label="배율">
            {[1, 2, 3].map((n) => (
              <button key={n} type="button" role="radio" aria-checked={scale === n} className={scale === n ? 'is-on' : ''} onClick={() => setScale(n)}>
                {n}배 {!only && <small>{w * n}×{h * n}</small>}
              </button>
            ))}
          </div>
        </div>
        {picked.length > 0 && (
          <div className="fx-export-row">
            <span>범위</span>
            <div className="fx-seg" role="radiogroup" aria-label="범위">
              <button type="button" role="radio" aria-checked={!onlyPicked} className={onlyPicked ? '' : 'is-on'} onClick={() => setOnlyPicked(false)}>
                전체 그림
              </button>
              <button type="button" role="radio" aria-checked={onlyPicked} className={onlyPicked ? 'is-on' : ''} onClick={() => setOnlyPicked(true)}>
                고른 요소만 <small>{picked.length}개</small>
              </button>
            </div>
          </div>
        )}
        <label className={`fx-check${canTransparent && !only ? '' : ' is-disabled'}`}>
          <input type="checkbox" checked={canTransparent && (transparent || Boolean(only))} disabled={!canTransparent || Boolean(only)} onChange={(e) => setTransparent(e.target.checked)} /> 배경 투명하게
          {!canTransparent && <small>(JPG는 투명 배경이 없어요)</small>}
        </label>
        <p className="fx-start-lead">
          {format === 'png' && 'PNG: 화질 손실 없음, 투명 배경 가능. 방송 화면·SNS 모두 무난해요.'}
          {format === 'jpg' && 'JPG: 파일이 작아요. 사진 배경이 많은 그림에 좋아요.'}
          {format === 'webp' && 'WEBP: PNG보다 훨씬 작고 투명 배경도 돼요. 일부 오래된 앱에서는 안 열릴 수 있어요.'}
          {scale === 3 && ' 3배는 만드는 데 시간이 조금 걸려요.'}
        </p>
        <div className="fx-start-foot">
          <button type="button" className="fx-btn fx-btn--primary" onClick={download} disabled={Boolean(busy)}>
            {busy === 'save' ? '만드는 중…' : `${format.toUpperCase()} 저장`}
          </button>
          <button type="button" className="fx-btn fx-btn--soft" onClick={copy} disabled={Boolean(busy)}>
            {busy === 'copy' ? '복사하는 중…' : '이미지 복사'}
          </button>
          <button type="button" className="fx-btn fx-btn--soft" onClick={onClose}>
            닫기
          </button>
        </div>
      </div>
    </div>
  )
}

function KeysHelp() {
  return (
    <details className="fx-keys">
      <summary>단축키</summary>
      <ul>
        <li>
          <kbd>V</kbd> 고르기 · <kbd>H</kbd> 손 · <kbd>T</kbd> 글자 · <kbd>R</kbd> 사각형 · <kbd>O</kbd> 원 · <kbd>U</kbd> 도형 · <kbd>L</kbd> 선 · <kbd>P</kbd> 펜 · <kbd>B</kbd> 붓
        </li>
        <li>
          <kbd>Space</kbd>+끌기(또는 휠 버튼) 화면 옮기기 · <kbd>Ctrl</kbd>+휠 커서 자리 확대 · <kbd>Ctrl</kbd>+<kbd>0</kbd> 맞추기
        </li>
        <li>
          <kbd>Ctrl</kbd>+<kbd>Z</kbd> 실행 취소 · <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>Z</kbd> 다시
        </li>
        <li>
          <kbd>Ctrl</kbd>+<kbd>C</kbd>/<kbd>X</kbd>/<kbd>V</kbd> 복사·잘라내기·붙여넣기(그림 파일도) · <kbd>Ctrl</kbd>+<kbd>D</kbd> 복제
        </li>
        <li>
          <kbd>Ctrl</kbd>+<kbd>G</kbd> 그룹 · <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>G</kbd> 풀기 · 그룹 안은 <kbd>Ctrl</kbd>+누르기
        </li>
        <li>
          <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>C</kbd>/<kbd>V</kbd> 스타일 복사·붙이기 · <kbd>Shift</kbd>+<kbd>H</kbd>/<kbd>V</kbd> 뒤집기
        </li>
        <li>
          <kbd>Ctrl</kbd>+<kbd>]</kbd>/<kbd>[</kbd> 앞·뒤로 (<kbd>Shift</kbd> 맨 앞·뒤) · <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>L</kbd> 잠금
        </li>
        <li>
          끌 때 <kbd>Shift</kbd> 한 방향 · <kbd>Alt</kbd> 복제 · 크기 조절 중 <kbd>Shift</kbd> 비율, <kbd>Alt</kbd> 가운데 기준, <kbd>Ctrl</kbd> 맞춤선 끄기 · 글자는 <kbd>Alt</kbd>로 크기까지
        </li>
        <li>
          <kbd>Ctrl</kbd>+<kbd>S</kbd> 프로젝트 저장 · <kbd>Ctrl</kbd>+<kbd>E</kbd> 내보내기 · <kbd>Ctrl</kbd>+<kbd>'</kbd> 격자
        </li>
      </ul>
    </details>
  )
}

// 일정 내용(메이커와 같은 값)을 편집기 안에서 바로 고치는 칸
function InfoDrawer({ state, actions, storageFull, onClose }) {
  const [tab, setTab] = useState('schedule')
  return (
    <aside className="fx-drawer" aria-label="일정 내용">
      <div className="fx-drawer-head">
        <div className="fx-seg" role="tablist" aria-label="일정 내용">
          {[
            ['schedule', '일정'],
            ['info', '정보'],
          ].map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? 'is-on' : ''} onClick={() => setTab(id)}>
              {label}
            </button>
          ))}
        </div>
        <button type="button" className="fx-iconbtn" onClick={onClose} aria-label="닫기">
          ×
        </button>
      </div>
      <p className="fx-tip">메이커와 같은 내용이에요. 고치면 캔버스에 바로 보여요.</p>
      {tab === 'schedule' ? <SchedulePanel state={state} actions={actions} /> : <InfoPanel state={state} actions={actions} storageFull={storageFull} />}
    </aside>
  )
}

function StartDialog({ canClose, onClose, onPick, initialSize }) {
  const [size, setSize] = useState(initialSize)
  return (
    <div className="fx-start-back" onClick={canClose ? onClose : undefined}>
      <div className="fx-start" onClick={(e) => e.stopPropagation()}>
        <p className="fx-start-kicker">새 작업</p>
        <h2>무엇으로 시작할까요?</h2>
        <p className="fx-start-lead">일정·이름·채널은 메이커에 적은 내용이 그대로 들어와요. {canClose && '새로 시작해도 지금 작업은 실행 취소(Ctrl+Z)로 되돌릴 수 있어요.'}</p>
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
        {canClose && (
          <div className="fx-start-foot">
            <button type="button" className="fx-btn fx-btn--soft" onClick={onClose}>
              닫기
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
