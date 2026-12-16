import { useCallback, useEffect, useState } from 'react'
import { useDocumentTitle } from '../../../../hooks/useDocumentTitle'
import { callAdminApi } from '../adminApi'
import { PERIODS, addMonths, isSoon, passText } from './premiumAdmin'
import '../AdminForm.css'
import '../AdminManagePage/AdminManagePage.css'
import '../../components/GuildSettings/GuildSettings.css'
import './AdminPremiumPage.css'

// 「유료 이용권 › 방송 일정표 편집기」: fehe.dev 방송 일정표 메이커의 프리미엄 편집기 이용권.
// 치유미 상품과 달리 서버가 아니라 사람(디스코드 계정) 단위라 시트 「일정표이용권」 탭에 따로 적는다(api/_lib/schedulePass.js).
const API = '/api/admin/coins?resource=schedule-pass'
const FILTERS = [
  ['active', '이용 중'],
  ['soon', '곧 끝남'],
  ['ended', '만료'],
  ['all', '전체'],
]
const isUserId = (value) => /^\d{17,20}$/.test(value)

export default function AdminSchedulePassPage() {
  useDocumentTitle('방송 일정표 편집기 이용권', 'Chiyumi')
  const [data, setData] = useState(null)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState(null)
  const [filter, setFilter] = useState('active')
  const [userId, setUserId] = useState('')
  const [type, setType] = useState('period')
  const [months, setMonths] = useState(1)
  const [customDate, setCustomDate] = useState('')
  const [memo, setMemo] = useState('')

  useEffect(() => {
    callAdminApi(API)
      .then(setData)
      .catch((err) => setStatus({ type: 'error', text: err.message }))
  }, [])

  const post = useCallback(async (body, doneText) => {
    setBusy(true)
    setStatus(null)
    try {
      setData(await callAdminApi(API, { method: 'POST', body: JSON.stringify(body) }))
      setStatus({ type: 'success', text: doneText })
      return true
    } catch (err) {
      setStatus({ type: 'error', text: err.message })
      return false
    } finally {
      setBusy(false)
    }
  }, [])

  const passes = data?.passes ?? []
  const current = passes.find((p) => p.userId === userId.trim()) ?? null
  let previewEnd = null
  if (data && type === 'period') {
    if (months === 'custom') previewEnd = customDate || null
    else {
      const base = current?.active && !current.permanent && current.endDate >= data.today ? current.endDate : data.today
      previewEnd = addMonths(base, months)
    }
  }

  async function submit() {
    const id = userId.trim()
    if (!isUserId(id)) return setStatus({ type: 'error', text: '디스코드 사용자 ID(숫자 17~20자리)를 적어 주세요.' })
    if (type === 'period' && months === 'custom' && !customDate) return setStatus({ type: 'error', text: '만료일을 골라주세요.' })
    const body = { action: 'grant', userId: id, type, memo }
    if (type === 'period') {
      if (months === 'custom') body.endDate = customDate
      else body.months = months
    }
    const ok = await post(body, `${id} 님에게 일정표 편집기 이용권을 ${type === 'permanent' ? '영구로 줬어요' : `${previewEnd}까지로 정했어요`}.`)
    if (ok) setMemo('')
  }

  const counts = {
    active: passes.filter((p) => p.active).length,
    soon: passes.filter(isSoon).length,
    ended: passes.filter((p) => !p.active).length,
    all: passes.length,
  }
  const shown = passes.filter((p) => (filter === 'active' ? p.active : filter === 'soon' ? isSoon(p) : filter === 'ended' ? !p.active : true))
  const disabled = busy || !data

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
    <div>
      <p className="eyebrow">Admin · 유료 이용권</p>
      <h1 className="admin-page-title">
        <span aria-hidden="true">🗓️</span> 방송 일정표 편집기
      </h1>
      <p className="admin-page-desc">
        fehe.dev 방송 일정표 메이커의 프리미엄 편집기(자유 편집 캔버스)를 쓰는 이용권이에요. 서버가 아니라 사람(디스코드 계정)마다 주고, 시트 「일정표이용권」 탭에 적혀요.
        <span className="ap-note"> 해지하거나 기간이 끝나면 편집기에서 PNG 저장·작업 저장이 잠겨요(만든 작업은 그 사람 브라우저에 남아요).</span>
      </p>

      <section className="ap-panel">
        <p className="guild-section-title">이용권 주기</p>
        <form className="admin-form ap-form" onSubmit={(e) => e.preventDefault()}>
          <label className="admin-field ap-wide">
            <span>디스코드 사용자 ID (프로필 우클릭 → 「사용자 ID 복사」)</span>
            <input
              type="text"
              inputMode="numeric"
              value={userId}
              onChange={(e) => setUserId(e.target.value.replace(/[^\d]/g, ''))}
              placeholder="예: 123456789012345678"
              disabled={disabled}
            />
          </label>
          {isUserId(userId.trim()) && (
            <p className="ap-current">
              지금 상태: <strong>{current ? passText(current) : '이용권 없음'}</strong>
              {current?.name && ` · ${current.name}`}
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
            <span>메모 (결제 방법·문의 경로 등, 선택)</span>
            <input type="text" value={memo} maxLength={200} onChange={(e) => setMemo(e.target.value)} disabled={disabled} />
          </label>
          <div className="admin-actions">
            <button type="button" className="admin-btn admin-btn--accent" disabled={disabled} onClick={submit}>
              {type === 'permanent' ? '영구 이용권 주기' : previewEnd ? `${previewEnd}까지 주기` : '이용권 주기'}
            </button>
          </div>
        </form>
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
      {data && !shown.length && (
        <p className="admin-chart-empty ap-empty">{filter === 'all' ? '아직 일정표 편집기 이용권을 준 사람이 없어요.' : '해당하는 이용권이 없어요.'}</p>
      )}
      {data && shown.length > 0 && (
        <div className="admin-list ap-list">
          {shown.map((pass) => (
            <div className={`admin-list-row${pass.active ? '' : ' ap-row--ended'}`} key={pass.userId}>
              <span className="admin-list-avatar ap-fallback">{(pass.name || '?').slice(0, 1)}</span>
              <div className="admin-list-info">
                <span className="admin-list-name">
                  {pass.name || '(이름 모름)'}
                  <span className={`ap-badge${pass.permanent ? ' ap-badge--forever' : !pass.active ? ' ap-badge--ended' : isSoon(pass) ? ' ap-badge--soon' : ''}`}>
                    {pass.permanent ? '영구' : !pass.active ? '만료' : isSoon(pass) ? '곧 끝남' : '기간제'}
                  </span>
                </span>
                <span className="admin-list-id">
                  {pass.userId} · {passText(pass)}
                  {pass.memo && ` · ${pass.memo}`}
                </span>
              </div>
              <div className="ap-row-actions">
                {!pass.permanent && (
                  <button
                    type="button"
                    className="admin-btn admin-btn--neutral"
                    disabled={busy}
                    onClick={() => post({ action: 'grant', userId: pass.userId, type: 'period', months: 1 }, `${pass.name || pass.userId} 님 이용권을 1개월 ${pass.active ? '연장' : '다시 줬'}어요.`)}
                  >
                    {pass.active ? '+1개월' : '1개월 다시 주기'}
                  </button>
                )}
                {!pass.permanent && (
                  <button
                    type="button"
                    className="admin-btn admin-btn--neutral"
                    disabled={busy}
                    onClick={() => post({ action: 'grant', userId: pass.userId, type: 'permanent' }, `${pass.name || pass.userId} 님 이용권을 영구로 바꿨어요.`)}
                  >
                    영구로
                  </button>
                )}
                {pass.active && (
                  <button
                    type="button"
                    className="admin-btn admin-btn--danger"
                    disabled={busy}
                    onClick={() => {
                      if (window.confirm(`${pass.name || pass.userId} 님의 일정표 편집기 이용권을 해지할까요?`)) {
                        post({ action: 'revoke', userId: pass.userId }, `${pass.name || pass.userId} 님 이용권을 해지했어요.`)
                      }
                    }}
                  >
                    해지
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
