import { useCallback, useEffect, useState } from 'react'
import { callAdminApi } from '../adminApi'

// 개발자 관리자 「유료 이용권」 하위 메뉴(한눈에 보기 · 상품별 관리 · 서버별 조회)가 같이 쓰는 값과 훅.
// 데이터는 연동된 구글 시트 「유료이용권」 탭(api/_lib/premiumSheets.js), API는 /api/admin/coins?resource=premium.
export const API = '/api/admin/coins?resource=premium'
export const BASE_PATH = '/DiscordBot/Chiyumi/admin/premium'
export const PERIODS = [1, 3, 6, 12]
// 「곧 끝남」으로 볼 남은 날 수
export const SOON_DAYS = 7

// 상품별 화면(사이드바 하위 메뉴). name은 시트 「상품」 칸 값(api/_lib/premiumSheets.js PRODUCTS와 같음)
export const PRODUCT_PAGES = [
  {
    name: '봇프로필',
    slug: 'bot-profile',
    label: '봇 프로필 꾸미기',
    icon: '🤖',
    desc: '이 서버에서만 보이는 치유미 이름·프로필 사진·배너·소개글을 바꾸는 기능이에요.',
    revokeNote: '봇 프로필을 꾸며 두었다면 바로 기본 치유미로 돌아가요.',
  },
  {
    name: '입퇴장카드',
    slug: 'welcome-card',
    label: '입퇴장 카드 테마',
    icon: '🎨',
    desc: '입퇴장 이미지 카드의 유료 테마(벚꽃 핑크·밤하늘·민트)와 움직이는 GIF 템플릿(벚꽃 흩날림·눈 오는 날·축하 파티·반짝이는 별밤)을 쓰는 기능이에요. 크림 테마는 무료예요.',
    revokeNote: '입퇴장 카드가 유료 테마였다면 다음 알림부터 크림(무료) 테마로 나가요.',
  },
]

export const productPage = (name) => PRODUCT_PAGES.find((p) => p.name === name) ?? { name, label: name, icon: '💎', slug: '' }
export const productPath = (name, guildId) => {
  const page = productPage(name)
  return `${BASE_PATH}/${page.slug}${guildId ? `?guild=${guildId}` : ''}`
}

export function addMonths(ymd, months) {
  const [y, m, d] = ymd.split('-').map(Number)
  const lastDay = new Date(Date.UTC(y, m - 1 + months + 1, 0)).getUTCDate()
  return new Date(Date.UTC(y, m - 1 + months, Math.min(d, lastDay))).toISOString().slice(0, 10)
}

export function passText(pass) {
  if (pass.permanent) return '영구 이용권'
  if (!pass.endDate) return '기간 정보 없음'
  if (!pass.active) return `만료됨 · ${pass.endDate}`
  return `기간제 · ${pass.endDate}까지 (${pass.daysLeft === 0 ? '오늘까지' : `${pass.daysLeft}일 남음`})`
}

export const isSoon = (pass) => pass.active && !pass.permanent && pass.daysLeft != null && pass.daysLeft <= SOON_DAYS

// 이용권 목록을 불러오고(GET), 주기·연장·해지(POST) 후 새 목록으로 바꾼다
export function usePremiumAdmin() {
  const [data, setData] = useState(null)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState(null)

  useEffect(() => {
    callAdminApi(API)
      .then(setData)
      .catch((err) => setStatus({ type: 'error', text: err.message }))
  }, [])

  const post = useCallback(async (body, doneText) => {
    setBusy(true)
    setStatus(null)
    try {
      const next = await callAdminApi(API, { method: 'POST', body: JSON.stringify(body) })
      setData(next)
      setStatus({ type: 'success', text: doneText })
      return true
    } catch (err) {
      setStatus({ type: 'error', text: err.message })
      return false
    } finally {
      setBusy(false)
    }
  }, [])

  return { data, busy, status, setStatus, post }
}
