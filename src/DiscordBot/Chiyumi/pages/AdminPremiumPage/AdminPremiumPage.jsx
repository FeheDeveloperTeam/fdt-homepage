import { Link } from 'react-router-dom'
import { useDocumentTitle } from '../../../../hooks/useDocumentTitle'
import { PREMIUM_APPLY_URL } from '../../premiumApply'
import { GrantForm, PassList } from './PremiumParts'
import { BASE_PATH, PRODUCT_PAGES, SOON_DAYS, isSoon, usePremiumAdmin } from './premiumAdmin'
import '../AdminForm.css'
import '../AdminManagePage/AdminManagePage.css'
import '../../components/GuildSettings/GuildSettings.css'
import './AdminPremiumPage.css'

// 「💎 유료 이용권 › 유료 대시보드」: 상품별 현황 카드, 「한 번에 주기」(서버 하나에 여러 상품을 같은 기간으로),
// 곧 끝나는 이용권, 지금 이용 중인 전체 목록. 상품 하나만 자세히 다루는 건 상품별 하위 메뉴에서 한다.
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
      <span className="ap-card-cta">이 상품만 관리하기 →</span>
    </Link>
  )
}

export default function AdminPremiumPage() {
  useDocumentTitle('유료 대시보드', 'Chiyumi')
  const { data, busy, status, setStatus, post } = usePremiumAdmin()
  const passes = data?.passes ?? []
  const soon = passes.filter(isSoon)
  const active = passes.filter((p) => p.active)

  return (
    <div>
      <p className="eyebrow">Admin · 유료 이용권</p>
      <h1 className="admin-page-title">유료 대시보드</h1>
      <p className="admin-page-desc">
        유료 기능 현황을 보고, 서버 하나에 여러 상품 이용권을 한 번에 줄 수 있어요. 상품 하나만 자세히 보려면 카드를 눌러요.
      </p>

      {!data && !status && <p className="admin-chart-empty">불러오는 중이에요…</p>}

      <div className="ap-cards">
        {PRODUCT_PAGES.map((page) => (
          <ProductCard key={page.name} page={page} passes={passes} />
        ))}
      </div>

      <section className="ap-panel">
        <p className="guild-section-title">⚡ 한 번에 주기</p>
        <p className="guild-section-desc">서버를 고르고 줄 상품을 체크하면, 같은 기간으로 한꺼번에 줘요.</p>
        <GrantForm data={data} busy={busy} post={post} setStatus={setStatus} />
      </section>

      {status && <p className={`admin-status admin-status--${status.type}`}>{status.text}</p>}

      {data && (
        <>
          <p className="guild-section-title ap-list-title">
            ⏰ 곧 끝나는 이용권 <span className="ap-count">{SOON_DAYS}일 이내 · {soon.length}개</span>
          </p>
          <PassList passes={soon} busy={busy} post={post} showProduct emptyText={`${SOON_DAYS}일 안에 끝나는 이용권이 없어요.`} />

          <p className="guild-section-title ap-list-title">
            ✅ 지금 이용 중 <span className="ap-count">{active.length}개</span>
          </p>
          <PassList passes={active} busy={busy} post={post} showProduct emptyText="지금 이용 중인 이용권이 없어요." />

          <p className="admin-page-desc ap-foot">
            이용자 신청은 치유미 서포트 디스코드 서버(
            <a href={PREMIUM_APPLY_URL} target="_blank" rel="noreferrer">
              {PREMIUM_APPLY_URL.replace('https://', '')}
            </a>
            )로 들어와요. 끝난 이용권은 상품별 메뉴의 「만료」 목록에서 볼 수 있어요. 내용은 구글 시트 「유료이용권」 탭에 서버·상품마다 한
            줄로 적혀요.
          </p>
        </>
      )}
    </div>
  )
}
