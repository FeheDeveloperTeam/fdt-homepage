import { Suspense, lazy, useEffect } from 'react'
import { Navigate, Route, Routes, useSearchParams } from 'react-router-dom'
import Header from './components/Header'
import Footer from './components/Footer'
import MakerPage from './pages/MakerPage'
import { ensureFonts } from './fonts'
import { SCHEDULE_PATH } from './scheduleMeta'
import './index.css'

// 템플릿 점검 화면은 개발 모드에서만 쓴다. 배포 빌드에서는 이 import 자체가 빠진다.
const QaView = import.meta.env.DEV ? lazy(() => import('./components/QaView')) : null

export default function StreamScheduleApp() {
  const [params] = useSearchParams()

  // 도구 화면 글꼴(Pretendard)을 먼저 붙인다. 템플릿 글꼴은 그 템플릿이 보일 때 붙는다.
  useEffect(() => {
    ensureFonts(['pretendard'])
  }, [])

  if (QaView && params.get('qa')) {
    return (
      <Suspense fallback={null}>
        <QaView params={params} />
      </Suspense>
    )
  }

  return (
    <div className="schedule-app">
      <Header />
      <main className="sm-main">
        <Routes>
          <Route path="/" element={<MakerPage />} />
          <Route path="*" element={<Navigate to={SCHEDULE_PATH} replace />} />
        </Routes>
      </main>
      <Footer />
    </div>
  )
}
