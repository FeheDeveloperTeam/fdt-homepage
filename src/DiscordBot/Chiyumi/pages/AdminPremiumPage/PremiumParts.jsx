import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { PERIODS, addMonths, passText, productPage, isSoon, BASE_PATH } from './premiumAdmin'

// 이용권 한 줄의 버튼: 기간제면 +1개월·영구로, 이용 중이면 해지, 끝났으면 1개월 다시 주기
export function PassActions({ pass, busy, post }) {
  const page = productPage(pass.product)
  function revoke() {
    if (!window.confirm(`${pass.name} ${page.label} 이용권을 해지할까요?\n${page.revokeNote ?? ''}`)) return
    post({ action: 'revoke', guildId: pass.guildId, product: pass.product }, `${pass.name} ${page.label} 이용권을 해지했어요.`)
  }
  return (
    <div className="ap-row-actions">
      {!pass.permanent && (
        <button
          type="button"
          className="admin-btn admin-btn--neutral"
          disabled={busy}
          onClick={() =>
            post(
              { action: 'grant', guildId: pass.guildId, product: pass.product, type: 'period', months: 1 },
              `${pass.name} ${page.label} 이용권을 1개월 ${pass.active ? '연장' : '다시 줬'}어요.`,
            )
          }
        >
          {pass.active ? '+1개월' : '1개월 다시 주기'}
        </button>
      )}
      {!pass.permanent && (
        <button
          type="button"
          className="admin-btn admin-btn--neutral"
          disabled={busy}
          onClick={() =>
            post(
              { action: 'grant', guildId: pass.guildId, product: pass.product, type: 'permanent' },
              `${pass.name} ${page.label} 이용권을 영구로 바꿨어요.`,
            )
          }
        >
          영구로
        </button>
      )}
      {pass.active && (
        <button type="button" className="admin-btn admin-btn--danger" disabled={busy} onClick={revoke}>
          해지
        </button>
      )}
    </div>
  )
}

// 이용권 목록. showProduct: 상품 배지 표시(여러 상품을 섞어 보일 때)
export function PassList({ passes, busy, post, showProduct = false, emptyText = '이용권이 없어요.' }) {
  if (!passes.length) return <p className="admin-chart-empty ap-empty">{emptyText}</p>
  return (
    <div className="admin-list ap-list">
      {passes.map((pass) => (
        <div className={`admin-list-row${pass.active ? '' : ' ap-row--ended'}`} key={`${pass.guildId}|${pass.product}`}>
          {pass.icon ? (
            <img src={pass.icon} alt="" className="admin-list-avatar" />
          ) : (
            <span className="admin-list-avatar ap-fallback">{pass.name.slice(0, 1)}</span>
          )}
          <div className="admin-list-info">
            <span className="admin-list-name">
              <Link to={`${BASE_PATH}/servers?guild=${pass.guildId}`} className="ap-server-link" title="이 서버의 이용권 모두 보기">
                {pass.name}
              </Link>
              {showProduct && <span className="ap-badge ap-badge--product">{productPage(pass.product).label}</span>}
              <span className={`ap-badge${pass.permanent ? ' ap-badge--forever' : !pass.active ? ' ap-badge--ended' : isSoon(pass) ? ' ap-badge--soon' : ''}`}>
                {pass.permanent ? '영구' : !pass.active ? '만료' : isSoon(pass) ? '곧 끝남' : '기간제'}
              </span>
              {!pass.botPresent && <span className="ap-badge ap-badge--ended">봇 없음</span>}
            </span>
            <span className="admin-list-id">
              {pass.guildId} · {passText(pass)}
              {pass.memo && ` · ${pass.memo}`}
            </span>
          </div>
          <PassActions pass={pass} busy={busy} post={post} />
        </div>
      ))}
    </div>
  )
}

// 이용권 주기 양식(상품 하나 고정). initialGuild: 주소의 ?guild=로 서버를 미리 골라 둠
export function GrantForm({ data, product, busy, post, setStatus, initialGuild = '' }) {
  const page = productPage(product)
  const [guildId, setGuildId] = useState(initialGuild)
  const [type, setType] = useState('period')
  const [months, setMonths] = useState(1)
  const [customDate, setCustomDate] = useState('')
  const [memo, setMemo] = useState('')

  const current = useMemo(
    () => data?.passes.find((p) => p.guildId === guildId && p.product === product) ?? null,
    [data, guildId, product],
  )

  // 기간제로 줄 때 실제로 적힐 만료일 미리보기(서버 계산과 같은 규칙: 이용 중인 기간제면 그 뒤로 이어 붙임)
  const previewEnd = useMemo(() => {
    if (!data || type !== 'period') return null
    if (months === 'custom') return customDate || null
    const base = current?.active && !current.permanent && current.endDate >= data.today ? current.endDate : data.today
    return addMonths(base, months)
  }, [data, type, months, customDate, current])

  async function submit() {
    if (!guildId) return setStatus({ type: 'error', text: '서버를 골라주세요.' })
    if (type === 'period' && months === 'custom' && !customDate) return setStatus({ type: 'error', text: '만료일을 골라주세요.' })
    const body = { action: 'grant', guildId, product, type, memo }
    if (type === 'period') {
      if (months === 'custom') body.endDate = customDate
      else body.months = months
    }
    const name = data.guilds.find((g) => g.id === guildId)?.name || guildId
    const ok = await post(
      body,
      type === 'permanent' ? `${name}에 ${page.label} 영구 이용권을 줬어요.` : `${name} ${page.label} 이용권을 ${previewEnd}까지로 정했어요.`,
    )
    if (ok) setMemo('')
  }

  const segment = (items, value, onPick, label) => (
    <div className="ap-segment" role="radiogroup" aria-label={label}>
      {items.map(([v, text]) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={value === v}
          className={`ap-segment-btn${value === v ? ' is-active' : ''}`}
          onClick={() => onPick(v)}
          disabled={busy}
        >
          {text}
        </button>
      ))}
    </div>
  )

  return (
    <form className="admin-form ap-form" onSubmit={(e) => e.preventDefault()}>
      <label className="admin-field ap-wide">
        <span>서버 (치유미가 들어가 있는 서버)</span>
        <select value={guildId} onChange={(e) => setGuildId(e.target.value)} disabled={busy || !data}>
          <option value="">{data ? '서버를 고르세요' : '불러오는 중…'}</option>
          {data?.guilds.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name} ({g.id})
            </option>
          ))}
        </select>
      </label>

      {current && (
        <p className="ap-current">
          지금 상태: <strong>{passText(current)}</strong>
        </p>
      )}

      <div className="admin-field ap-wide">
        <span>이용권 종류</span>
        {segment(
          [
            ['period', '기간제'],
            ['permanent', '영구'],
          ],
          type,
          setType,
          '이용권 종류',
        )}
      </div>

      {type === 'period' && (
        <div className="admin-field ap-wide">
          <span>기간</span>
          {segment([...PERIODS.map((n) => [n, `${n}개월`]), ['custom', '날짜 직접']], months, setMonths, '기간')}
        </div>
      )}

      {type === 'period' && months === 'custom' && (
        <label className="admin-field">
          <span>만료일 (이날까지 사용 가능)</span>
          <input type="date" value={customDate} min={data?.today} onChange={(e) => setCustomDate(e.target.value)} disabled={busy} />
        </label>
      )}

      <label className="admin-field ap-wide">
        <span>메모 (선택 · 입금 확인, 이벤트 등)</span>
        <input type="text" value={memo} maxLength={200} onChange={(e) => setMemo(e.target.value)} disabled={busy} />
      </label>

      <p className="ap-preview">
        {type === 'permanent'
          ? '→ 기간 제한 없는 영구 이용권으로 적어요.'
          : previewEnd
            ? `→ 만료일 ${previewEnd}${current?.active && !current.permanent && months !== 'custom' ? ' (남은 기간 뒤로 이어 붙임)' : ''}`
            : '→ 만료일을 골라주세요.'}
      </p>

      <div className="admin-actions">
        <button type="button" className="admin-btn admin-btn--accent" onClick={submit} disabled={busy || !data}>
          {page.label} 이용권 주기
        </button>
      </div>
    </form>
  )
}
