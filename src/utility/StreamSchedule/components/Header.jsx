import { Link } from 'react-router-dom'
import { SCHEDULE_NAME, SCHEDULE_PATH } from '../scheduleMeta'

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
        <p className="sm-header-note">
          <span>무료</span>
          <span>디스코드 로그인</span>
          <span>워터마크 없음</span>
        </p>
      </div>
    </header>
  )
}
