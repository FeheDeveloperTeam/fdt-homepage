import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { PREMIUM_APPLY_URL } from '../../../DiscordBot/Chiyumi/premiumApply'
import { GUEST_SAVE_LIMIT, MEMBER_SAVE_LIMIT, PATREON_URL, SAVE_WINDOW_DAYS, SUPPORT_EMAIL, ackGift, formatKst, passLabel, redeemCode, userNameOf } from '../account'
import './premium.css'

// 디스코드 로그인 버튼과 프리미엄 이용권·결제 문의 창. 메이커와 편집기가 같이 쓴다.
// 이용권은 디스코드 계정마다 관리자가 구글 시트 「일정표이용권」 탭에 준다(api/_lib/schedulePass.js).
// 결제는 Patreon 후원(서포트 서버 후원자 역할로 자동 적용, account.js PATREON_URL)이 기본이고, 그 밖의 결제·문의는 help@fehe.dev 메일로 받는다.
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

// 혜택 칸마다 아이콘(24×24 path)과 색 두 가지(그라데이션)를 둔다.
const PREMIUM_FEATURES = [
  ['저장 무제한', '메이커와 편집기 모두 PNG·JPG·WEBP를 원하는 만큼 저장', 'M7.2 8.6C4.6 8.6 3 10.2 3 12s1.6 3.4 4.2 3.4c3.6 0 6-6.8 9.6-6.8 2.6 0 4.2 1.6 4.2 3.4s-1.6 3.4-4.2 3.4c-3.6 0-6-6.8-9.6-6.8Z', '#8b5cff', '#43d9ff'],
  ['자유 편집기', '펜·붓·도형·그라데이션·효과·보정·혼합 모드·마스크·레이어', 'M12 3.5 19 9l-3 9H8L5 9zM12 3.5V12m0 0a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2ZM8 18h8v2.5H8z', '#ff4fb8', '#8b5cff'],
  ['자캐 여러 장', '캐릭터를 원하는 크기·위치에 몇 장이든, 자르고 색 보정까지', 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM3.5 19c.9-3 3-4.6 5.5-4.6s4.6 1.6 5.5 4.6M16 11.2a2.6 2.6 0 1 0 0-5.2M17.5 14.6c1.7.5 2.8 2 3.2 4.4', '#ff9f43', '#ff4fb8'],
  ['일정 자동 연결', '메이커에 적은 일정·이름·채널이 그대로 들어와요', 'M10 14a4.2 4.2 0 0 0 6 0l3-3a4.2 4.2 0 0 0-6-6l-1.2 1.2M14 10a4.2 4.2 0 0 0-6 0l-3 3a4.2 4.2 0 0 0 6 6l1.2-1.2', '#20c997', '#43d9ff'],
  ['워터마크 없음', '무료 저장에 들어가는 작은 fehe.dev 표시 없이 깔끔하게', 'M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9zM18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z', '#ffc24a', '#ff6a4d'],
]

// 선물 코드 넣는 칸. 운영자가 만든 코드(XXXX-XXXX-XXXX)를 넣으면 그 기간만큼 이용권이 들어온다.
function RedeemBox({ account }) {
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)
  const submit = async (e) => {
    e.preventDefault()
    if (busy || !code.trim()) return
    setBusy(true)
    setMsg(null)
    try {
      const r = await redeemCode(code.trim())
      setMsg({ ok: true, text: `선물 코드를 받았어요! ${r.permanent ? '영구 이용권' : `${r.months}개월 이용권`}이 들어왔어요.` })
      setCode('')
      account.refresh?.()
    } catch (err) {
      setMsg({ ok: false, text: err.message })
    } finally {
      setBusy(false)
    }
  }
  return (
    <form className="pm-redeem" onSubmit={submit}>
      <label htmlFor="pm-code">선물 코드가 있나요?</label>
      <div className="pm-redeem-row">
        <input
          id="pm-code"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 20))}
          placeholder="ABCD-EFGH-JKMN"
          autoComplete="off"
          spellCheck="false"
        />
        <button type="submit" className="pm-btn pm-btn--soft" disabled={busy || !code.trim()}>
          {busy ? '확인 중…' : '받기'}
        </button>
      </div>
      {msg && <p className={msg.ok ? 'pm-redeem-ok' : 'pm-error'}>{msg.text}</p>}
    </form>
  )
}

// 운영자가 이용권을 선물하면, 받은 사람이 메이커·편집기를 열 때 한 번 뜨는 알림. 닫으면 서버에 확인했다고 적는다.
export function GiftNotice({ account }) {
  const [closing, setClosing] = useState(false)
  const gift = account.pass?.gift
  if (!gift || closing) return null
  const close = () => {
    setClosing(true)
    ackGift()
      .catch(() => {})
      .finally(() => account.refresh?.())
  }
  return (
    <div className="pm-back" onClick={close}>
      <div className="pm-modal pm-gift" role="dialog" aria-modal="true" aria-labelledby="pm-gift-title" onClick={(e) => e.stopPropagation()}>
        <div className="pm-inner">
          <div className="pm-gift-icon" aria-hidden="true">
            <svg viewBox="0 0 48 48">
              <rect x="7" y="19" width="34" height="23" rx="3" fill="#8b5cf6" />
              <rect x="4" y="13" width="40" height="9" rx="2.5" fill="#a78bfa" />
              <rect x="21" y="13" width="6" height="29" fill="#fde68a" />
              <path d="M24 13c-3-6-10-8-11-4s6 4 11 4Zm0 0c3-6 10-8 11-4s-6 4-11 4Z" fill="none" stroke="#fde68a" strokeWidth="3" strokeLinejoin="round" />
            </svg>
          </div>
          <p className="pm-kicker">
            <GemIcon /> PREMIUM GIFT
          </p>
          <h2 id="pm-gift-title" className="pm-title">
            이용권 선물이 도착했어요
          </h2>
          <blockquote className="pm-gift-msg">{gift.message}</blockquote>
          <p className="pm-lead">
            <b>{passLabel(account.pass)}</b> 동안 저장 무제한, 워터마크 없이 저장, 프리미엄 편집기를 쓸 수 있어요.
          </p>
          <button type="button" className="pm-btn pm-btn--primary pm-btn--big" onClick={close}>
            고마워요, 잘 쓸게요
          </button>
        </div>
      </div>
    </div>
  )
}

// 이용권·결제 문의 창. 저장 횟수를 다 썼을 때, 헤더의 상태 칸을 누를 때 뜬다.
//  reason: 'limit'(최근 7일 저장 횟수를 다 씀 — 체험이면 로그인, 로그인이면 이용권 안내) | 'editor'(편집기는 이용권 필요) | 'info'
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

  const guest = !user
  const title =
    reason === 'limit'
      ? guest
        ? '체험 저장을 이미 썼어요'
        : '이번 주 무료 저장을 다 썼어요'
      : reason === 'editor'
        ? '프리미엄 편집기는 이용권이 필요해요'
        : '프리미엄 이용권'
  const nextText = quota?.nextAt ? <b>{formatKst(quota.nextAt)}부터</b> : '며칠 뒤에'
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
      {reason === 'limit' && guest ? (
        <p className="pm-lead">
          로그인 없이 체험할 땐 {SAVE_WINDOW_DAYS}일에 {GUEST_SAVE_LIMIT}번 저장할 수 있어요. <b>디스코드로 로그인하면 {SAVE_WINDOW_DAYS}일에 {MEMBER_SAVE_LIMIT}번</b>, 이용권이 있으면
          무제한이에요. 적어 둔 일정과 꾸민 내용은 로그인해도 그대로 남아요.
        </p>
      ) : reason === 'limit' ? (
        <p className="pm-lead">
          무료 계정은 {SAVE_WINDOW_DAYS}일 동안 {MEMBER_SAVE_LIMIT}번 저장할 수 있어요. 꾸미기는 계속할 수 있고, {nextText} 한 번이 다시 생겨요. 이용권이 있으면 바로 저장할 수
          있어요.
        </p>
      ) : reason === 'editor' ? (
        <p className="pm-lead">편집기는 이용권이 있는 디스코드 계정만 열려요(체험판 없음). 템플릿 틀 없이 처음부터 직접 그리고 배치해요.</p>
      ) : (
        <p className="pm-lead">저장 횟수 제한 없이, 템플릿 틀 없이 처음부터 직접 디자인하는 편집기까지 쓸 수 있어요.</p>
      )}

      <ul className="pm-features">
        {PREMIUM_FEATURES.map(([t, d, icon, c1, c2], i) => (
          <li key={t} style={{ '--c1': c1, '--c2': c2, '--i': i }}>
            <span className="pm-feat-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d={icon} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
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
            <b>{name}</b> 님은 아직 이용권이 없어요. Patreon으로 후원하면 자동으로 켜지고, 메일로 문의할 땐 디스코드 ID를 알려 주세요.{' '}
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
            <p>{reason === 'limit' ? `로그인하면 바로 ${SAVE_WINDOW_DAYS}일에 ${MEMBER_SAVE_LIMIT}번 저장할 수 있어요. 이용권도 디스코드 계정마다 드려요.` : '이용권은 디스코드 계정마다 드려요.'}</p>
            <LoginButton />
          </div>
        )}
      </div>

      {user && !account.loading && !pass?.owner && <RedeemBox account={account} />}

      {!active && (
        <div className="pm-ask">
          {PATREON_URL && (
            <>
              <p className="pm-ask-title">Patreon으로 후원하고 바로 받기</p>
              <a className="pm-card pm-card--patreon" href={PATREON_URL} target="_blank" rel="noreferrer">
                <span className="pm-patreon-logo" aria-hidden="true">
                  <svg viewBox="0 0 24 24">
                    <circle cx="14.6" cy="9.6" r="6.6" fill="currentColor" />
                    <rect x="3" y="3" width="3.6" height="18" rx="0.6" fill="currentColor" />
                  </svg>
                  <i className="pm-spark pm-spark--a" />
                  <i className="pm-spark pm-spark--b" />
                </span>
                <span className="pm-patreon-text">
                  <strong>
                    Patreon에서 후원하기 <em className="pm-patreon-price">월 $3</em>
                  </strong>
                  <small>후원하는 동안 자동으로 이용권이 켜져요</small>
                </span>
                <span className="pm-patreon-go" aria-hidden="true">
                  <svg viewBox="0 0 16 16" width="16" height="16">
                    <path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </a>
              <ol className="pm-steps">
                <li>Patreon에서 후원하고, Patreon 설정에서 디스코드 계정을 연결해요.</li>
                <li>
                  <a href={PREMIUM_APPLY_URL} target="_blank" rel="noreferrer">
                    서포트 서버
                  </a>
                  에 들어와 있으면 후원자 역할이 자동으로 생겨요.
                </li>
                <li>
                  {user ? '지금 로그인한' : '여기에 로그인할'} 디스코드 계정과 같은 계정이어야 해요. 역할이 생긴 뒤 페이지를 새로 고치면 바로 적용돼요.
                </li>
              </ol>
            </>
          )}
          <p className="pm-ask-title">{PATREON_URL ? 'Patreon을 쓸 수 없다면' : '결제 · 이용권 문의'}</p>
          <a className="pm-card pm-card--mail" href={`mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3.5 5.5h17v13h-17zM3.5 6.5l8.5 6.5 8.5-6.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
            </svg>
            <span>
              <strong>{SUPPORT_EMAIL}</strong>
              <small>메일로 문의 · 디스코드 ID를 적어 주세요</small>
            </span>
          </a>
          <p className="pm-ask-note">다른 방법으로 결제하면 확인한 뒤 계정에 이용권을 넣어 드려요. 그 뒤 페이지를 새로 고치면 바로 적용돼요.</p>
        </div>
      )}
    </div>
  )
}
