import { Link } from 'react-router-dom'
import { useDocumentTitle } from '../../../../hooks/useDocumentTitle'
import { PREMIUM_APPLY_URL } from '../../premiumApply'
import { PassList } from './PremiumParts'
import { BASE_PATH, PRODUCT_PAGES, SOON_DAYS, isSoon, usePremiumAdmin } from './premiumAdmin'
import '../AdminForm.css'
import '../AdminManagePage/AdminManagePage.css'
import '../../components/GuildSettings/GuildSettings.css'
import './AdminPremiumPage.css'

// 「유료 이용권 › 한눈에 보기」: 상품별 이용 현황 카드, 곧 끝나는 이용권, 지금 이용 중인 전체 목록.
// 주기·해지 같은 자세한 관리는 상품별 하위 메뉴(봇 프로필 꾸미기 · 입퇴장 카드 테마)와 서버별 조회에서 한다.
function ProductCard({ page, passes }) {
  const mine = passes.filter((p) => p.product === page.name)
  const active = mine.filter((p) => p.active)
  const permanent = active.filter((p) => p.permanent).length
  const soon = mine.filter(isSoon).length
  const ended = mine.length - active.length
  return (
    <Link to={`${BASE_PATH}/${page.slug}`} className="ap-card">
      <span className="ap-card-head">
        <span className="ap-card-icon" aria-hidden="true">
          {page.icon}
        </span>
        <strong>{page.label}</strong>
      </span>
      <span className="ap-card-big">
        {active.length}
        <small>개 서버 이용 중</small>
      </span>
      <span className="ap-card-meta">
        <span>영구 {permanent}</span>
        <span>기간제 {active.length - permanent}</span>
        <span className={soon ? 'is-warn' : ''}>곧 끝남 {soon}</span>
        <span>만료 {ended}</span>
      </span>
      <span className="ap-card-cta">관리하러 가기 →</span>
    </Link>
  )
}

export default function AdminPremiumPage() {
  useDocumentTitle('유료 이용권', 'Chiyumi')
  const { data, busy, status, post } = usePremiumAdmin()
  const passes = data?.passes ?? []
  const soon = passes.filter(isSoon)
  const active = passes.filter((p) => p.active)
  const serverCount = new Set(active.map((p) => p.guildId)).size

  return (
    <div>
      <p className="eyebrow">Admin · 유료 이용권</p>
      <h1 className="admin-page-title">한눈에 보기</h1>
      <p className="admin-page-desc">
        상품별로 몇 개 서버가 이용 중인지, 곧 끝나는 이용권이 있는지 한 화면에서 봐요. 이용권을 주거나 해지하려면 「💎 유료 이용권」
        메뉴의 상품 화면으로, 서버 하나의 이용권을 모두 보려면 「서버별 조회」로 가요. 내용은 연동된 구글 시트 「유료이용권」 탭에
        서버·상품마다 한 줄로 적혀요.
      </p>

      {status && <p className={`admin-status admin-status--${status.type}`}>{status.text}</p>}
      {!data && !status && <p className="admin-chart-empty">불러오는 중이에요…</p>}

      {data && (
        <>
          <div className="ap-cards">
            {PRODUCT_PAGES.map((page) => (
              <ProductCard key={page.name} page={page} passes={passes} />
            ))}
            <Link to={`${BASE_PATH}/servers`} className="ap-card ap-card--plain">
              <span className="ap-card-head">
                <span className="ap-card-icon" aria-hidden="true">
                  🔎
                </span>
                <strong>서버별 조회</strong>
              </span>
              <span className="ap-card-big">
                {serverCount}
                <small>개 서버가 유료 기능 사용 중</small>
              </span>
              <span className="ap-card-meta">
                <span>서버 하나의 상품별 이용권을 한 번에</span>
              </span>
              <span className="ap-card-cta">서버 고르기 →</span>
            </Link>
          </div>

          <p className="guild-section-title ap-list-title">
            ⏰ 곧 끝나는 이용권 <span className="ap-count">{SOON_DAYS}일 이내 · {soon.length}개</span>
          </p>
          <PassList passes={soon} busy={busy} post={post} showProduct emptyText={`${SOON_DAYS}일 안에 끝나는 이용권이 없어요.`} />

          <p className="guild-section-title ap-list-title">
            ✅ 지금 이용 중 <span className="ap-count">{active.length}개</span>
          </p>
          <PassList passes={active} busy={busy} post={post} showProduct emptyText="지금 이용 중인 이용권이 없어요." />

          <p className="admin-page-desc ap-foot">
            이용자들은 치유미 서포트 디스코드 서버(
            <a href={PREMIUM_APPLY_URL} target="_blank" rel="noreferrer">
              {PREMIUM_APPLY_URL.replace('https://', '')}
            </a>
            )에서 이용권을 신청해요. 끝난 이용권은 상품별 메뉴의 목록에서 볼 수 있어요.
          </p>
        </>
      )}
    </div>
  )
}
