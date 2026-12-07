import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useDocumentTitle } from '../../../../hooks/useDocumentTitle'
import { GrantForm, PassList } from './PremiumParts'
import { isSoon, productPage, usePremiumAdmin } from './premiumAdmin'
import '../AdminForm.css'
import '../AdminManagePage/AdminManagePage.css'
import '../../components/GuildSettings/GuildSettings.css'
import './AdminPremiumPage.css'

// 「유료 이용권 › 봇 프로필 꾸미기 / 입퇴장 카드 테마」: 상품 하나만 다루는 화면 — 위에 주기 양식, 아래에 그 상품 이용권 목록(필터).
// ?guild=서버ID로 들어오면 양식에서 그 서버를 미리 골라 둔다(서버별 조회에서 「여기서 주기」).
const FILTERS = [
  ['active', '이용 중'],
  ['soon', '곧 끝남'],
  ['ended', '만료'],
  ['all', '전체'],
]

export default function AdminPremiumProductPage({ product }) {
  const page = productPage(product)
  useDocumentTitle(`${page.label} 이용권`, 'Chiyumi')
  const [params] = useSearchParams()
  const { data, busy, status, setStatus, post } = usePremiumAdmin()
  const [filter, setFilter] = useState('active')

  const mine = (data?.passes ?? []).filter((p) => p.product === product)
  const counts = {
    active: mine.filter((p) => p.active).length,
    soon: mine.filter(isSoon).length,
    ended: mine.filter((p) => !p.active).length,
    all: mine.length,
  }
  const shown = mine.filter((p) => (filter === 'active' ? p.active : filter === 'soon' ? isSoon(p) : filter === 'ended' ? !p.active : true))

  return (
    <div>
      <p className="eyebrow">Admin · 유료 이용권</p>
      <h1 className="admin-page-title">
        <span aria-hidden="true">{page.icon}</span> {page.label}
      </h1>
      <p className="admin-page-desc">
        {page.desc} 서버마다 영구 또는 기간제로 주고, 연장하거나 해지해요.
        {page.revokeNote && <span className="ap-note"> 해지하거나 기간이 끝나면: {page.revokeNote}</span>}
      </p>

      <section className="ap-panel">
        <p className="guild-section-title">이용권 주기</p>
        <GrantForm
          key={params.get('guild') || 'none'}
          data={data}
          product={product}
          busy={busy}
          post={post}
          setStatus={setStatus}
          initialGuild={params.get('guild') || ''}
        />
      </section>

      {status && <p className={`admin-status admin-status--${status.type}`}>{status.text}</p>}

      <div className="ap-list-head">
        <p className="guild-section-title">이용권 목록</p>
        <div className="ap-segment ap-filter" role="tablist" aria-label="목록 거르기">
          {FILTERS.map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={filter === value}
              className={`ap-segment-btn${filter === value ? ' is-active' : ''}`}
              onClick={() => setFilter(value)}
            >
              {label} <span className="ap-count">{counts[value]}</span>
            </button>
          ))}
        </div>
      </div>
      {!data && !status && <p className="admin-chart-empty">불러오는 중이에요…</p>}
      {data && (
        <PassList
          passes={shown}
          busy={busy}
          post={post}
          emptyText={filter === 'all' ? `아직 ${page.label} 이용권을 준 서버가 없어요.` : '해당하는 이용권이 없어요.'}
        />
      )}
    </div>
  )
}
