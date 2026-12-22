import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useLocation } from 'react-router-dom'
import { SCHEDULE_NAME, SCHEDULE_PATH } from '../scheduleMeta'
import { statusLabel, useAccount, userNameOf } from '../account'
import { GemIcon, LoginButton, PremiumModal } from './Premium'

export function LogoMark({ size = 28 }) {
  return (
    <svg className="sm-logo-mark" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect x="3" y="5.5" width="26" height="23" rx="6" fill="var(--accent)" />
      <rect x="3" y="5.5" width="26" height="8" rx="4" fill="var(--logo-top)" />
      <rect x="9" y="2.5" width="2.6" height="6" rx="1.3" fill="var(--ink)" />
      <rect x="20.4" y="2.5" width="2.6" height="6" rx="1.3" fill="var(--ink)" />
      <rect x="8" y="17" width="4" height="3.4" rx="1" fill="#fff" opacity="0.55" />
      <rect x="14" y="17" width="4" height="3.4" rx="1" fill="#fff" opacity="0.55" />
      <rect x="8" y="22.2" width="4" height="3.4" rx="1" fill="#fff" opacity="0.55" />
      <circle cx="22" cy="21.8" r="4" fill="#ff3b4f" stroke="#fff" strokeWidth="1.6" />
    </svg>
  )
}

function Avatar({ user, size = 30 }) {
  const [broken, setBroken] = useState(false)
  if (user.avatar && !broken) {
    return <img className="sm-avatar" src={user.avatar} alt="" width={size} height={size} onError={() => setBroken(true)} />
  }
  return (
    <span className="sm-avatar sm-avatar--empty" style={{ width: size, height: size }} aria-hidden="true">
      {userNameOf(user).slice(0, 1)}
    </span>
  )
}

// 오른쪽: 로그인 전에는 체험 저장 상태 + 로그인 버튼, 로그인하면 이용권·저장 상태 + 프로필(누르면 계정 메뉴)
function AccountArea() {
  const account = useAccount()
  const { pathname } = useLocation()
  const [menu, setMenu] = useState(false)
  const [premium, setPremium] = useState(false)
  const wrapRef = useRef(null)

  useEffect(() => {
    if (!menu) return undefined
    const close = (e) => {
      if (!wrapRef.current?.contains(e.target)) setMenu(false)
    }
    const onKey = (e) => e.key === 'Escape' && setMenu(false)
    document.addEventListener('pointerdown', close)
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', close)
      window.removeEventListener('keydown', onKey)
    }
  }, [menu])

  if (account.loading) return <span className="sm-account-skel" aria-hidden="true" />
  if (!account.user) {
    const guestUsed = account.quota?.canSave === false
    return (
      <div className="sm-account">
        {account.quota && (
          <button type="button" className={`sm-status${guestUsed ? ' is-used' : ''}`} onClick={() => setPremium(true)} title="저장 횟수·이용권 안내">
            <span>{statusLabel(account)}</span>
          </button>
        )}
        <LoginButton className="sm-header-login" next={pathname}>
          로그인
        </LoginButton>
        {premium &&
          createPortal(
            <PremiumModal account={account} reason={guestUsed ? 'limit' : 'info'} onClose={() => setPremium(false)} />,
            document.querySelector('.schedule-app') || document.body,
          )}
      </div>
    )
  }

  const { user, active, quota } = account
  const used = !active && quota?.canSave === false
  return (
    <div className="sm-account" ref={wrapRef}>
      <button type="button" className={`sm-status${active ? ' is-pro' : ''}${used ? ' is-used' : ''}`} onClick={() => setPremium(true)} title="이용권·저장 안내">
        {active && <GemIcon />}
        <span>{statusLabel(account)}</span>
      </button>
      <button type="button" className="sm-profile" onClick={() => setMenu((m) => !m)} aria-expanded={menu} aria-haspopup="menu">
        <Avatar user={user} />
        <span className="sm-profile-name">{userNameOf(user)}</span>
        <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
          <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {menu && (
        <div className="sm-menu" role="menu">
          <div className="sm-menu-head">
            <Avatar user={user} size={40} />
            <div>
              <strong>{userNameOf(user)}</strong>
              <small>ID {user.id}</small>
            </div>
          </div>
          <p className="sm-menu-status">{statusLabel(account)}</p>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setMenu(false)
              setPremium(true)
            }}
          >
            {active ? '이용권 정보' : '프리미엄 이용권'}
          </button>
          {pathname !== `${SCHEDULE_PATH}/editor` && (
            <Link
              role="menuitem"
              to={`${SCHEDULE_PATH}/editor`}
              onClick={(e) => {
                setMenu(false)
                // 이용권이 없으면 잠금 페이지로 넘어가지 않고 이용권 창을 띄운다.
                if (!active) {
                  e.preventDefault()
                  setPremium('editor')
                }
              }}
            >
              프리미엄 편집기
            </Link>
          )}
          {user.isAdmin && pathname !== `${SCHEDULE_PATH}/admin` && (
            <Link role="menuitem" to={`${SCHEDULE_PATH}/admin`} onClick={() => setMenu(false)}>
              운영자 · 이용권 선물·관리
            </Link>
          )}
          <a role="menuitem" className="is-out" href={`/api/auth/logout?next=${encodeURIComponent(pathname)}`}>
            로그아웃
          </a>
        </div>
      )}
      {/* 헤더는 sticky·blur라 안쪽의 fixed 창이 헤더 높이에 갇힌다. 앱 루트(.schedule-app, 스타일 범위)로 꺼내 띄운다. */}
      {premium &&
        createPortal(<PremiumModal account={account} reason={premium === 'editor' ? 'editor' : 'info'} onClose={() => setPremium(false)} />, document.querySelector('.schedule-app') || document.body)}
    </div>
  )
}

export default function Header() {
  return (
    <header className="sm-header">
      <div className="sm-header-inner">
        <Link className="sm-back" to="/projects/general">
          ← FDT
        </Link>
        <span className="sm-header-divider" aria-hidden="true" />
        <Link className="sm-logo" to={SCHEDULE_PATH}>
          <LogoMark />
          <span>{SCHEDULE_NAME}</span>
        </Link>
        <div className="sm-header-right">
          <AccountArea />
        </div>
      </div>
    </header>
  )
}
