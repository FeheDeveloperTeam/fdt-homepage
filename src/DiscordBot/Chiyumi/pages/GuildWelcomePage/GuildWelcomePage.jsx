import { useEffect, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { useDocumentTitle } from '../../../../hooks/useDocumentTitle'
import { ToggleRow, ChannelSelect } from '../../components/GuildSettings/GuildSettings'
import WelcomeCardPreview from '../../components/WelcomeCardPreview/WelcomeCardPreview'
import { themeOf, passSummary } from '../../components/WelcomeCardPreview/cardThemes'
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

// 카드 테마·문구는 유료 기능 메뉴의 「입퇴장 카드 꾸미기」(GuildWelcomeCardPage)로 옮겼다.
// 여기서는 맨 위 배너로 지금 카드 상태를 보여 주고 그 화면으로 보낸다.
function CardPromo({ guildId, config, pass, joinMessage }) {
  const options = config.welcomeOptions
  const stored = themeOf(config.welcomeCard.theme)
  const locked = Boolean(stored.premium && pass && !pass.error && !pass.active)
  // 카드를 켜도 알림 자체가 꺼져 있거나 채널이 없으면 안 나가므로 실제로 나가는 것만 센다
  const cardOn = [
    options.joinCard && options.joinEnabled && config.joinChannelId && '입장',
    options.leaveCard && options.leaveEnabled && config.leaveChannelId && '퇴장',
  ].filter(Boolean)
  return (
    <Link to={`/DiscordBot/Chiyumi/servers/${guildId}/welcome-card`} className="welcome-promo">
      <div className="welcome-promo-text">
        <span className="welcome-promo-tag">✨ 이미지 카드 · 💎 GIF 템플릿</span>
        <strong>입퇴장 알림을 귀여운 카드 한 장으로 꾸며 보세요</strong>
        <p>
          {cardOn.length ? `지금 ${cardOn.join('·')} 알림이 카드로 나가요` : '지금은 카드를 쓰지 않고 글로 나가요'} · 테마 {locked ? '크림 (이용권 없음)' : stored.label}
        </p>
        <p className="welcome-promo-pass">{passSummary(pass)}</p>
        <span className="welcome-promo-cta">카드 꾸미러 가기 →</span>
      </div>
      <div className="welcome-promo-card" aria-hidden="true">
        <WelcomeCardPreview
          card={{ ...config.welcomeCard, theme: locked ? 'cream' : stored.value }}
          type="join"
          message={joinMessage}
          options={{}}
        />
      </div>
    </Link>
  )
}

export default function GuildWelcomePage() {
  useDocumentTitle('입퇴장', 'Chiyumi')
  const { guildId, channels, config, refreshConfig } = useOutletContext()

  const [joinMessage, setJoinMessage] = useState(config.welcomeMessages.join)
  const [leaveMessage, setLeaveMessage] = useState(config.welcomeMessages.leave)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState(null)
  // 「입퇴장카드」 유료 이용권: null(불러오는 중) · { active, permanent, endDate } · { error }
  const [pass, setPass] = useState(null)

  useEffect(() => {
    let alive = true
    callGuildApi(`/api/guild?resource=premium&guildId=${guildId}`)
      .then((data) => alive && setPass(data.welcomeCard))
      .catch((err) => alive && setPass({ error: err.message }))
    return () => {
      alive = false
    }
  }, [guildId])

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

      <CardPromo guildId={guildId} config={config} pass={pass} joinMessage={joinMessage} />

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
        <p className="guild-section-desc">메시지(카드를 쓰면 카드 아래 칩) 안에 추가로 표시할 정보를 골라요.</p>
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
    </div>
  )
}
