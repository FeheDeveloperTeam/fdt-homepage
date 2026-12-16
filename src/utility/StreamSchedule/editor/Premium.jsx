import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { PREMIUM_APPLY_URL } from '../../../DiscordBot/Chiyumi/premiumApply'
import { EDITOR_PATH, SUPPORT_EMAIL, passLabel } from './account'

// 프리미엄 편집기 이용권: 디스코드로 로그인한 사람마다 관리자가 구글 시트 「일정표이용권」 탭에 준다(api/_lib/schedulePass.js).
// 결제는 치유미 서포트 서버나 help@fehe.dev로 문의받는다.
const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY

// ── 디스코드 로그인(사람 확인 후) ──
let scriptPromise = null
function loadTurnstile() {
  if (window.turnstile) return Promise.resolve(window.turnstile)
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js'
      script.async = true
      script.onload = () => resolve(window.turnstile)
      script.onerror = () => reject(new Error('사람 확인 도구를 불러오지 못했어요.'))
      document.head.appendChild(script)
    })
  }
  return scriptPromise
}

function LoginCheck({ onClose, target }) {
  const boxRef = useRef(null)
  const [error, setError] = useState('')
  useEffect(() => {
    let id = null
    let cancelled = false
    loadTurnstile()
      .then((turnstile) => {
        if (cancelled || !boxRef.current) return
        id = turnstile.render(boxRef.current, {
          sitekey: SITE_KEY,
          callback: (token) => {
            window.location.href = `/api/auth/discord/login?token=${encodeURIComponent(token)}&next=${encodeURIComponent(EDITOR_PATH)}`
          },
          'error-callback': () => setError('확인에 실패했어요. 다시 시도해 주세요.'),
        })
      })
      .catch((err) => setError(err.message))
    return () => {
      cancelled = true
      if (id && window.turnstile) window.turnstile.remove(id)
    }
  }, [])
  return createPortal(
    <div className="pm-login-back" onClick={onClose}>
      <div className="pm-login" onClick={(e) => e.stopPropagation()}>
        <p>로그인 전에 사람인지 확인할게요</p>
        <div ref={boxRef} className="pm-login-widget" />
        {error && <p className="pm-error">{error}</p>}
        <button type="button" className="fx-btn fx-btn--soft" onClick={onClose}>
          취소
        </button>
      </div>
    </div>,
    target,
  )
}

export function LoginButton({ className = 'fx-btn fx-btn--discord', children = '디스코드로 로그인' }) {
  const [target, setTarget] = useState(null)
  return (
    <>
      <button type="button" className={className} onClick={(e) => setTarget(e.currentTarget.closest('.schedule-app') || document.body)}>
        <DiscordIcon /> {children}
      </button>
      {target && <LoginCheck target={target} onClose={() => setTarget(null)} />}
    </>
  )
}

function DiscordIcon() {
  return (
    <svg className="pm-discord" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M19.6 5.3A16.6 16.6 0 0 0 15.5 4l-.5 1a15.4 15.4 0 0 0-6 0l-.5-1a16.6 16.6 0 0 0-4.1 1.3C1.8 9.2 1.1 13 1.4 16.7a16.7 16.7 0 0 0 5 2.5l1.1-1.7a10.8 10.8 0 0 1-1.7-.8l.4-.3a11.9 11.9 0 0 0 11.6 0l.4.3-1.7.8 1.1 1.7a16.6 16.6 0 0 0 5-2.5c.4-4.3-.7-8-3-11.4ZM8.7 14.5c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2Zm6.6 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2Z"
      />
    </svg>
  )
}

const FEATURES = [
  ['✦', '요소를 마음대로', '글자·도형·스티커·그림을 원하는 곳에 놓고 크기·회전까지'],
  ['◆', '자캐를 주인공으로', '캐릭터를 크게, 여러 장, 뒤집고 겹쳐서'],
  ['▲', '내 일정이 자동으로', '메이커에 적은 일정·이름·채널이 그대로 들어와요'],
  ['●', '레이어·정렬·실행 취소', 'Ctrl+Z, 복제, 맞춤선, 잠금까지 디자인 툴처럼'],
]

// 결제 문의 안내. 이용권이 없는 사람이 저장을 누르거나 「프리미엄」을 누르면 뜬다.
export function PremiumModal({ account, onClose }) {
  const [copied, setCopied] = useState(false)
  const { user, pass, active } = account
  const subject = encodeURIComponent('[방송 일정표 편집기] 프리미엄 이용권 문의')
  const body = encodeURIComponent(
    `안녕하세요, 방송 일정표 프리미엄 편집기 이용권을 문의합니다.\n\n디스코드 이름: ${user?.global_name || user?.username || '(로그인 전)'}\n디스코드 ID: ${user?.id || '(로그인 후 편집기 화면에서 확인할 수 있어요)'}\n원하는 기간: \n`,
  )

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="pm-back" onClick={onClose}>
      <div className="pm-modal" role="dialog" aria-modal="true" aria-labelledby="pm-title" onClick={(e) => e.stopPropagation()}>
        <i className="pm-ring" aria-hidden="true" />
        <div className="pm-inner">
          <button type="button" className="pm-close" onClick={onClose} aria-label="닫기">
            ×
          </button>
          <div className="pm-sparkles" aria-hidden="true">
            {Array.from({ length: 14 }, (_, i) => (
              <i key={i} style={{ '--i': i, left: `${6 + i * 6.6}%`, top: `${8 + ((i * 37) % 80)}%` }} />
            ))}
          </div>
          <p className="pm-kicker">PREMIUM EDITOR</p>
          <h2 id="pm-title" className="pm-title">
            <span className="pm-gem" aria-hidden="true">
              💎
            </span>
            <span>프리미엄 편집기</span>
          </h2>
          <p className="pm-lead">템플릿 틀을 벗어나 피그마처럼 내 마음대로. 게임 방송 일정표를 완전히 새로 디자인해요.</p>

          <ul className="pm-features">
            {FEATURES.map(([mark, title, desc]) => (
              <li key={title}>
                <b aria-hidden="true">{mark}</b>
                <span>
                  <strong>{title}</strong>
                  <small>{desc}</small>
                </span>
              </li>
            ))}
          </ul>

          <div className="pm-status">
            {account.loading ? (
              <p>이용권을 확인하는 중…</p>
            ) : active ? (
              <p className="pm-ok">
                ✓ {user.global_name || user.username} 님은 <b>{passLabel(pass)}</b> 이용 중이에요. 마음껏 만들어 보세요!
              </p>
            ) : user ? (
              <>
                <p>
                  <b>{user.global_name || user.username}</b> 님은 아직 이용권이 없어요. 문의할 때 아래 디스코드 ID를 함께 알려 주세요.
                </p>
                <button
                  type="button"
                  className="pm-id"
                  onClick={() => {
                    navigator.clipboard?.writeText(user.id).then(() => setCopied(true))
                  }}
                >
                  디스코드 ID <code>{user.id}</code> <em>{copied ? '복사했어요' : '복사'}</em>
                </button>
              </>
            ) : (
              <>
                <p>이용권은 디스코드 계정마다 드려요. 먼저 로그인하면 이용권이 있는지 바로 확인돼요.</p>
                <LoginButton />
              </>
            )}
          </div>

          {!active && (
            <div className="pm-ask">
              <p className="pm-ask-title">
                <span>결제 · 이용권 문의</span>
              </p>
              <div className="pm-ask-cards">
                <a className="pm-card pm-card--discord" href={PREMIUM_APPLY_URL} target="_blank" rel="noreferrer">
                  <DiscordIcon />
                  <strong>서포트 서버로 문의</strong>
                  <small>치유미 서포트 디스코드 서버 · 가장 빨라요</small>
                  <em>들어가기 →</em>
                </a>
                <a className="pm-card pm-card--mail" href={`mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M3 5h18v14H3zM3 6l9 7 9-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
                  </svg>
                  <strong>{SUPPORT_EMAIL}</strong>
                  <small>메일로 결제 문의 · 디스코드 ID를 적어 주세요</small>
                  <em>메일 쓰기 →</em>
                </a>
              </div>
              <p className="pm-ask-note">확인되면 관리자가 계정에 이용권을 넣어 드려요. 이용권이 들어오면 이 화면을 새로 고치기만 하면 돼요.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
