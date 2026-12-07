import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useDocumentTitle } from '../../../../hooks/useDocumentTitle'
import { PassActions } from './PremiumParts'
import { PRODUCT_PAGES, isSoon, passText, productPath, usePremiumAdmin } from './premiumAdmin'
import '../AdminForm.css'
import '../AdminManagePage/AdminManagePage.css'
import '../../components/GuildSettings/GuildSettings.css'
import './AdminPremiumPage.css'

// 「유료 이용권 › 서버별 조회」: 서버를 하나 고르면 상품마다 이용권 상태를 카드로 보여 주고, 바로 연장·해지하거나
// 상품 화면으로 넘어가 이용권을 줄 수 있다. 서버 목록은 치유미가 들어가 있는 서버 + 시트에만 남은 서버(봇 없음).
export default function AdminPremiumGuildPage() {
  useDocumentTitle('서버별 이용권', 'Chiyumi')
  const [params, setParams] = useSearchParams()
  const guildId = params.get('guild') || ''
  const { data, busy, status, post } = usePremiumAdmin()
  const [query, setQuery] = useState('')

  // 봇이 있는 서버 + 이용권 기록만 남은 서버를 한 목록으로(이용권 있는 서버를 위로)
  const servers = useMemo(() => {
    if (!data) return []
    const map = new Map(data.guilds.map((g) => [g.id, { ...g, botPresent: true, passes: [] }]))
    for (const pass of data.passes) {
      if (!map.has(pass.guildId)) map.set(pass.guildId, { id: pass.guildId, name: pass.name, icon: pass.icon, botPresent: false, passes: [] })
      map.get(pass.guildId).passes.push(pass)
    }
    return [...map.values()].sort(
      (a, b) =>
        b.passes.some((p) => p.active) - a.passes.some((p) => p.active) || b.passes.length - a.passes.length || a.name.localeCompare(b.name, 'ko'),
    )
  }, [data])

  const q = query.trim().toLowerCase()
  const filtered = q ? servers.filter((s) => s.name.toLowerCase().includes(q) || s.id.includes(q)) : servers
  const selected = servers.find((s) => s.id === guildId) ?? null
  const pick = (id) => setParams(id ? { guild: id } : {})

  return (
    <div>
      <p className="eyebrow">Admin · 유료 이용권</p>
      <h1 className="admin-page-title">
        <span aria-hidden="true">🔎</span> 서버별 조회
      </h1>
      <p className="admin-page-desc">
        서버 하나를 골라 상품마다 이용권 상태를 한 번에 봐요. 여기서 바로 연장·영구 전환·해지를 하거나, 「이 서버에 주기」로 상품 화면에서 새로
        줄 수 있어요.
      </p>

      {status && <p className={`admin-status admin-status--${status.type}`}>{status.text}</p>}
      {!data && !status && <p className="admin-chart-empty">불러오는 중이에요…</p>}

      {data && (
        <div className="ap-guild-layout">
          <div className="ap-guild-picker">
            <input
              type="search"
              className="ap-search"
              placeholder="서버 이름이나 ID로 찾기"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="서버 찾기"
            />
            <div className="ap-guild-list" role="listbox" aria-label="서버 목록">
              {filtered.length === 0 && <p className="admin-chart-empty ap-empty">찾는 서버가 없어요.</p>}
              {filtered.map((s) => {
                const activeCount = s.passes.filter((p) => p.active).length
                return (
                  <button
                    key={s.id}
                    type="button"
                    role="option"
                    aria-selected={s.id === guildId}
                    className={`ap-guild-item${s.id === guildId ? ' is-active' : ''}`}
                    onClick={() => pick(s.id)}
                  >
                    {s.icon ? <img src={s.icon} alt="" /> : <span className="ap-fallback">{s.name.slice(0, 1)}</span>}
                    <span className="ap-guild-name">{s.name}</span>
                    {activeCount > 0 && <span className="ap-guild-gem">💎 {activeCount}</span>}
                    {!s.botPresent && <span className="ap-guild-off">봇 없음</span>}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="ap-guild-detail">
            {!selected ? (
              <p className="admin-chart-empty ap-empty">왼쪽에서 서버를 고르세요.</p>
            ) : (
              <>
                <div className="ap-guild-title">
                  {selected.icon ? <img src={selected.icon} alt="" /> : <span className="ap-fallback">{selected.name.slice(0, 1)}</span>}
                  <div>
                    <strong>{selected.name}</strong>
                    <span>
                      {selected.id}
                      {!selected.botPresent && ' · 치유미가 이 서버에 없어요'}
                    </span>
                  </div>
                </div>
                <div className="ap-product-cards">
                  {PRODUCT_PAGES.map((page) => {
                    const pass = selected.passes.find((p) => p.product === page.name)
                    const state = !pass ? 'none' : pass.permanent ? 'forever' : !pass.active ? 'ended' : isSoon(pass) ? 'soon' : 'on'
                    return (
                      <div key={page.name} className={`ap-product-card is-${state}`}>
                        <p className="ap-product-card-head">
                          <span aria-hidden="true">{page.icon}</span> {page.label}
                        </p>
                        <p className="ap-product-card-state">
                          {!pass ? '이용권 없음' : passText(pass)}
                        </p>
                        {pass?.memo && <p className="ap-product-card-memo">{pass.memo}</p>}
                        <div className="ap-product-card-actions">
                          {pass && <PassActions pass={{ ...pass, name: selected.name }} busy={busy} post={post} />}
                          <Link to={productPath(page.name, selected.id)} className="admin-btn admin-btn--accent ap-give">
                            {pass?.active ? '기간·종류 바꾸기' : '이 서버에 주기'}
                          </Link>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
