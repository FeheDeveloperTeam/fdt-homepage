import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { useDocumentTitle } from '../../../../hooks/useDocumentTitle'
import { ToggleRow, ChannelSelect } from '../../components/GuildSettings/GuildSettings'
import { callGuildApi } from '../guildApi'
import '../AdminForm.css'
import './GuildWelcomePage.css'

const INFO_TOGGLES = [
  { key: 'showCreatedAt', label: '계정 생성일 표시' },
  { key: 'showJoinedAt', label: '서버 입장일 표시' },
  { key: 'showLeftAt', label: '퇴장 일시 표시 (퇴장 메시지용)' },
  { key: 'showMemberCount', label: '현재 서버 인원수 표시' },
  { key: 'showInviter', label: '초대자 표시 (입장 메시지용)' },
]

// 이미지 카드 테마(봇 src/utils/welcomeCard.js의 THEMES와 같은 색). 크림만 무료, premium은 「입퇴장카드」 유료 이용권이 있어야 고를 수 있다.
const CARD_THEMES = [
  { value: 'cream', label: '크림(기본)', bg: ['#fff6ea', '#f3d9b1'], text: '#6b4a3a', stroke: '#ffffff', name: '#4a3226', sub: '#8a6a55', ring: '#e1aa74', accent: '#ff9f43', accentText: '#ffffff', bubble: '#ffffff', bubbleText: '#4a3226' },
  { value: 'pink', label: '벚꽃 핑크', premium: true, bg: ['#ffe3e8', '#f8b9c6'], text: '#8a3c50', stroke: '#ffffff', name: '#5e2333', sub: '#a35a6c', ring: '#ff8fab', accent: '#ff5d8f', accentText: '#ffffff', bubble: '#ffffff', bubbleText: '#5e2333' },
  { value: 'night', label: '밤하늘', premium: true, bg: ['#1f1b2e', '#3a2f5b'], text: '#ffffff', stroke: '#2a2342', name: '#f1ecff', sub: '#c9bdf5', ring: '#b9a6ff', accent: '#ffd166', accentText: '#2a2342', bubble: '#4a3d78', bubbleText: '#ffffff' },
  { value: 'mint', label: '민트', premium: true, bg: ['#e6fff6', '#a8e6cf'], text: '#2f5d50', stroke: '#ffffff', name: '#1f4238', sub: '#4f7f71', ring: '#4fc3a1', accent: '#16a596', accentText: '#ffffff', bubble: '#ffffff', bubbleText: '#1f4238' },
]

const CARD_TEXTS = [
  { key: 'joinTitle', label: '입장 카드 제목', placeholder: '비우면 기본 제목(환영해요!)' },
  { key: 'joinSub', label: '입장 카드 작은 문구 (선택)', placeholder: '비우면 안 넣어요' },
  { key: 'leaveTitle', label: '퇴장 카드 제목', placeholder: '비우면 기본 제목(안녕히 가세요)' },
  { key: 'leaveSub', label: '퇴장 카드 작은 문구 (선택)', placeholder: '비우면 안 넣어요' },
]

const fillCard = (text) =>
  String(text ?? '').replaceAll('{이름}', '새 멤버').replaceAll('{유저}', '새 멤버').replaceAll('{서버}', '우리 서버').replaceAll('{인원}', '128')

// 입퇴장 문구를 미리보기 글자로({유저}·{서버}를 예시 이름으로, 디스코드 제목·꾸밈 기호는 뺌)
const fillMessage = (text) =>
  String(text ?? '')
    .replace(/^[ \t]*(?:#{1,3}|-#|>{1,3})[ \t]+/gm, '')
    .replaceAll('{유저}', '새 멤버')
    .replaceAll('{서버}', '우리 서버')
    .replace(/\*\*|__|~~|\|\||`/g, '')

// 카드 아래 정보 칩(봇 welcomeMessage.js의 cardInfo와 같은 순서, 입장 카드의 인원은 스티커가 보여 줌)
function previewInfo(options, join) {
  const info = []
  if (options.showCreatedAt) info.push(['📅', '계정 생성일', '2023년 5월 3일'])
  if (options.showJoinedAt) info.push(['🚪', '서버 입장일', '2026년 6월 18일'])
  if (join && options.showInviter) info.push(['✉️', '초대자', '모카'])
  if (!join && options.showLeftAt) info.push(['🕒', '퇴장 일시', '2026년 12월 4일 오후 3:12'])
  if (!join && options.showMemberCount) info.push(['👥', '현재 인원', '128명'])
  return info
}

// 봇이 그리는 카드를 화면에서 비슷하게 보여 주는 미리보기: 왼쪽 큰 프로필, 오른쪽 제목·이름·스티커,
// 아래 말풍선(입퇴장 문구)과 정보 칩. 카드를 켜면 알림은 이 이미지 한 장만 나간다.
function CardPreview({ card, type, message, options }) {
  const theme = CARD_THEMES.find((t) => t.value === card.theme) ?? CARD_THEMES[0]
  const join = type === 'join'
  const text = fillMessage(message).trim()
  const info = previewInfo(options, join)
  const sub = fillCard(join ? card.joinSub : card.leaveSub).trim()
  const s = theme.stroke
  const stroke = [[3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [-2, 2], [2, -2], [-2, -2]].map(([x, y]) => `${x}px ${y}px 0 ${s}`).join(', ')
  return (
    <div
      className="welcome-card-preview"
      style={{ background: `linear-gradient(135deg, ${theme.bg[0]}, ${theme.bg[1]})` }}
      aria-label={`${join ? '입장' : '퇴장'} 카드 미리보기`}
    >
      <div className="welcome-card-top">
        <div className="welcome-card-avatar" style={{ borderColor: theme.ring }}>
          <span>🐾</span>
          <i className={join ? 'is-join' : 'is-leave'}>{join ? '+' : '−'}</i>
        </div>
        <div className="welcome-card-col">
          <strong style={{ color: theme.text, textShadow: stroke }}>{fillCard(join ? card.joinTitle : card.leaveTitle) || (join ? '환영해요!' : '안녕히 가세요')}</strong>
          <b style={{ color: theme.name }}>새 멤버</b>
          <small style={{ color: theme.sub }}>@new_member</small>
          <span className="welcome-card-badge" style={{ background: theme.accent, color: theme.accentText }}>
            {join ? (
              <>
                <em>128</em>번째 멤버!
              </>
            ) : (
              <>
                함께한 지 <em>170</em>일
              </>
            )}
          </span>
          {sub && <span className="welcome-card-sub" style={{ color: theme.sub }}>{sub}</span>}
        </div>
      </div>
      {text && (
        <p className="welcome-card-bubble" style={{ background: theme.bubble, color: theme.bubbleText }}>
          {text}
        </p>
      )}
      {info.length > 0 && (
        <ul className="welcome-card-chips">
          {info.map(([icon, label, value]) => (
            <li key={label} style={{ background: theme.bubble, borderColor: theme.ring }}>
              <span aria-hidden="true">{icon}</span>
              <em style={{ color: theme.sub }}>{label}</em>
              <b style={{ color: theme.bubbleText }}>{value}</b>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default function GuildWelcomePage() {
  useDocumentTitle('입퇴장', 'Chiyumi')
  const { guildId, channels, config, refreshConfig } = useOutletContext()

  const [joinMessage, setJoinMessage] = useState(config.welcomeMessages.join)
  const [leaveMessage, setLeaveMessage] = useState(config.welcomeMessages.leave)
  const [cardTexts, setCardTexts] = useState(() => ({ ...config.welcomeCard }))
  const [previewType, setPreviewType] = useState('join')
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState(null)
  // 「입퇴장카드」 유료 이용권: null(불러오는 중) · { active, permanent, endDate } · { error }
  const [pass, setPass] = useState(null)
  const [themeNote, setThemeNote] = useState(null)

  useEffect(() => {
    let alive = true
    callGuildApi(`/api/guild?resource=premium&guildId=${guildId}`)
      .then((data) => alive && setPass(data.welcomeCard))
      .catch((err) => alive && setPass({ error: err.message }))
    return () => {
      alive = false
    }
  }, [guildId])

  const storedTheme = CARD_THEMES.find((t) => t.value === config.welcomeCard.theme) ?? CARD_THEMES[0]
  // 이용권이 없거나 끝났으면 봇은 크림으로 그린다 — 미리보기도 실제로 나가는 모양으로
  const themeLocked = Boolean(storedTheme.premium && pass && !pass.error && !pass.active)
  const effectiveTheme = themeLocked ? 'cream' : storedTheme.value

  function passLine() {
    if (!pass) return '이용권 확인 중…'
    if (pass.error) return `이용권을 확인하지 못했어요: ${pass.error}`
    if (pass.active) return pass.permanent ? '💎 입퇴장카드 이용 중 · 영구 이용권' : `💎 입퇴장카드 이용 중 · ${pass.endDate}까지`
    return `🔒 이 서버에는 입퇴장카드 이용권이 없어요${pass.endDate ? ` (${pass.endDate}에 끝남)` : ''}.`
  }

  function pickTheme(t) {
    setThemeNote(null)
    if (t.premium && !pass?.active) {
      setThemeNote(
        pass?.error
          ? '이용권을 확인하지 못해서 유료 테마를 고를 수 없어요. 잠시 후 다시 시도해주세요. (오류 코드: PREMIUM-001)'
          : `${t.label} 테마는 「입퇴장카드」 유료 이용권이 있는 서버에서만 쓸 수 있어요. 신청·문의는 help@fehe.dev로 보내주세요. (오류 코드: WELCOME-003)`,
      )
      return
    }
    post({ section: 'welcome', field: 'card', value: { theme: t.value } })
  }

  async function post(body) {
    setBusy(true)
    setStatus(null)
    try {
      await callGuildApi(`/api/guild?resource=config&guildId=${guildId}`, {
        method: 'POST',
        body: JSON.stringify(body),
      })
      await refreshConfig()
    } catch (err) {
      setStatus({ type: 'error', text: err.message })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <p className="eyebrow">Server Settings</p>
      <h1 className="admin-page-title">입퇴장</h1>
      <p className="admin-page-desc">
        멤버가 들어오거나 나갈 때 보낼 메시지와 채널을 설정해요. 메시지에는{' '}
        <code>{'{유저}'}</code>, <code>{'{서버}'}</code> 를 넣으면 자동으로 채워져요.
      </p>

      {status && <p className={`admin-status admin-status--${status.type}`}>{status.text}</p>}

      <div className="guild-two-col">
        <div className="guild-section">
          <p className="guild-section-title">입장</p>
          <ToggleRow
            label="입장 메시지 사용"
            checked={Boolean(config.welcomeOptions.joinEnabled)}
            disabled={busy}
            onChange={(value) => post({ section: 'welcome', field: 'option', key: 'joinEnabled', value })}
          />
          <div className="admin-form" style={{ marginTop: '1rem' }}>
            <ChannelSelect
              label="입장 채널"
              value={config.joinChannelId}
              channels={channels}
              disabled={busy}
              onChange={(value) => post({ section: 'welcome', field: 'joinChannel', value })}
            />
            <label className="admin-field">
              <span>입장 메시지</span>
              <textarea
                value={joinMessage}
                disabled={busy}
                onChange={(e) => setJoinMessage(e.target.value)}
                onBlur={() => post({ section: 'welcome', field: 'message', key: 'join', value: joinMessage })}
              />
            </label>
          </div>
        </div>

        <div className="guild-section">
          <p className="guild-section-title">퇴장</p>
          <ToggleRow
            label="퇴장 메시지 사용"
            checked={Boolean(config.welcomeOptions.leaveEnabled)}
            disabled={busy}
            onChange={(value) => post({ section: 'welcome', field: 'option', key: 'leaveEnabled', value })}
          />
          <div className="admin-form" style={{ marginTop: '1rem' }}>
            <ChannelSelect
              label="퇴장 채널"
              value={config.leaveChannelId}
              channels={channels}
              disabled={busy}
              onChange={(value) => post({ section: 'welcome', field: 'leaveChannel', value })}
            />
            <label className="admin-field">
              <span>퇴장 메시지</span>
              <textarea
                value={leaveMessage}
                disabled={busy}
                onChange={(e) => setLeaveMessage(e.target.value)}
                onBlur={() => post({ section: 'welcome', field: 'message', key: 'leave', value: leaveMessage })}
              />
            </label>
          </div>
        </div>
      </div>

      <div className="guild-section">
        <p className="guild-section-title">표시 항목</p>
        <p className="guild-section-desc">메시지 안에 추가로 표시할 정보를 골라요.</p>
        <div className="guild-toggle-grid" style={{ marginTop: '0.8rem' }}>
          {INFO_TOGGLES.map((opt) => (
            <ToggleRow
              key={opt.key}
              label={opt.label}
              checked={Boolean(config.welcomeOptions[opt.key])}
              disabled={busy}
              onChange={(value) => post({ section: 'welcome', field: 'option', key: opt.key, value })}
            />
          ))}
        </div>
      </div>

      <div className="guild-section">
        <p className="guild-section-title">이미지 카드</p>
        <p className="guild-section-desc">
          켜면 알림이 글·임베드 없이 이미지 카드 한 장으로 나가요. 큰 프로필 사진과 이름, 「N번째 멤버!」(퇴장은 「함께한 지 N일」) 스티커,
          위의 입퇴장 메시지(말풍선)와 켜 둔 정보 표시가 모두 카드 안에 그려져요. 제목과 작은 문구에는{' '}
          <code>{'{이름}'}</code>(서버 닉네임), <code>{'{서버}'}</code>, <code>{'{인원}'}</code>(현재 인원)을 넣을 수 있어요. 비우면
          기본 문구로 돌아가요.
        </p>
        <div className="guild-toggle-grid" style={{ marginTop: '0.8rem' }}>
          <ToggleRow
            label="입장 알림을 카드로 보내기"
            checked={Boolean(config.welcomeOptions.joinCard)}
            disabled={busy}
            onChange={(value) => post({ section: 'welcome', field: 'option', key: 'joinCard', value })}
          />
          <ToggleRow
            label="퇴장 알림을 카드로 보내기"
            checked={Boolean(config.welcomeOptions.leaveCard)}
            disabled={busy}
            onChange={(value) => post({ section: 'welcome', field: 'option', key: 'leaveCard', value })}
          />
        </div>

        <div className="welcome-card-layout">
          <div className="admin-form" style={{ marginTop: 0 }}>
            <div className="admin-field">
              <span>테마 (크림 무료 · 💎 유료)</span>
              <div className="welcome-theme-list" role="radiogroup" aria-label="카드 테마">
                {CARD_THEMES.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    role="radio"
                    aria-checked={config.welcomeCard.theme === t.value}
                    className={`welcome-theme${config.welcomeCard.theme === t.value ? ' is-active' : ''}${t.premium && !pass?.active ? ' is-locked' : ''}`}
                    disabled={busy}
                    onClick={() => pickTheme(t)}
                  >
                    <i style={{ background: `linear-gradient(135deg, ${t.bg[0]}, ${t.bg[1]})`, borderColor: t.ring }} />
                    {t.premium && (pass?.active ? '💎 ' : '🔒 ')}
                    {t.label}
                  </button>
                ))}
              </div>
              <p className={`welcome-pass${pass?.active ? ' is-active' : ''}`}>{passLine()}</p>
              {themeLocked && (
                <p className="welcome-pass-note">지금 저장된 테마는 {storedTheme.label}이지만, 이용권이 없어 카드는 크림 테마로 나가요.</p>
              )}
              {themeNote && <p className="admin-status admin-status--error">{themeNote}</p>}
            </div>
            {CARD_TEXTS.map((field) => (
              <label key={field.key} className="admin-field">
                <span>{field.label}</span>
                <input
                  type="text"
                  maxLength={60}
                  placeholder={field.placeholder}
                  value={cardTexts[field.key] ?? ''}
                  disabled={busy}
                  onChange={(e) => setCardTexts((cur) => ({ ...cur, [field.key]: e.target.value }))}
                  onBlur={() => {
                    if ((cardTexts[field.key] ?? '') === (config.welcomeCard[field.key] ?? '')) return
                    post({ section: 'welcome', field: 'card', value: { [field.key]: cardTexts[field.key] || null } })
                  }}
                />
              </label>
            ))}
          </div>

          <div>
            <div className="welcome-preview-tabs" role="tablist">
              {[
                ['join', '입장 카드'],
                ['leave', '퇴장 카드'],
              ].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  role="tab"
                  aria-selected={previewType === value}
                  className={previewType === value ? 'is-active' : ''}
                  onClick={() => setPreviewType(value)}
                >
                  {label}
                </button>
              ))}
            </div>
            <CardPreview
              card={{ ...config.welcomeCard, ...cardTexts, theme: effectiveTheme }}
              type={previewType}
              message={previewType === 'join' ? joinMessage : leaveMessage}
              options={config.welcomeOptions}
            />
            <p className="guild-section-desc" style={{ marginTop: '0.6rem' }}>
              미리보기는 비슷한 모양이에요. 실제 카드에는 들어온 사람의 프로필 사진과 이름이 들어가고, 문구 속 이모지는 카드에서 빠져요. 디스코드의 /입퇴장 「🎨 카드 꾸미기」에서도 똑같이
              바꿀 수 있어요.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
