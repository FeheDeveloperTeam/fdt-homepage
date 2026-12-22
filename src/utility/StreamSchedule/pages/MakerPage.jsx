import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import Seo from '../../../components/Seo/Seo'
import { SEO_DATA, SITE_URL } from '../../../seoData'
import Stage from '../components/Stage'
import TemplatePanel from '../components/TemplatePanel'
import SchedulePanel from '../components/SchedulePanel'
import InfoPanel from '../components/InfoPanel'
import StylePanel from '../components/StylePanel'
import Tour from '../components/Tour'
import { PremiumModal } from '../components/Premium'
import { GUEST_SAVE_LIMIT, MEMBER_SAVE_LIMIT, SAVE_WINDOW_DAYS, useAccount } from '../account'
import { tourSeen } from '../tourStore'
import { useScheduleState } from '../useScheduleState'
import { LAYOUT_COUNT, TEMPLATES } from '../templates/registry'
import { SCHEDULE_FAQ, SCHEDULE_NAME, SCHEDULE_PATH } from '../scheduleMeta'

const TABS = [
  { id: 'template', label: '템플릿', icon: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z' },
  { id: 'schedule', label: '일정', icon: 'M4 7h16M4 7v12a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V7M4 7V6a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v1M8 3v4M16 3v4M8 12h3M8 16h6' },
  { id: 'info', label: '정보', icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 20c1.4-3.5 4.4-5 8-5s6.6 1.5 8 5' },
  { id: 'style', label: '꾸미기', icon: 'M12 3a9 9 0 1 0 0 18c1.1 0 1.6-.8 1.6-1.6 0-.9-.6-1.3-.6-2.2 0-1 .8-1.7 1.8-1.7H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3ZM7.5 11.5h.01M10 7.5h.01M15 7.5h.01' },
]

const STEPS = [
  { t: '디자인 고르기', d: `이스포츠·택티컬 HUD·인벤토리처럼 게임 감성 디자인 ${LAYOUT_COUNT}가지 카테고리, 색 조합까지 ${TEMPLATES.length}종. 썸네일에는 내가 적은 일정이 그대로 들어가 있어요.` },
  { t: '일정 적기', d: '요일마다 방송 시간·제목·분류(랭크·시참·대회·합방 등)를 적고, 쉬는 날은 「휴방」만 켜면 돼요. 다음 주에는 버튼 한 번으로 날짜만 넘어가요.' },
  { t: 'PNG로 저장', d: `가로·정사각·세로·스토리 네 가지 크기로 저장하거나 바로 복사해 붙여 넣어요. 꾸미기는 누구나 무제한이고, 저장은 로그인 없이 ${SAVE_WINDOW_DAYS}일에 ${GUEST_SAVE_LIMIT}번 체험, 디스코드로 로그인하면 ${SAVE_WINDOW_DAYS}일에 ${MEMBER_SAVE_LIMIT}번이에요.` },
]

export default function MakerPage() {
  const { state, actions, storageFull } = useScheduleState()
  const [tab, setTab] = useState('template')
  const account = useAccount()
  const [premium, setPremium] = useState(null) // 이용권 창: null | 'limit' | 'info' | 'editor'
  // 처음 들어온 사람에게는 (로그인하지 않아도) 사용법 안내를 꼭 띄운다(건너뛰기 가능). 「사용법」 버튼으로 다시 볼 수 있다.
  const [touring, setTouring] = useState(false)
  const ready = !account.loading
  useEffect(() => {
    if (ready && !tourSeen()) setTouring(true)
  }, [ready])
  const seo = SEO_DATA[SCHEDULE_PATH]

  const structuredData = useMemo(
    () =>
      JSON.stringify([
        {
          '@context': 'https://schema.org',
          '@type': 'WebApplication',
          name: SCHEDULE_NAME,
          alternateName: ['방송 스케줄표 만들기', '스트리머 방송 일정표', '방송 시간표 템플릿'],
          url: `${SITE_URL}${SCHEDULE_PATH}`,
          applicationCategory: 'DesignApplication',
          operatingSystem: 'Web',
          inLanguage: 'ko-KR',
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'KRW' },
          publisher: { '@type': 'Organization', name: 'FeheDeveloperTeam', url: SITE_URL },
        },
        {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: SCHEDULE_FAQ.map((item) => ({
            '@type': 'Question',
            name: item.q,
            acceptedAnswer: { '@type': 'Answer', text: item.a },
          })),
        },
      ]),
    [],
  )

  return (
    <>
      <Seo title={seo.title} description={seo.description} path={SCHEDULE_PATH} />
      <Helmet>
        <script type="application/ld+json">{structuredData}</script>
      </Helmet>

      <section className="sm-intro">
        <div>
          <h1>방송 일정표 메이커</h1>
          <p>
            스트리머를 위한 주간 방송 스케줄표. 벚꽃·단풍 같은 계절, 이슬 맺힌 숲, 노을 바다 같은 자연 테마, 축구·야구·농구 스포츠 테마와 이스포츠 중계 그래픽, 작전 브리핑 HUD, 아케이드 점수판 같은 게임 테마까지
            디자인 {LAYOUT_COUNT}가지 · {TEMPLATES.length}종. 무료로 써요.
          </p>
          <button type="button" className="sm-help-btn" data-tour="help" onClick={() => setTouring(true)}>
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
              <circle cx="12" cy="12" r="9.2" fill="none" stroke="currentColor" strokeWidth="1.9" />
              <path d="M9.6 9.3a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.6M12 17h.01" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
            </svg>
            사용법
          </button>
        </div>
        <Link
          className="sm-premium-cta"
          to={`${SCHEDULE_PATH}/editor`}
          data-tour="premium"
          onClick={(e) => {
            // 이용권이 있으면 편집기로 가고, 없으면(체험·무료) 페이지를 옮기지 않고 이용권 창을 띄운다.
            if (account.loading || account.active) return
            e.preventDefault()
            setPremium('editor')
          }}
        >
          <span className="sm-premium-gem" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22">
              <path d="M6.5 3.5h11l4 5.5L12 21 2.5 9z" fill="currentColor" opacity="0.28" />
              <path d="M6.5 3.5h11l4 5.5L12 21 2.5 9zM2.5 9h19M9 3.5 7.6 9 12 21l4.4-12L15 3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
            </svg>
            <i className="sm-spark sm-spark--a" />
            <i className="sm-spark sm-spark--b" />
          </span>
          <span className="sm-premium-text">
            <b>
              <span className="sm-premium-name">프리미엄 편집기</span> <span className="sm-pro">PRO</span>
            </b>
            <em>템플릿 없이 펜·레이어·효과로 직접 디자인, 저장 무제한</em>
          </span>
          <span className="sm-premium-go" aria-hidden="true">
            <svg viewBox="0 0 16 16" width="16" height="16">
              <path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </Link>
      </section>

      <div className="sm-workspace">
        <aside className="sm-side" aria-label="일정표 편집">
          <div className="sm-tabs" role="tablist" aria-label="편집 메뉴">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                id={`sm-tab-${t.id}`}
                aria-selected={tab === t.id}
                aria-controls="sm-tabpanel"
                className={tab === t.id ? 'is-on' : ''}
                onClick={() => setTab(t.id)}
              >
                <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                  <path d={t.icon} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {t.label}
              </button>
            ))}
          </div>
          <div className="sm-tabpanel" id="sm-tabpanel" role="tabpanel" aria-labelledby={`sm-tab-${tab}`}>
            {tab === 'template' && <TemplatePanel state={state} actions={actions} />}
            {tab === 'schedule' && <SchedulePanel state={state} actions={actions} />}
            {tab === 'info' && <InfoPanel state={state} actions={actions} storageFull={storageFull} />}
            {tab === 'style' && <StylePanel state={state} actions={actions} />}
          </div>
        </aside>
        <Stage state={state} actions={actions} account={account} onLimit={() => setPremium('limit')} onPremium={() => setPremium('info')} />
      </div>

      {touring && <Tour onClose={() => setTouring(false)} setTab={setTab} />}
      {premium && <PremiumModal account={account} reason={premium} onClose={() => setPremium(null)} />}

      <section className="sm-section" aria-labelledby="sm-how">
        <h2 id="sm-how">세 단계면 끝나요</h2>
        <ol className="sm-steps">
          {STEPS.map((s, i) => (
            <li key={s.t}>
              <span className="sm-step-no">{i + 1}</span>
              <h3>{s.t}</h3>
              <p>{s.d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="sm-section" aria-labelledby="sm-faq">
        <h2 id="sm-faq">자주 묻는 질문</h2>
        <div className="sm-faq">
          {SCHEDULE_FAQ.map((item) => (
            <details key={item.q}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  )
}
