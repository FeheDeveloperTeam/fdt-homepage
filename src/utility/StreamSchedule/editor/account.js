import { useCallback, useEffect, useState } from 'react'

// 프리미엄 편집기 이용권 확인. 디스코드로 로그인한 사람마다 관리자가 구글 시트 「일정표이용권」 탭에 준다(api/_lib/schedulePass.js).
export const SUPPORT_EMAIL = 'help@fehe.dev'
export const EDITOR_PATH = '/utility/stream-schedule/editor'

export function useAccount() {
  const [account, setAccount] = useState({ loading: true, user: null, pass: null })
  const refresh = useCallback(() => {
    setAccount((a) => ({ ...a, loading: true }))
    fetch('/api/auth/me?include=schedule-pass', { credentials: 'same-origin' })
      .then((res) => (res.ok ? res.json() : { user: null }))
      .then(({ user }) => setAccount({ loading: false, user: user || null, pass: user?.schedulePass || null }))
      .catch(() => setAccount({ loading: false, user: null, pass: null, offline: true }))
  }, [])
  useEffect(() => {
    refresh()
  }, [refresh])
  return { ...account, active: Boolean(account.pass?.active), refresh }
}

export function passLabel(pass) {
  if (!pass?.active) return '이용권 없음'
  if (pass.permanent) return '영구 이용권'
  return `${pass.endDate}까지 (${pass.daysLeft === 0 ? '오늘까지' : `${pass.daysLeft}일 남음`})`
}
