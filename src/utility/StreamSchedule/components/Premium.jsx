import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { PREMIUM_APPLY_URL } from '../../../DiscordBot/Chiyumi/premiumApply'
import { FREE_SAVE_DAYS, SUPPORT_EMAIL, formatKst, passLabel, userNameOf } from '../account'
import './premium.css'

// 디스코드 로그인 버튼과 프리미엄 이용권·결제 문의 창. 메이커와 편집기가 같이 쓴다.
// 이용권은 디스코드 계정마다 관리자가 구글 시트 「일정표이용권」 탭에 준다(api/_lib/schedulePass.js).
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
      script.onerror = () => {
        scriptPromise = null
        reject(new Error('사람 확인 도구를 불러오지 못했어요.'))
      }
      document.head.appendChild(script)
    })
  }
  return scriptPromise
}

function LoginCheck({ onClose, target, next }) {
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
            window.location.href = `/api/auth/discord/login?token=${encodeURIComponent(token)}&next=${encodeURIComponent(next)}`
          },
          'error-callback': () => setError('확인에 실패했어요. 다시 시도해 주세요.'),
        })
      })
      .catch((err) => setError(err.message))
    return () => {
      cancelled = true
      if (id && window.turnstile) window.turnstile.remove(id)
    }
  }, [next])
  return createPortal(
    <div className="pm-login-back" onClick={onClose}>
      <div className="pm-login" onClick={(e) => e.stopPropagation()}>
        <p>로그인 전에 사람인지 확인할게요</p>
        <div ref={boxRef} className="pm-login-widget" />
        {error && <p className="pm-error">{error}</p>}
        <button type="button" className="pm-btn pm-btn--soft" onClick={onClose}>
          취소
        </button>
      </div>
    </div>,
    target,
  )
}

// next: 로그인 뒤 돌아올 사이트 안 경로(없으면 지금 주소)
export function LoginButton({ className = 'pm-btn pm-btn--discord', children = '디스코드로 로그인', next }) {
  const [target, setTarget] = useState(null)
  return (
    <>
      <button type="button" className={className} onClick={(e) => setTarget(e.currentTarget.closest('.schedule-app') || document.body)}>
        <DiscordIcon /> {children}
      </button>
      {target && <LoginCheck target={target} next={next || window.location.pathname} onClose={() => setTarget(null)} />}
    </>
  )
}

export function DiscordIcon() {
  return (
    <svg className="pm-discord" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M19.6 5.3A16.6 16.6 0 0 0 15.5 4l-.5 1a15.4 15.4 0 0 0-6 0l-.5-1a16.6 16.6 0 0 0-4.1 1.3C1.8 9.2 1.1 13 1.4 16.7a16.7 16.7 0 0 0 5 2.5l1.1-1.7a10.8 10.8 0 0 1-1.7-.8l.4-.3a11.9 11.9 0 0 0 11.6 0l.4.3-1.7.8 1.1 1.7a16.6 16.6 0 0 0 5-2.5c.4-4.3-.7-8-3-11.4ZM8.7 14.5c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2Zm6.6 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2Z"
      />
    </svg>
  )
}

// 프리미엄 표시용 작은 보석 아이콘(이모지 대신)
export function GemIcon() {
  return (
    <svg className="pm-gem" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M4.2 2h7.6L15 6l-7 8-7-8 3.2-4Z" fill="currentColor" opacity="0.9" />
      <path d="M1 6h14M5.5 6 8 14l2.5-8M4.2 2 5.5 6 8 2l2.5 4 1.3-4" fill="none" stroke="var(--pm-gem-line, rgb(255 255 255 / 0.55))" strokeWidth="0.9" strokeLinejoin="round" />
    </svg>
  )
}

const PREMIUM_FEATURES = [
  ['저장 무제한', '메이커와 편집기 모두 PNG·JPG·WEBP를 원하는 만큼 저장'],
  ['자유 편집기', '펜·붓·도형·그라데이션·효과·보정·혼합 모드·마스크·레이어'],
  ['자캐 여러 장', '캐릭터를 원하는 크기·위치에 몇 장이든, 자르고 색 보정까지'],
  ['일정 자동 연결', '메이커에 적은 일정·이름·채널이 그대로 들어와요'],
]

const CHECK = (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <path d="m3.5 8.5 3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

// 이용권·결제 문의 창. 무료 저장을 다 썼을 때, 헤더의 상태 칸을 누를 때 뜬다.
//  reason: 'limit'(이번 7일 무료 저장을 이미 씀) | 'editor'(편집기는 이용권 필요) | 'info'
export function PremiumModal({ account, onClose, reason = 'info' }) {
  return (
    <div className="pm-back" onClick={onClose}>
      <div className="pm-modal" role="dialog" aria-modal="true" aria-labelledby="pm-title" onClick={(e) => e.stopPropagation()}>
        <PremiumPanel account={account} reason={reason} onClose={onClose} />
      </div>
    </div>
  )
}

// 창 안쪽(편집기 잠금 화면에서는 창 없이 그대로 쓴다)
export function PremiumPanel({ account, onClose, reason = 'info' }) {
  const [copied, setCopied] = useState(false)
  const { user, pass, active, quota } = account
  const name = userNameOf(user)
  const subject = encodeURIComponent('[방송 일정표] 프리미엄 이용권 문의')
  const body = encodeURIComponent(
    `안녕하세요, 방송 일정표 프리미엄 이용권을 문의합니다.\n\n디스코드 이름: ${name || '(로그인 전)'}\n디스코드 ID: ${user?.id || '(로그인 후 확인할 수 있어요)'}\n원하는 기간: \n`,
  )

  useEffect(() => {
    if (!onClose) return undefined
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const title = reason === 'limit' ? '이번 무료 저장은 이미 썼어요' : reason === 'editor' ? '프리미엄 편집기는 이용권이 필요해요' : '프리미엄 이용권'
  return (
    <div className="pm-inner">
      {onClose && (
        <button type="button" className="pm-close" onClick={onClose} aria-label="닫기">
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="m4 4 8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>
      )}
      <p className="pm-kicker">
        <GemIcon /> PREMIUM
      </p>
      <h2 id="pm-title" className="pm-title">
        {title}
      </h2>
      {reason === 'limit' ? (
        <p className="pm-lead">
          무료 계정은 {FREE_SAVE_DAYS}일에 한 번 저장할 수 있어요. 꾸미기는 계속할 수 있고,{' '}
          {quota?.nextAt ? <b>{formatKst(quota.nextAt)}부터</b> : '다음 주에'} 다시 저장돼요. 이용권이 있으면 바로 저장할 수 있어요.
        </p>
      ) : reason === 'editor' ? (
        <p className="pm-lead">편집기는 이용권이 있는 디스코드 계정만 열려요(체험판 없음). 템플릿 틀 없이 처음부터 직접 그리고 배치해요.</p>
      ) : (
        <p className="pm-lead">저장 횟수 제한 없이, 템플릿 틀 없이 처음부터 직접 디자인하는 편집기까지 쓸 수 있어요.</p>
      )}

      <ul className="pm-features">
        {PREMIUM_FEATURES.map(([t, d]) => (
          <li key={t}>
            {CHECK}
            <span>
              <strong>{t}</strong>
              <small>{d}</small>
            </span>
          </li>
        ))}
      </ul>

      <div className="pm-status">
        {account.loading ? (
          <p>이용권을 확인하는 중…</p>
        ) : active ? (
          <p className="pm-ok">
            <b>{name}</b> 님 · {passLabel(pass)} 이용 중
          </p>
        ) : user ? (
          <p>
            <b>{name}</b> 님은 아직 이용권이 없어요. 문의할 때 디스코드 ID를 알려 주세요.{' '}
            <button
              type="button"
              className="pm-id"
              onClick={() => {
                navigator.clipboard?.writeText(user.id).then(() => setCopied(true))
              }}
            >
              <code>{user.id}</code> {copied ? '복사됨' : '복사'}
            </button>
          </p>
        ) : (
          <div className="pm-login-row">
            <p>이용권은 디스코드 계정마다 드려요.</p>
            <LoginButton />
          </div>
        )}
      </div>

      {!active && (
        <div className="pm-ask">
          <p className="pm-ask-title">결제 · 이용권 문의</p>
          <div className="pm-ask-cards">
            <a className="pm-card pm-card--discord" href={PREMIUM_APPLY_URL} target="_blank" rel="noreferrer">
              <DiscordIcon />
              <span>
                <strong>서포트 서버에서 문의</strong>
                <small>디스코드 · 가장 빨리 답해요</small>
              </span>
            </a>
            <a className="pm-card pm-card--mail" href={`mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M3.5 5.5h17v13h-17zM3.5 6.5l8.5 6.5 8.5-6.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
              </svg>
              <span>
                <strong>{SUPPORT_EMAIL}</strong>
                <small>메일 · 디스코드 ID를 적어 주세요</small>
              </span>
            </a>
          </div>
          <p className="pm-ask-note">결제가 확인되면 계정에 이용권을 넣어 드려요. 그 뒤 페이지를 새로 고치면 바로 적용돼요.</p>
        </div>
      )}
    </div>
  )
}
