import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Seo from '../../../components/Seo/Seo'
import { ADMIN_PATH, MAKER_PATH, adminAction, adminLoad, useAccount, userNameOf } from '../account'
import { GemIcon, LoginButton } from '../components/Premium'
import './admin.css'

// 운영자 화면: 방송 일정표 이용권을 선물하고(받는 사람에게 알림), 선물 코드를 만들고, 이용권 목록을 관리한다.
// 치유미 관리자 계정(/api/auth/me의 isAdmin)만 열리고, 서버도 /api/admin/coins?resource=schedule-pass에서 관리자를 다시 확인한다.
// 같은 데이터를 치유미 관리자 화면(/DiscordBot/Chiyumi/admin/premium/stream-schedule)에서도 볼 수 있다.
const MONTHS = [1, 3, 6, 12]
const FILTERS = [
  { id: 'active', label: '이용 중' },
  { id: 'soon', label: '곧 끝남' },
  { id: 'gift', label: '선물 알림 대기' },
  { id: 'expired', label: '만료' },
  { id: 'all', label: '전체' },
]

const isSoon = (p) => p.active && !p.permanent && p.daysLeft != null && p.daysLeft <= 7
const passText = (p) => {
  if (p.permanent) return p.active ? '영구' : '영구(해지됨)'
  if (!p.endDate) return '-'
  if (!p.active) return `${p.endDate} 만료`
  return `${p.endDate}까지 · ${p.daysLeft === 0 ? '오늘까지' : `${p.daysLeft}일 남음`}`
}
const giftState = (p) => (!p.giftMessage ? null : p.giftSeen ? '선물 확인함' : p.active ? '알림 대기' : null)

function PeriodPicker({ value, onChange, allowPermanent = true, allowDate = true }) {
  return (
    <div className="sa-period">
      <div className="sa-seg" role="radiogroup" aria-label="기간">
        {MONTHS.map((m) => (
          <button key={m} type="button" role="radio" aria-checked={value.type === 'period' && !value.date && value.months === m} className={value.type === 'period' && !value.date && value.months === m ? 'is-on' : ''} onClick={() => onChange({ type: 'period', months: m, date: '' })}>
            {m}개월
          </button>
        ))}
        {allowPermanent && (
          <button type="button" role="radio" aria-checked={value.type === 'permanent'} className={value.type === 'permanent' ? 'is-on' : ''} onClick={() => onChange({ type: 'permanent', months: value.months, date: '' })}>
            영구
          </button>
        )}
      </div>
      {allowDate && value.type === 'period' && (
        <label className="sa-date">
          <span>만료일 직접</span>
          <input type="date" value={value.date} onChange={(e) => onChange({ ...value, date: e.target.value })} />
        </label>
      )}
    </div>
  )
}

function GiftForm({ onDone, busy, run }) {
  const [userId, setUserId] = useState('')
  const [period, setPeriod] = useState({ type: 'period', months: 1, date: '' })
  const [gift, setGift] = useState(true)
  const [message, setMessage] = useState('')
  const [memo, setMemo] = useState('')
  const valid = /^\d{17,20}$/.test(userId.trim())
  const submit = (e) => {
    e.preventDefault()
    if (!valid) return
    run(
      () =>
        adminAction({
          action: 'grant',
          userId: userId.trim(),
          type: period.type,
          months: period.months,
          endDate: period.type === 'period' && period.date ? period.date : undefined,
          gift,
          giftMessage: message,
          memo,
        }),
      gift ? '이용권을 선물했어요. 받는 사람이 메이커를 열면 알림이 떠요.' : '이용권을 넣었어요.',
    ).then((ok) => {
      if (!ok) return
      setUserId('')
      setMessage('')
      setMemo('')
      onDone?.()
    })
  }
  return (
    <form className="sa-card" onSubmit={submit}>
      <h2>이용권 선물하기</h2>
      <p className="sa-hint">디스코드 사용자 ID로 줘요(디스코드 설정 › 고급 › 개발자 모드를 켜고 프로필에서 「ID 복사」). 기간제는 남은 기간 뒤로 이어 붙여요.</p>
      <label className="sa-field">
        <span>디스코드 사용자 ID</span>
        <input value={userId} onChange={(e) => setUserId(e.target.value.replace(/[^\d]/g, '').slice(0, 20))} placeholder="826036359499481109" inputMode="numeric" />
      </label>
      <div className="sa-field">
        <span>기간</span>
        <PeriodPicker value={period} onChange={setPeriod} />
      </div>
      <label className="sa-check">
        <input type="checkbox" checked={gift} onChange={(e) => setGift(e.target.checked)} />
        선물로 보내기 — 받는 사람이 메이커를 열면 선물 알림이 떠요
      </label>
      {gift && (
        <label className="sa-field">
          <span>
            선물 메시지 <em>{[...message].length}/120</em>
          </span>
          <textarea value={message} onChange={(e) => setMessage(e.target.value.slice(0, 120))} rows={2} placeholder="비우면 「운영자가 이용권을 선물했어요.」" />
        </label>
      )}
      <label className="sa-field">
        <span>관리 메모(받는 사람에게는 안 보여요)</span>
        <input value={memo} onChange={(e) => setMemo(e.target.value.slice(0, 200))} placeholder="예: 12월 이벤트 당첨" />
      </label>
      <button type="submit" className="sa-btn sa-btn--primary" disabled={!valid || busy}>
        {gift ? '선물하기' : '이용권 넣기'}
      </button>
    </form>
  )
}

function CodeForm({ busy, run }) {
  const [period, setPeriod] = useState({ type: 'period', months: 1, date: '' })
  const [uses, setUses] = useState(1)
  const [expires, setExpires] = useState('')
  const [memo, setMemo] = useState('')
  const [made, setMade] = useState('')
  const [copied, setCopied] = useState(false)
  const submit = (e) => {
    e.preventDefault()
    run(() => adminAction({ action: 'code-create', type: period.type, months: period.months, uses: Number(uses), expires, memo }), '선물 코드를 만들었어요.').then((data) => {
      if (data?.created) {
        setMade(data.created)
        setCopied(false)
        setMemo('')
      }
    })
  }
  return (
    <form className="sa-card" onSubmit={submit}>
      <h2>선물 코드 만들기</h2>
      <p className="sa-hint">이벤트·방송 선물용. 받은 사람이 이용권 창의 「선물 코드」 칸에 넣으면 이용권이 들어와요. 한 계정은 같은 코드를 한 번만 쓸 수 있어요.</p>
      <div className="sa-field">
        <span>이용권 기간</span>
        <PeriodPicker value={period} onChange={setPeriod} allowDate={false} />
      </div>
      <div className="sa-row">
        <label className="sa-field">
          <span>쓸 수 있는 사람 수</span>
          <input type="number" min="1" max="500" value={uses} onChange={(e) => setUses(e.target.value)} />
        </label>
        <label className="sa-field">
          <span>코드 만료일(선택)</span>
          <input type="date" value={expires} onChange={(e) => setExpires(e.target.value)} />
        </label>
      </div>
      <label className="sa-field">
        <span>메모(선택)</span>
        <input value={memo} onChange={(e) => setMemo(e.target.value.slice(0, 200))} placeholder="예: 구독자 1만 기념 추첨" />
      </label>
      <button type="submit" className="sa-btn sa-btn--primary" disabled={busy || !(Number(uses) >= 1 && Number(uses) <= 500)}>
        코드 만들기
      </button>
      {made && (
        <div className="sa-made">
          <code>{made}</code>
          <button type="button" className="sa-btn" onClick={() => navigator.clipboard?.writeText(made).then(() => setCopied(true))}>
            {copied ? '복사됨' : '복사'}
          </button>
        </div>
      )}
    </form>
  )
}

function PassList({ passes, busy, run }) {
  const [filter, setFilter] = useState('active')
  const [q, setQ] = useState('')
  const shown = useMemo(() => {
    const query = q.trim().toLowerCase()
    return passes.filter((p) => {
      if (query && !`${p.userId} ${p.name} ${p.memo}`.toLowerCase().includes(query)) return false
      if (filter === 'active') return p.active
      if (filter === 'soon') return isSoon(p)
      if (filter === 'gift') return giftState(p) === '알림 대기'
      if (filter === 'expired') return !p.active
      return true
    })
  }, [passes, filter, q])
  const act = (body, done) => run(() => adminAction(body), done)
  return (
    <section className="sa-card sa-list">
      <div className="sa-list-head">
        <h2>이용권 목록</h2>
        <input className="sa-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="ID·이름·메모 찾기" aria-label="이용권 찾기" />
      </div>
      <div className="sa-tabs" role="tablist">
        {FILTERS.map((f) => (
          <button key={f.id} type="button" role="tab" aria-selected={filter === f.id} className={filter === f.id ? 'is-on' : ''} onClick={() => setFilter(f.id)}>
            {f.label}
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <p className="sa-empty">해당하는 이용권이 없어요.</p>
      ) : (
        <ul className="sa-passes">
          {shown.map((p) => {
            const g = giftState(p)
            return (
              <li key={p.userId} className={`sa-pass${p.active ? '' : ' is-off'}${isSoon(p) ? ' is-soon' : ''}`}>
                <div className="sa-who">
                  <strong>{p.name || '(이름 없음)'}</strong>
                  <code>{p.userId}</code>
                </div>
                <div className="sa-state">
                  <span className={`sa-badge${p.permanent && p.active ? ' is-perm' : ''}`}>{passText(p)}</span>
                  {g && <span className={`sa-badge is-gift${g === '알림 대기' ? ' is-wait' : ''}`}>🎁 {g}</span>}
                  {p.memo && (
                    <small className="sa-memo" title={p.memo}>
                      {p.memo}
                    </small>
                  )}
                </div>
                <div className="sa-acts">
                  {!p.permanent || !p.active ? (
                    <button type="button" className="sa-btn" disabled={busy} onClick={() => act({ action: 'grant', userId: p.userId, type: 'period', months: 1 }, '1개월을 더했어요.')}>
                      +1개월
                    </button>
                  ) : null}
                  {!(p.permanent && p.active) && (
                    <button type="button" className="sa-btn" disabled={busy} onClick={() => act({ action: 'grant', userId: p.userId, type: 'permanent' }, '영구 이용권으로 바꿨어요.')}>
                      영구로
                    </button>
                  )}
                  {p.active && (
                    <button
                      type="button"
                      className="sa-btn sa-btn--danger"
                      disabled={busy}
                      onClick={() => {
                        if (window.confirm(`${p.name || p.userId} 님의 이용권을 해지할까요? 만료일을 어제로 바꿔요.`)) act({ action: 'revoke', userId: p.userId }, '이용권을 해지했어요.')
                      }}
                    >
                      해지
                    </button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

function CodeList({ codes, busy, run }) {
  const [copied, setCopied] = useState('')
  if (!codes.length) return null
  return (
    <section className="sa-card sa-list">
      <div className="sa-list-head">
        <h2>선물 코드</h2>
      </div>
      <ul className="sa-codes">
        {codes.map((c) => (
          <li key={c.code} className={`sa-code${c.usable ? '' : ' is-off'}`}>
            <code>{c.code}</code>
            <span className="sa-badge">{c.permanent ? '영구' : `${c.months}개월`}</span>
            <span className="sa-code-meta">
              {c.usable ? `${c.left}명 더 쓸 수 있음` : c.expired ? '기간 지남' : '다 씀·중지'} · {c.usedCount}명 사용
              {c.expires && ` · ${c.expires}까지`}
              {c.memo && ` · ${c.memo}`}
            </span>
            <span className="sa-acts">
              <button type="button" className="sa-btn" onClick={() => navigator.clipboard?.writeText(c.code).then(() => setCopied(c.code))}>
                {copied === c.code ? '복사됨' : '복사'}
              </button>
              {c.usable && (
                <button type="button" className="sa-btn sa-btn--danger" disabled={busy} onClick={() => window.confirm(`${c.code} 코드를 더 못 쓰게 할까요?`) && run(() => adminAction({ action: 'code-disable', code: c.code }), '코드를 중지했어요.')}>
                  중지
                </button>
              )}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function AdminPage() {
  const account = useAccount()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState(null)
  const allowed = Boolean(account.user?.isAdmin)

  const load = useCallback(() => {
    setError('')
    adminLoad()
      .then(setData)
      .catch((err) => setError(err.message))
  }, [])

  useEffect(() => {
    if (allowed) load()
  }, [allowed, load])

  useEffect(() => {
    if (!toast) return undefined
    const t = setTimeout(() => setToast(null), toast.error ? 6000 : 3000)
    return () => clearTimeout(t)
  }, [toast])

  // 요청 하나를 보내고 결과(새 목록)를 반영한다. 성공하면 응답을 돌려준다.
  const run = useCallback(async (task, done) => {
    setBusy(true)
    try {
      const next = await task()
      setData((d) => ({ ...d, ...next }))
      setToast({ text: done })
      return next
    } catch (err) {
      setToast({ error: true, text: err.message })
      return null
    } finally {
      setBusy(false)
    }
  }, [])

  const seo = <Seo title="운영자 · 이용권 관리 | 방송 일정표" description="방송 일정표 이용권 선물·관리" path={ADMIN_PATH} noindex />

  if (account.loading) return <div className="sa-page">{seo}<p className="sa-empty">계정을 확인하는 중…</p></div>
  if (!account.user || !allowed) {
    return (
      <div className="sa-page">
        {seo}
        <div className="sa-card sa-gate">
          <h1>운영자만 볼 수 있어요</h1>
          <p>{account.user ? `${userNameOf(account.user)} 님 계정에는 관리 권한이 없어요.` : '운영자 디스코드 계정으로 로그인해 주세요.'}</p>
          <div className="sa-gate-acts">
            {!account.user && <LoginButton next={ADMIN_PATH} />}
            <Link className="sa-btn" to={MAKER_PATH}>
              메이커로 돌아가기
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const passes = data?.passes || []
  const codes = data?.codes || []
  const stats = [
    ['이용 중', passes.filter((p) => p.active).length],
    ['영구', passes.filter((p) => p.active && p.permanent).length],
    ['곧 끝남(7일)', passes.filter(isSoon).length],
    ['선물 알림 대기', passes.filter((p) => giftState(p) === '알림 대기').length],
    ['쓸 수 있는 코드', codes.filter((c) => c.usable).length],
  ]

  return (
    <div className="sa-page">
      {seo}
      <div className="sa-top">
        <div>
          <p className="sa-kicker">
            <GemIcon /> 운영자
          </p>
          <h1>이용권 선물 · 관리</h1>
        </div>
        <div className="sa-top-acts">
          <button type="button" className="sa-btn" onClick={load} disabled={busy}>
            새로 고침
          </button>
          <Link className="sa-btn" to={MAKER_PATH}>
            메이커로
          </Link>
        </div>
      </div>
      {error && <p className="sa-error">{error}</p>}
      <ul className="sa-stats">
        {stats.map(([label, n]) => (
          <li key={label}>
            <b>{data ? n : '–'}</b>
            <span>{label}</span>
          </li>
        ))}
      </ul>
      <div className="sa-grid">
        <div className="sa-col">
          <GiftForm busy={busy} run={run} />
          <CodeForm busy={busy} run={run} />
        </div>
        <div className="sa-col">
          {data ? <PassList passes={passes} busy={busy} run={run} /> : !error && <p className="sa-empty">불러오는 중…</p>}
          <CodeList codes={codes} busy={busy} run={run} />
        </div>
      </div>
      {toast && (
        <div className={`sa-toast${toast.error ? ' is-error' : ''}`} role="status">
          {toast.text}
        </div>
      )}
    </div>
  )
}
