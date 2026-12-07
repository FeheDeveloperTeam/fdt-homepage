import { useState } from 'react'
import { PERIODS, PRODUCT_PAGES, addMonths, passText, productPage, isSoon } from './premiumAdmin'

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
              {pass.name}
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

// 이용권 주기 양식.
//  - product를 주면 그 상품만(상품별 화면)
//  - 안 주면 상품을 여러 개 골라 한 번에 줄 수 있다(유료 대시보드 「한 번에 주기」)
// initialGuild: 주소의 ?guild=로 서버를 미리 골라 둠
export function GrantForm({ data, product = null, busy, post, setStatus, initialGuild = '' }) {
  const [guildId, setGuildId] = useState(initialGuild)
  const [picked, setPicked] = useState(() => (product ? [product] : PRODUCT_PAGES.map((p) => p.name)))
  const [type, setType] = useState('period')
  const [months, setMonths] = useState(1)
  const [customDate, setCustomDate] = useState('')
  const [memo, setMemo] = useState('')
  const [working, setWorking] = useState(false)
  const selected = product ? [product] : picked

  const currentOf = (name) => data?.passes.find((p) => p.guildId === guildId && p.product === name) ?? null

  // 상품마다 실제로 적힐 만료일(서버 계산과 같은 규칙: 이용 중인 기간제면 그 뒤로 이어 붙임)
  const previews = selected.map((name) => {
    const current = currentOf(name)
    let end = null
    if (data && type === 'period') {
      if (months === 'custom') end = customDate || null
      else {
        const base = current?.active && !current.permanent && current.endDate >= data.today ? current.endDate : data.today
        end = addMonths(base, months)
      }
    }
    const stacked = type === 'period' && months !== 'custom' && current?.active && !current.permanent
    // 이미 영구인 상품에 기간제를 주면 영구가 기간제로 내려간다:
    // 「한 번에 주기」에서는 건너뛰고, 상품 하나 화면에서는 경고만 하고 그대로 줄 수 있게 둔다(일부러 바꿀 때)
    const downgrade = type === 'period' && Boolean(current?.permanent)
    return { name, end, stacked, skip: downgrade && !product, downgrade }
  })
  const targets = previews.filter((item) => !item.skip)

  function togglePick(name) {
    setPicked((cur) => (cur.includes(name) ? cur.filter((n) => n !== name) : [...cur, name]))
  }

  async function submit() {
    if (!guildId) return setStatus({ type: 'error', text: '서버를 골라주세요.' })
    if (!selected.length) return setStatus({ type: 'error', text: '줄 상품을 하나 이상 골라주세요.' })
    if (!targets.length) return setStatus({ type: 'error', text: '고른 상품이 모두 이미 영구 이용권이라 줄 것이 없어요.' })
    if (type === 'period' && months === 'custom' && !customDate) return setStatus({ type: 'error', text: '만료일을 골라주세요.' })
    const name = data.guilds.find((g) => g.id === guildId)?.name || guildId
    setWorking(true)
    const done = []
    // 상품마다 한 번씩 보낸다(시트에 서버·상품마다 한 줄). 하나가 실패하면 거기서 멈추고 알려 준다
    for (const item of targets) {
      const body = { action: 'grant', guildId, product: item.name, type, memo }
      if (type === 'period') {
        if (months === 'custom') body.endDate = customDate
        else body.months = months
      }
      const label = productPage(item.name).label
      const result = await post(body, `${name} ${label} 이용권을 ${type === 'permanent' ? '영구로 줬어요' : `${item.end}까지로 정했어요`}.`)
      if (!result.ok) {
        setWorking(false)
        // 앞 상품은 이미 줬으면 그것도 함께 알려 준다(서버 오류 문구는 그대로 둠)
        if (done.length) setStatus({ type: 'error', text: `${done.join('·')} 이용권은 줬지만 ${label} 이용권은 못 줬어요: ${result.error}` })
        return
      }
      done.push(label)
    }
    setWorking(false)
    setMemo('')
    const skipped = previews.filter((item) => item.skip).map((item) => productPage(item.name).label)
    if (done.length > 1 || skipped.length) {
      setStatus({
        type: 'success',
        text: `${name}에 ${done.join('·')} 이용권을 ${type === 'permanent' ? '영구로' : '기간제로'} 줬어요.${skipped.length ? ` (${skipped.join('·')} 이용권은 이미 영구라 건너뜀)` : ''}`,
      })
    }
  }

  const disabled = busy || working || !data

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
          disabled={disabled}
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
        <select value={guildId} onChange={(e) => setGuildId(e.target.value)} disabled={disabled}>
          <option value="">{data ? '서버를 고르세요' : '불러오는 중…'}</option>
          {data?.guilds.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name} ({g.id})
            </option>
          ))}
        </select>
      </label>

      {!product && (
        <div className="admin-field ap-wide">
          <span>줄 상품 (여러 개 고를 수 있어요)</span>
          <div className="ap-pick" role="group" aria-label="줄 상품">
            {PRODUCT_PAGES.map((p) => {
              const on = picked.includes(p.name)
              const current = currentOf(p.name)
              return (
                <button
                  key={p.name}
                  type="button"
                  aria-pressed={on}
                  className={`ap-pick-item${on ? ' is-on' : ''}`}
                  onClick={() => togglePick(p.name)}
                  disabled={disabled}
                >
                  <span className="ap-pick-check" aria-hidden="true">
                    {on ? '✓' : ''}
                  </span>
                  <span className="ap-pick-icon" aria-hidden="true">
                    {p.icon}
                  </span>
                  <span className="ap-pick-text">
                    <strong>{p.label}</strong>
                    <small>{guildId ? (current ? `지금: ${passText(current)}` : '지금: 이용권 없음') : p.short}</small>
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {product && guildId && (
        <p className="ap-current">
          지금 상태: <strong>{currentOf(product) ? passText(currentOf(product)) : '이용권 없음'}</strong>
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
          <input type="date" value={customDate} min={data?.today} onChange={(e) => setCustomDate(e.target.value)} disabled={disabled} />
        </label>
      )}

      <label className="admin-field ap-wide">
        <span>메모 (선택 · 입금 확인, 이벤트 등)</span>
        <input type="text" value={memo} maxLength={200} onChange={(e) => setMemo(e.target.value)} disabled={disabled} />
      </label>

      <div className="ap-preview">
        {!selected.length ? (
          '→ 줄 상품을 골라주세요.'
        ) : type === 'permanent' ? (
          `→ ${selected.map((n) => productPage(n).label).join('·')}: 기간 제한 없는 영구 이용권으로 적어요.`
        ) : (
          previews.map((item) => (
            <p key={item.name} className={item.downgrade ? 'ap-preview-warn' : undefined}>
              → {product ? '' : `${productPage(item.name).label}: `}
              {item.skip
                ? '이미 영구 이용권이라 건너뛰어요.'
                : item.end
                  ? `만료일 ${item.end}${item.stacked ? ' (남은 기간 뒤로 이어 붙임)' : ''}${item.downgrade ? ' ⚠️ 지금 영구 이용권이에요. 주면 영구가 기간제로 바뀌어요.' : ''}`
                  : '만료일을 골라주세요.'}
            </p>
          ))
        )}
      </div>

      <div className="admin-actions">
        <button type="button" className="admin-btn admin-btn--accent" onClick={submit} disabled={disabled || !targets.length}>
          {working
            ? '주는 중…'
            : product
              ? `${productPage(product).label} 이용권 주기`
              : targets.length > 1
                ? `${targets.length}개 상품 한 번에 주기`
                : '이용권 주기'}
        </button>
      </div>
    </form>
  )
}
