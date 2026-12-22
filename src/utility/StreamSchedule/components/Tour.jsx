import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { markTourSeen } from '../tourStore'

// 처음 들어온 사람에게 꼭 한 번 보여 주는 사용법 안내. 끝내거나 건너뛰면 다시 자동으로 띄우지 않는다.
// 메이커는 아래 STEPS, 프리미엄 편집기는 steps·storeKey를 넘겨 같은 화면을 쓴다(setTab은 메이커만).

// target: 강조할 요소의 data-tour 값, tab: 그 단계에서 열어 둘 편집 탭
const STEPS = [
  {
    title: '방송 일정표 메이커에 오신 걸 환영해요',
    body: '일정표를 만드는 순서를 1분 안에 짚어 드릴게요. 바로 시작하고 싶다면 건너뛰어도 괜찮아요. 사용법은 언제든 다시 볼 수 있어요.',
  },
  {
    target: 'categories',
    tab: 'template',
    title: '① 디자인 고르기',
    body: '비슷한 디자인끼리 카테고리로 묶여 있어요. 카테고리를 누르면 미리보기에 바로 입혀지고, 그 안에서 색 조합을 고를 수 있어요. 위쪽 버튼으로 게임 UI·레트로처럼 분위기별로 골라 볼 수도 있어요.',
  },
  {
    target: 'size',
    title: '② 크기 정하기',
    body: '올릴 곳에 맞춰 가로 16:9 · 정사각 · 세로 4:5 · 스토리 9:16 중에서 골라요. 크기를 바꿔도 적어 둔 내용은 그대로예요.',
  },
  {
    target: 'schedule',
    tab: 'schedule',
    title: '③ 일정 적기',
    body: '요일마다 시간·방송 제목·분류(랭크, 시참, 대회 등)를 적어요. 쉬는 날은 「휴방」 스위치만 켜면 되고, 하루에 방송을 3개까지 넣을 수 있어요. 다음 주에는 위쪽 › 버튼으로 날짜만 넘기면 돼요.',
  },
  {
    target: 'info',
    tab: 'info',
    title: '④ 내 정보 넣기',
    body: '일정표 제목, 방송인 이름, 자캐(캐릭터 그림), 방송 채널을 넣어요. 칸마다 글자 수 제한(예: 12/16)이 있어서 어떤 템플릿에서도 글씨가 칸 밖으로 넘치지 않아요.',
  },
  {
    target: 'character',
    tab: 'info',
    title: '⑤ 자캐 넣기',
    body: '내 캐릭터 그림(배경이 투명한 PNG가 좋아요)을 올리면 어떤 템플릿이든 화면을 나눠 왼쪽엔 캐릭터, 오른쪽엔 일정이 와요(9:16은 위에 캐릭터). 미리보기에서 캐릭터를 끌어 옮기고 휠로 크기를 바꿀 수 있고(좌우 자리·뒤집기는 「정보」 탭), 캐릭터 없이 쓰려면 「자캐 없이」를 고르세요.',
  },
  {
    target: 'style',
    tab: 'style',
    title: '⑥ 색 바꾸기',
    body: '강조색과 제목·일정 글자색을 바꾸고, 배경 사진도 올릴 수 있어요. 마음에 안 들면 「템플릿 색으로」를 눌러 처음 색으로 돌아가요.',
  },
  {
    target: 'export',
    title: '⑦ 저장하기',
    body: 'PNG로 저장하거나, 2배 고화질로 받거나, 이미지를 복사해 바로 붙여 넣어요. 저장은 로그인 없이 7일에 1번, 디스코드로 로그인하면 7일에 5번이고(꾸미기는 무제한), 그림 귀퉁이에 작은 fehe.dev 표시가 들어가요(이용권이 있으면 없음). 적은 내용은 이 브라우저에 자동으로 저장돼요.',
  },
  {
    target: 'premium',
    title: '더 자유롭게 만들고 싶다면',
    body: '프리미엄 편집기에서는 글자·도형·스티커·자캐를 원하는 곳에 놓고 크기·회전까지 바꾸는, 펜·붓·그라데이션·효과·보정까지 포토샵처럼 자유롭게 만들 수 있어요. 이용권이 있는 계정만 열리고, 메이커·편집기 모두 저장이 무제한이 돼요.',
  },
  {
    target: 'help',
    title: '다시 보고 싶을 때',
    body: '이 「사용법」 버튼을 누르면 언제든 이 안내를 다시 볼 수 있어요. 그럼 멋진 일정표 만들어 보세요!',
  },
]

const GAP = 12

// 강조할 요소 옆에 안내 상자를 놓는다. 넓은 화면은 오른쪽·왼쪽·아래·위 순서로 자리를 찾고, 좁은 화면은 아래쪽에 붙인다.
function placeCard(rect, card, vw, vh) {
  if (!rect) return { left: Math.max(12, (vw - card.w) / 2), top: Math.max(12, (vh - card.h) / 2) }
  if (vw < 640) {
    const below = rect.top + rect.height / 2 < vh / 2
    return { left: 12, top: below ? vh - card.h - 12 : 12, mobile: true }
  }
  const clampX = (x) => Math.min(Math.max(12, x), vw - card.w - 12)
  const clampY = (y) => Math.min(Math.max(12, y), vh - card.h - 12)
  if (rect.right + GAP + card.w <= vw - 12) return { left: rect.right + GAP, top: clampY(rect.top) }
  if (rect.left - GAP - card.w >= 12) return { left: rect.left - GAP - card.w, top: clampY(rect.top) }
  if (rect.bottom + GAP + card.h <= vh - 12) return { left: clampX(rect.left), top: rect.bottom + GAP }
  return { left: clampX(rect.left), top: clampY(rect.top - GAP - card.h) }
}

export default function Tour({ onClose, setTab, steps = STEPS, storeKey }) {
  const [index, setIndex] = useState(0)
  const [rect, setRect] = useState(null)
  const [pos, setPos] = useState(null)
  const cardRef = useRef(null)
  const step = steps[index]
  const last = index === steps.length - 1

  const finish = useCallback(() => {
    markTourSeen(storeKey)
    setTab?.('template')
    onClose()
  }, [onClose, setTab, storeKey])

  // 단계가 바뀌면 탭을 열고, 대상 요소를 화면 안으로 옮긴 뒤 자리를 잰다.
  useEffect(() => {
    if (step.tab) setTab?.(step.tab)
    if (!step.target) {
      setRect(null)
      return undefined
    }
    let frame = 0
    const measure = () => {
      const el = document.querySelector(`[data-tour="${step.target}"]`)
      if (!el) return setRect(null)
      const r = el.getBoundingClientRect()
      // 아주 긴 요소(일정 목록 등)는 화면에 보이는 만큼만 강조한다.
      const top = Math.max(r.top, 8)
      const bottom = Math.min(r.bottom, window.innerHeight - 8)
      setRect({ top, left: r.left, width: r.width, height: Math.max(40, bottom - top), right: r.right, bottom })
    }
    const start = () => {
      const el = document.querySelector(`[data-tour="${step.target}"]`)
      el?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
      measure()
    }
    frame = requestAnimationFrame(() => requestAnimationFrame(start))
    const onMove = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(measure)
    }
    window.addEventListener('resize', onMove)
    window.addEventListener('scroll', onMove, true)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', onMove)
      window.removeEventListener('scroll', onMove, true)
    }
  }, [step, setTab])

  useLayoutEffect(() => {
    const card = cardRef.current
    if (!card) return
    setPos(placeCard(rect, { w: card.offsetWidth, h: card.offsetHeight }, window.innerWidth, window.innerHeight))
  }, [rect, index])

  useEffect(() => {
    cardRef.current?.focus()
  }, [index])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') finish()
      else if (e.key === 'ArrowRight' && !last) setIndex((i) => i + 1)
      else if (e.key === 'ArrowLeft' && index > 0) setIndex((i) => i - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [finish, index, last])

  return (
    <div className="sm-tour" role="dialog" aria-modal="true" aria-labelledby="sm-tour-title" aria-describedby="sm-tour-body">
      {rect ? (
        <div
          className="sm-tour-hole"
          style={{ top: rect.top - 6, left: rect.left - 6, width: rect.width + 12, height: rect.height + 12 }}
          aria-hidden="true"
        />
      ) : (
        <div className="sm-tour-dim" aria-hidden="true" />
      )}
      <div
        ref={cardRef}
        tabIndex={-1}
        className={`sm-tour-card${!step.target ? ' is-center' : ''}${pos?.mobile ? ' is-mobile' : ''}`}
        style={pos ? { left: pos.left, top: pos.top } : { visibility: 'hidden' }}
      >
        <div className="sm-tour-progress" aria-label={`${steps.length}단계 중 ${index + 1}단계`}>
          {steps.map((s, i) => (
            <i key={s.title} className={i === index ? 'is-on' : i < index ? 'is-done' : ''} />
          ))}
        </div>
        <h2 id="sm-tour-title">{step.title}</h2>
        <p id="sm-tour-body">{step.body}</p>
        <div className="sm-tour-actions">
          {!last && (
            <button type="button" className="sm-tour-skip" onClick={finish}>
              건너뛰기
            </button>
          )}
          <span className="sm-tour-spacer" />
          {index > 0 && (
            <button type="button" className="sm-btn sm-btn--soft" onClick={() => setIndex((i) => i - 1)}>
              이전
            </button>
          )}
          <button type="button" className="sm-btn sm-btn--primary" onClick={() => (last ? finish() : setIndex((i) => i + 1))}>
            {index === 0 ? '사용법 보기' : last ? '시작하기' : '다음'}
          </button>
        </div>
      </div>
    </div>
  )
}
