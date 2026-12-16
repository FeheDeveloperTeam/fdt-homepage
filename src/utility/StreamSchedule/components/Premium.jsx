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

const PREMIUM_FEATURES = [
  ['∞', '저장 무제한', '메이커·편집기 모두 PNG·JPG·WEBP를 원하는 만큼'],
  ['✦', '포토샵·일러스트 같은 편집기', '펜·붓·도형·그라데이션·효과·보정·혼합 모드·마스크'],
  ['◆', '자캐를 주인공으로', '캐릭터를 크게, 여러 장, 자르고 겹치고 색 보정까지'],
  ['▲', '내 일정이 자동으로', '메이커에 적은 일정·이름·채널이 그대로 들어와요'],
]

// 결제 문의 안내. 무료 저장을 다 썼을 때, 편집기에 들어올 때, 「💎」 버튼을 누를 때 뜬다.
//  reason: 'limit'(무료 저장을 이번 주에 이미 씀) | 'editor'(편집기는 이용권 필요) | 'info'
export function PremiumModal({ account, onClose, reason = 'info' }) {
  return (
    <div className="pm-back" onClick={onClose}>
      <div className="pm-modal" role="dialog" aria-modal="true" aria-labelledby="pm-title" onClick={(e) => e.stopPropagation()}>
        <i className="pm-ring" aria-hidden="true" />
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
    `안녕하세요, 방송 일정표 프리미엄 이용권을 문의합니다.\n\n디스코드 이름: ${name || '(로그인 전)'}\n디스코드 ID: ${user?.id || '(로그인 후 이용권 창에서 확인할 수 있어요)'}\n원하는 기간: \n`,
  )

  useEffect(() => {
    if (!onClose) return undefined
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="pm-inner">
      {onClose && (
        <button type="button" className="pm-close" onClick={onClose} aria-label="닫기">
          ×
        </button>
      )}
      <div className="pm-sparkles" aria-hidden="true">
        {Array.from({ length: 14 }, (_, i) => (
          <i key={i} style={{ '--i': i, left: `${6 + i * 6.6}%`, top: `${8 + ((i * 37) % 80)}%` }} />
        ))}
      </div>
      <p className="pm-kicker">PREMIUM</p>
      <h2 id="pm-title" className="pm-title">
        <span className="pm-gem" aria-hidden="true">
          💎
        </span>
        <span>{reason === 'limit' ? '이번 주 무료 저장을 썼어요' : '방송 일정표 프리미엄'}</span>
      </h2>
      {reason === 'limit' ? (
        <p className="pm-lead">
          무료 계정은 {FREE_SAVE_DAYS}일에 한 번 저장할 수 있어요. 꾸미기는 계속 마음껏 하고,{' '}
          {quota?.nextAt ? <b className="pm-next">{formatKst(quota.nextAt)}부터</b> : '다음 주에'} 다시 저장하거나 프리미엄으로 바로 무제한 저장하세요.
        </p>
      ) : reason === 'editor' ? (
        <p className="pm-lead">프리미엄 편집기는 이용권이 있는 계정만 쓸 수 있어요. 템플릿 틀을 벗어나 포토샵·일러스트처럼 처음부터 내 마음대로 만들어요.</p>
      ) : (
        <p className="pm-lead">저장 횟수 걱정 없이, 템플릿 틀을 벗어나 포토샵·일러스트처럼 방송 일정표를 완전히 새로 디자인해요.</p>
      )}

      <ul className="pm-features">
        {PREMIUM_FEATURES.map(([mark, title, desc]) => (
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
            ✓ {name} 님은 <b>{passLabel(pass)}</b> 이용 중이에요. 마음껏 만들어 보세요!
          </p>
        ) : user ? (
          <>
            <p>
              <b>{name}</b> 님은 아직 이용권이 없어요. 문의할 때 아래 디스코드 ID를 함께 알려 주세요.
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
  )
}
