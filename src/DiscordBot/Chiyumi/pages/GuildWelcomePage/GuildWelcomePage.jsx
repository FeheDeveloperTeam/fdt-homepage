import { useState } from 'react'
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

// 이미지 카드 테마(봇 src/utils/welcomeCard.js의 THEMES와 같은 색)
const CARD_THEMES = [
  { value: 'cream', label: '크림(기본)', bg: ['#fff6ea', '#f3d9b1'], blob: '#ffffff', text: '#6b4a3a', name: '#4a3226', sub: '#8a6a55', ring: '#e1aa74' },
  { value: 'pink', label: '벚꽃 핑크', bg: ['#ffe3e8', '#f8b9c6'], blob: '#fff4f6', text: '#8a3c50', name: '#5e2333', sub: '#a35a6c', ring: '#ff8fab' },
  { value: 'night', label: '밤하늘', bg: ['#1f1b2e', '#3a2f5b'], blob: '#5a4a8a', text: '#ffffff', name: '#f1ecff', sub: '#c9bdf5', ring: '#b9a6ff' },
  { value: 'mint', label: '민트', bg: ['#e6fff6', '#a8e6cf'], blob: '#ffffff', text: '#2f5d50', name: '#1f4238', sub: '#4f7f71', ring: '#4fc3a1' },
]

const CARD_TEXTS = [
  { key: 'joinTitle', label: '입장 카드 제목' },
  { key: 'joinSub', label: '입장 카드 문구' },
  { key: 'leaveTitle', label: '퇴장 카드 제목' },
  { key: 'leaveSub', label: '퇴장 카드 문구' },
]

const fillCard = (text) =>
  String(text ?? '').replaceAll('{이름}', '새 멤버').replaceAll('{유저}', '새 멤버').replaceAll('{서버}', '우리 서버').replaceAll('{인원}', '128')

// 입퇴장 문구를 미리보기 글자로({유저}·{서버}를 예시 이름으로, 디스코드 꾸밈 기호는 뺌)
const fillMessage = (text) =>
  String(text ?? '')
    .replaceAll('{유저}', '새 멤버')
    .replaceAll('{서버}', '우리 서버')
    .replace(/\*\*|__|~~|\|\||`/g, '')

// 카드 아래 판의 정보 칩(봇 welcomeMessage.js의 cardInfo와 같은 순서)
function previewInfo(options, join) {
  const info = []
  if (options.showCreatedAt) info.push(['계정 생성일', '2023년 5월 3일'])
  if (options.showJoinedAt) info.push(['서버 입장일', '2026년 12월 4일'])
  if (join && options.showInviter) info.push(['초대자', '모카'])
  if (!join && options.showLeftAt) info.push(['퇴장 일시', '2026년 12월 4일 오후 3:12'])
  if (options.showMemberCount) info.push(['현재 인원', '128명'])
  return info
}

// 봇이 그리는 카드를 화면에서 비슷하게 보여 주는 미리보기(실제 카드는 프로필 사진·이름이 들어감).
// 카드를 켜면 알림은 이 이미지 한 장만 나가므로 입퇴장 문구와 켜 둔 정보도 카드 아래 판에 함께 보여 준다.
function CardPreview({ card, type, message, options }) {
  const theme = CARD_THEMES.find((t) => t.value === card.theme) ?? CARD_THEMES[0]
  const join = type === 'join'
  const text = fillMessage(message).trim()
  const info = previewInfo(options, join)
  return (
    <div
      className="welcome-card-preview"
      style={{ background: `linear-gradient(135deg, ${theme.bg[0]}, ${theme.bg[1]})` }}
      aria-label={`${join ? '입장' : '퇴장'} 카드 미리보기`}
    >
      <div className="welcome-card-avatar" style={{ borderColor: theme.ring }}>
        <span>🐾</span>
        <i className={join ? 'is-join' : 'is-leave'}>{join ? '+' : '−'}</i>
      </div>
      <strong style={{ color: theme.text }}>{fillCard(join ? card.joinTitle : card.leaveTitle)}</strong>
      <b style={{ color: theme.name }}>
        새 멤버 <small style={{ color: theme.sub }}>@new_member</small>
      </b>
      <span style={{ color: theme.sub }}>{fillCard(join ? card.joinSub : card.leaveSub)}</span>
      {(text || info.length > 0) && (
        <div className="welcome-card-panel" style={{ background: `${theme.blob}8c`, borderColor: `${theme.ring}80` }}>
          {text && <p style={{ color: theme.name }}>{text}</p>}
          {info.length > 0 && (
            <ul>
              {info.map(([label, value]) => (
                <li key={label} style={{ background: `${theme.bg[0]}e6`, borderColor: theme.ring }}>
                  <em style={{ color: theme.sub }}>{label}</em>
                  <b style={{ color: theme.name }}>{value}</b>
                </li>
              ))}
            </ul>
          )}
        </div>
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
          켜면 알림이 글·임베드 없이 이미지 카드 한 장으로 나가요. 프로필 사진·이름과 카드 제목·문구, 위의 입퇴장 메시지와 켜 둔 정보 표시가 모두 카드
          안에 그려져요. 카드 문구에는{' '}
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
              <span>테마</span>
              <div className="welcome-theme-list" role="radiogroup" aria-label="카드 테마">
                {CARD_THEMES.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    role="radio"
                    aria-checked={config.welcomeCard.theme === t.value}
                    className={`welcome-theme${config.welcomeCard.theme === t.value ? ' is-active' : ''}`}
                    disabled={busy}
                    onClick={() => post({ section: 'welcome', field: 'card', value: { theme: t.value } })}
                  >
                    <i style={{ background: `linear-gradient(135deg, ${t.bg[0]}, ${t.bg[1]})`, borderColor: t.ring }} />
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
            {CARD_TEXTS.map((field) => (
              <label key={field.key} className="admin-field">
                <span>{field.label}</span>
                <input
                  type="text"
                  maxLength={60}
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
              card={{ ...config.welcomeCard, ...cardTexts, theme: config.welcomeCard.theme }}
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
