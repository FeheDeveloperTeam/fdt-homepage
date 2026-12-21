import { Suspense, lazy, useEffect } from 'react'
import { Navigate, Route, Routes, useSearchParams } from 'react-router-dom'
import Header from './components/Header'
import Footer from './components/Footer'
import MakerPage from './pages/MakerPage'
import { GiftNotice } from './components/Premium'
import { ensureFonts } from './fonts'
import { AccountContext, useAccountState } from './account'
import { SCHEDULE_PATH } from './scheduleMeta'
import './index.css'

// 템플릿 점검 화면은 개발 모드에서만 쓴다. 배포 빌드에서는 이 import 자체가 빠진다.
// 프리미엄 편집기는 따로 불러온다(메이커만 쓰는 사람은 받지 않음).
const EditorPage = lazy(() => import('./pages/EditorPage'))
// 운영자 화면(이용권 선물·관리)도 따로 불러온다.
const AdminPage = lazy(() => import('./pages/AdminPage'))

const QaView = import.meta.env.DEV ? lazy(() => import('./components/QaView')) : null

export default function StreamScheduleApp() {
  const [params] = useSearchParams()
  const account = useAccountState()

  // 도구 화면 글꼴(Pretendard)을 먼저 붙인다. 템플릿 글꼴은 그 템플릿이 보일 때 붙는다.
  useEffect(() => {
    ensureFonts(['pretendard'])
  }, [])

  // 탭 아이콘을 일정표 아이콘(달력 + 방송 표시, SVG)으로 바꾸고 나가면 되돌린다. type도 함께 바꿔야 SVG로 읽는다.
  useEffect(() => {
    const link = document.querySelector('link[rel="icon"]')
    if (!link) return undefined
    const original = { href: link.href, type: link.type }
    link.type = 'image/svg+xml'
    link.href = '/stream-schedule-icon.svg'
    return () => {
      link.type = original.type
      link.href = original.href
    }
  }, [])

  if (QaView && params.get('qa')) {
    return (
      <Suspense fallback={null}>
        <QaView params={params} />
      </Suspense>
    )
  }

  return (
    <AccountContext.Provider value={account}>
    <div className="schedule-app">
      <Header />
      <main className="sm-main">
        <Routes>
          <Route path="/" element={<MakerPage />} />
          <Route
            path="/editor"
            element={
              <Suspense fallback={<p className="sm-loading">편집기를 불러오는 중…</p>}>
                <EditorPage />
              </Suspense>
            }
          />
          <Route
            path="/admin"
            element={
              <Suspense fallback={<p className="sm-loading">불러오는 중…</p>}>
                <AdminPage />
              </Suspense>
            }
          />
          <Route path="*" element={<Navigate to={SCHEDULE_PATH} replace />} />
        </Routes>
      </main>
      <Footer />
      {/* 운영자가 선물한 이용권이 있으면 한 번 알린다 */}
      <GiftNotice account={account} />
    </div>
    </AccountContext.Provider>
  )
}
