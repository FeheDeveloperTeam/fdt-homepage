import { lazy, Suspense } from 'react'
import { Routes, Route } from 'react-router-dom'
import { useFavicon } from '../../hooks/useFavicon'
import chiyumiPhoto from '../../assets/images/projects/chiyumi.png'
import Header from './components/Header/Header'
import Footer from './components/Footer/Footer'
import HomePage from './pages/HomePage/HomePage'
import ServersPage from './pages/ServersPage/ServersPage'
import TermsPage from './pages/TermsPage/TermsPage'
import TermsPageEn from './pages/TermsPage/TermsPageEn'
import PrivacyPage from './pages/PrivacyPage/PrivacyPage'
import PrivacyPageEn from './pages/PrivacyPage/PrivacyPageEn'
import ErrorsPage from './pages/ErrorsPage/ErrorsPage'
import ValorantDemoPage from './pages/ValorantDemoPage/ValorantDemoPage'
import NotFoundPage from './pages/NotFoundPage/NotFoundPage'
import './index.css'

const AdminLayout = lazy(() => import('./pages/AdminLayout/AdminLayout'))
const AdminOverviewPage = lazy(() => import('./pages/AdminOverviewPage/AdminOverviewPage'))
const AdminRestrictPage = lazy(() => import('./pages/AdminRestrictPage/AdminRestrictPage'))
const AdminUnrestrictPage = lazy(() => import('./pages/AdminUnrestrictPage/AdminUnrestrictPage'))
const AdminCheckPage = lazy(() => import('./pages/AdminCheckPage/AdminCheckPage'))
const AdminManagePage = lazy(() => import('./pages/AdminManagePage/AdminManagePage'))
const AdminSheetPage = lazy(() => import('./pages/AdminSheetPage/AdminSheetPage'))
const AdminCoinCheckPage = lazy(() => import('./pages/AdminCoinCheckPage/AdminCoinCheckPage'))
const AdminCoinAdjustPage = lazy(() => import('./pages/AdminCoinAdjustPage/AdminCoinAdjustPage'))
const AdminPremiumPage = lazy(() => import('./pages/AdminPremiumPage/AdminPremiumPage'))
const AdminPremiumProductPage = lazy(() => import('./pages/AdminPremiumPage/AdminPremiumProductPage'))
const AdminSchedulePassPage = lazy(() => import('./pages/AdminPremiumPage/AdminSchedulePassPage'))
const GuildLayout = lazy(() => import('./pages/GuildLayout/GuildLayout'))
const GuildOverviewPage = lazy(() => import('./pages/GuildOverviewPage/GuildOverviewPage'))
const GuildLogPage = lazy(() => import('./pages/GuildLogPage/GuildLogPage'))
const GuildWelcomePage = lazy(() => import('./pages/GuildWelcomePage/GuildWelcomePage'))
const GuildTicketPage = lazy(() => import('./pages/GuildTicketPage/GuildTicketPage'))
const GuildWarnPage = lazy(() => import('./pages/GuildWarnPage/GuildWarnPage'))
const GuildModerationPage = lazy(() => import('./pages/GuildModerationPage/GuildModerationPage'))
const GuildCensorPage = lazy(() => import('./pages/GuildCensorPage/GuildCensorPage'))
const GuildWordchainPage = lazy(() => import('./pages/GuildWordchainPage/GuildWordchainPage'))
const GuildStreamAlertPage = lazy(() => import('./pages/GuildStreamAlertPage/GuildStreamAlertPage'))
const GuildProfilePage = lazy(() => import('./pages/GuildProfilePage/GuildProfilePage'))
const GuildWelcomeCardPage = lazy(() => import('./pages/GuildWelcomeCardPage/GuildWelcomeCardPage'))

export default function ChiyumiApp() {
  useFavicon(chiyumiPhoto)

  return (
    <div className="chiyumi-app">
      <Header />
      <main className="chiyumi-main">
        <Suspense fallback={null}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminOverviewPage />} />
              <Route path="restrict" element={<AdminRestrictPage />} />
              <Route path="unrestrict" element={<AdminUnrestrictPage />} />
              <Route path="check" element={<AdminCheckPage />} />
              <Route path="admins" element={<AdminManagePage />} />
              <Route path="sheets" element={<AdminSheetPage />} />
              <Route path="coins/check" element={<AdminCoinCheckPage />} />
              <Route path="coins/adjust" element={<AdminCoinAdjustPage />} />
              <Route path="premium" element={<AdminPremiumPage />} />
              <Route path="premium/bot-profile" element={<AdminPremiumProductPage key="봇프로필" product="봇프로필" />} />
              <Route path="premium/welcome-card" element={<AdminPremiumProductPage key="입퇴장카드" product="입퇴장카드" />} />
              <Route path="premium/stream-schedule" element={<AdminSchedulePassPage />} />
            </Route>
            <Route path="/servers" element={<ServersPage />} />
            <Route path="/servers/:guildId" element={<GuildLayout />}>
              <Route index element={<GuildOverviewPage />} />
              <Route path="log" element={<GuildLogPage />} />
              <Route path="welcome" element={<GuildWelcomePage />} />
              <Route path="ticket" element={<GuildTicketPage />} />
              <Route path="warn" element={<GuildWarnPage />} />
              <Route path="moderation" element={<GuildModerationPage />} />
              <Route path="censor" element={<GuildCensorPage />} />
              <Route path="wordchain" element={<GuildWordchainPage />} />
              <Route path="streamalert" element={<GuildStreamAlertPage />} />
              <Route path="profile" element={<GuildProfilePage />} />
              <Route path="welcome-card" element={<GuildWelcomeCardPage />} />
            </Route>
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/terms/en" element={<TermsPageEn />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/privacy/en" element={<PrivacyPageEn />} />
            <Route path="/errors" element={<ErrorsPage />} />
            <Route path="/valorant" element={<ValorantDemoPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
    </div>
  )
}
