import { lazy, Suspense, useEffect } from 'react'
import { Route, Routes, Outlet, Navigate, useLocation, useNavigationType, useParams } from 'react-router-dom'
import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/react'
import { NightSky } from './components/Decor/Decor'
import Header from './components/Header/Header'
import Footer from './components/Footer/Footer'
import Home from './pages/Home/Home'
import About from './pages/About/About'
import Services from './pages/Services/Services'
import Projects from './pages/Projects/Projects'
import Contact from './pages/Contact/Contact'
import NotFound from './pages/NotFound/NotFound'
import Status from './pages/Status/Status'
import Privacy from './pages/Privacy/Privacy'
import { YUKIHA_PROFILE_URL } from './externalLinks'

const FeheApp = lazy(() => import('./member/fehe/FeheApp'))
const ChiyumiApp = lazy(() => import('./DiscordBot/Chiyumi/ChiyumiApp'))
const NetworkTestApp = lazy(() => import('./utility/NetworkTest/NetworkTestApp'))
const SuneungApp = lazy(() => import('./utility/Suneung/SuneungApp'))
const StreamScheduleApp = lazy(() => import('./utility/StreamSchedule/StreamScheduleApp'))
const MinecraftWikiApp = lazy(() => import('./wiki/Minecraft/MinecraftWikiApp'))

// 예전 /fehe 경로로 들어오는 북마크/링크를 새 /member/fehe 경로로 보내준다.
function RedirectToMemberFehe() {
  const params = useParams()
  const rest = params['*']
  return <Navigate to={rest ? `/member/fehe/${rest}` : '/member/fehe'} replace />
}

// 사이트 밖 주소로 보낸다. 배포에서는 vercel.json redirects가 먼저 보내고,
// 이 컴포넌트는 사이트 안에서 클라이언트 이동으로 들어온 경우를 맡는다.
function ExternalRedirect({ to }) {
  useEffect(() => {
    window.location.replace(to)
  }, [to])
  return null
}

// 다른 페이지로 넘어가면(링크·navigate) 맨 위에서 시작한다. 뒤로/앞으로 가기(POP)는 브라우저가 위치를 돌려주게 두고,
// 주소에 #앵커가 있으면 그 자리로 가야 하므로 건드리지 않는다.
function ScrollToTop() {
  const { pathname, hash } = useLocation()
  const navType = useNavigationType()
  useEffect(() => {
    if (navType === 'POP' || hash) return
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [pathname, hash, navType])
  return null
}

function MainLayout() {
  return (
    <>
      <NightSky />
      <Header />
      <main>
        <Outlet />
      </main>
      <Footer />
    </>
  )
}

function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/services" element={<Services />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/projects/:category" element={<Projects />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/status" element={<Status />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="*" element={<NotFound />} />
        </Route>
        {/* 유키하 자기소개는 외부 사이트로 옮겼다. 예전 페이지 파일(src/member/yukiha/)은 남겨 두고 라우트만 끊는다. */}
        <Route path="/member/yukiha/*" element={<ExternalRedirect to={YUKIHA_PROFILE_URL} />} />
        <Route
          path="/member/fehe/*"
          element={
            <Suspense fallback={null}>
              <FeheApp />
            </Suspense>
          }
        />
        <Route path="/fehe/*" element={<RedirectToMemberFehe />} />
        <Route
          path="/DiscordBot/Chiyumi/*"
          element={
            <Suspense fallback={null}>
              <ChiyumiApp />
            </Suspense>
          }
        />
        <Route
          path="/utility/network-test/*"
          element={
            <Suspense fallback={null}>
              <NetworkTestApp />
            </Suspense>
          }
        />
        <Route
          path="/utility/suneung/*"
          element={
            <Suspense fallback={null}>
              <SuneungApp />
            </Suspense>
          }
        />
        <Route
          path="/utility/stream-schedule/*"
          element={
            <Suspense fallback={null}>
              <StreamScheduleApp />
            </Suspense>
          }
        />
        <Route
          path="/wiki/minecraft/*"
          element={
            <Suspense fallback={null}>
              <MinecraftWikiApp />
            </Suspense>
          }
        />
      </Routes>
      <Analytics />
      <SpeedInsights />
    </>
  )
}

export default App
