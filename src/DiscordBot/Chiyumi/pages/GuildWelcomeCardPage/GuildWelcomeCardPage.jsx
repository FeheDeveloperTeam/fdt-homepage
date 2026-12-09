import { useEffect, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { useDocumentTitle } from '../../../../hooks/useDocumentTitle'
import { ToggleRow } from '../../components/GuildSettings/GuildSettings'
import WelcomeCardPreview from '../../components/WelcomeCardPreview/WelcomeCardPreview'
import CardEffect from '../../components/WelcomeCardPreview/CardEffect'
import {
  STATIC_THEMES,
  GIF_THEMES,
  FREE_THEME_NAMES,
  GIF_THEME_NAMES,
  themeOf,
  passSummary,
} from '../../components/WelcomeCardPreview/cardThemes'
import { PREMIUM_APPLY_URL } from '../../premiumApply'
import { callGuildApi } from '../guildApi'
import '../AdminForm.css'
import './GuildWelcomeCardPage.css'

// 유료 기능 메뉴의 「입퇴장 카드 꾸미기」: 입퇴장 알림을 이미지 카드 한 장으로 보내는 설정과 테마·문구.
// 카드와 기본 테마 4가지는 무료, 움직이는 GIF 템플릿(치유미 전용 고양이 별자리·냥이 풍선 포함)은 「입퇴장카드」 이용권(구글 시트 「유료이용권」)이 있어야 한다.
// 이용권 신청은 치유미 서포트 디스코드 서버(PREMIUM_APPLY_URL)에서 받는다.
const CARD_TEXTS = {
  join: [
    { key: 'joinTitle', label: '제목', placeholder: '비우면 기본 제목 「환영해요!」' },
    { key: 'joinSub', label: '작은 문구 (선택)', placeholder: '비우면 넣지 않아요' },
  ],
  leave: [
    { key: 'leaveTitle', label: '제목', placeholder: '비우면 기본 제목 「안녕히 가세요」' },
    { key: 'leaveSub', label: '작은 문구 (선택)', placeholder: '비우면 넣지 않아요' },
  ],
}

function PassBox({ pass }) {
  if (pass?.active) {
    return (
      <div className="wcp-pass wcp-pass--on">
        <span className="wcp-pass-gem" aria-hidden="true">💎</span>
        <div>
          <strong>{passSummary(pass).replace(/^💎\s*/u, '')}</strong>
          <p>움직이는 GIF 템플릿 {GIF_THEMES.length}가지를 마음껏 고를 수 있어요.</p>
        </div>
      </div>
    )
  }
  return (
    <div className="wcp-pass">
      <span className="wcp-pass-gem" aria-hidden="true">{pass?.error ? '⚠️' : '🎁'}</span>
      <div className="wcp-pass-body">
        <strong>{pass?.error ? `이용권을 확인하지 못했어요: ${pass.error}` : `카드와 기본 테마 ${STATIC_THEMES.length}가지는 무료예요`}</strong>
        <p>
          움직이는 GIF 템플릿({GIF_THEME_NAMES})은 「입퇴장카드」 유료 이용권이 있는 서버에서 쓸 수 있어요
          {pass?.endDate && !pass.active && (
            <>
              {' '}(이 서버 이용권은 <span className="wcp-nowrap">{pass.endDate}</span>에 끝났어요)
            </>
          )}
          .
        </p>
        <a className="wcp-apply" href={PREMIUM_APPLY_URL} target="_blank" rel="noreferrer">
          💎 치유미 서포트 서버에서 이용권 신청하기
        </a>
      </div>
    </div>
  )
}

// 테마 타일 하나. GIF 템플릿은 작은 카드 위에 장식이 실제로 움직인다
function ThemeTile({ theme: t, active, locked, shake, busy, onPick }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      className={`wcp-theme${active ? ' is-active' : ''}${locked ? ' is-locked' : ''}${t.premium ? ' is-premium' : ''}${shake ? ' is-shake' : ''}`}
      disabled={busy}
      onClick={() => onPick(t)}
    >
      <span className="wcp-theme-swatch" style={{ background: `linear-gradient(135deg, ${t.bg[0]}, ${t.bg[1]})` }}>
        {t.animated && <CardEffect kind={t.animated} density={0.6} scale={2.6} />}
        <i style={{ borderColor: t.ring }} />
        <b style={{ background: t.accent }} />
        <b style={{ background: t.bubble }} />
        {locked && <span className="wcp-theme-lock">🔒</span>}
        {active && <span className="wcp-theme-check">✓</span>}
      </span>
      <span className="wcp-theme-name">{t.label}</span>
      <span className={`wcp-theme-tag${t.premium ? ' is-paid' : ''}`}>{t.signature ? '💎 치유미 전용' : t.premium ? '💎 GIF' : '무료'}</span>
    </button>
  )
}

export default function GuildWelcomeCardPage() {
  useDocumentTitle('입퇴장 카드 꾸미기', 'Chiyumi')
  const { guildId, config, refreshConfig } = useOutletContext()

  const [cardTexts, setCardTexts] = useState(() => ({ ...config.welcomeCard }))
  const [previewType, setPreviewType] = useState('join')
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState(null)
  // 「입퇴장카드」 유료 이용권: null(불러오는 중) · { active, permanent, endDate, daysLeft } · { error }
  const [pass, setPass] = useState(null)
  const [themeNote, setThemeNote] = useState(null)
  // 잠긴 테마를 누르면 그 타일만 살짝 흔든다(같은 테마를 또 눌러도 다시 흔들리게 횟수를 key로)
  const [shake, setShake] = useState({ value: null, n: 0 })

  useEffect(() => {
    let alive = true
    callGuildApi(`/api/guild?resource=premium&guildId=${guildId}`)
      .then((data) => alive && setPass(data.welcomeCard))
      .catch((err) => alive && setPass({ error: err.message }))
    return () => {
      alive = false
    }
  }, [guildId])

  const options = config.welcomeOptions
  const storedTheme = themeOf(config.welcomeCard.theme)
  // 이용권이 없거나 끝났으면 봇은 크림으로 그린다 — 미리보기도 실제로 나가는 모양으로
  const themeLocked = Boolean(storedTheme.premium && pass && !pass.error && !pass.active)
  const effectiveTheme = themeLocked ? 'cream' : storedTheme.value

  async function post(body, okText) {
    setBusy(true)
    setStatus(null)
    try {
      await callGuildApi(`/api/guild?resource=config&guildId=${guildId}`, {
        method: 'POST',
        body: JSON.stringify(body),
      })
      await refreshConfig()
      if (okText) setStatus({ type: 'success', text: okText })
    } catch (err) {
      setStatus({ type: 'error', text: err.message })
    } finally {
      setBusy(false)
    }
  }

  function pickTheme(t) {
    setThemeNote(null)
    if (t.premium && !pass?.active) {
      setShake((cur) => ({ value: t.value, n: cur.n + 1 }))
      setThemeNote(
        pass?.error
          ? { text: '이용권을 확인하지 못해서 GIF 템플릿을 고를 수 없어요. 잠시 후 다시 시도해주세요. (오류 코드: PREMIUM-001)' }
          : {
              text: `${t.label}${t.animated ? ' GIF 템플릿' : ' 테마'}은 「입퇴장카드」 유료 이용권이 있는 서버에서만 쓸 수 있어요. (오류 코드: WELCOME-003)`,
              apply: true,
            },
      )
      return
    }
    if (t.value === config.welcomeCard.theme) return
    post({ section: 'welcome', field: 'card', value: { theme: t.value } }, `${t.label} 테마로 바꿨어요.`)
  }

  function saveText(key) {
    if ((cardTexts[key] ?? '') === (config.welcomeCard[key] ?? '')) return
    post({ section: 'welcome', field: 'card', value: { [key]: cardTexts[key] || null } }, '카드 문구를 저장했어요.')
  }

  // 카드를 켰는데 알림 자체가 꺼져 있거나 채널이 없으면 아무것도 안 나간다 — 바로 알려 준다
  const sendWarnings = []
  if (options.joinCard && (!options.joinEnabled || !config.joinChannelId)) sendWarnings.push('입장')
  if (options.leaveCard && (!options.leaveEnabled || !config.leaveChannelId)) sendWarnings.push('퇴장')
  const welcomePath = `/DiscordBot/Chiyumi/servers/${guildId}/welcome`

  return (
    <div className="wcp-page">
      <p className="eyebrow">Premium</p>
      <h1 className="admin-page-title">입퇴장 카드 꾸미기</h1>
      <p className="admin-page-desc">
        멤버가 들어오거나 나갈 때 알림을 글 대신 귀여운 이미지 카드 한 장으로 보내요. 카드 사용과 기본 테마({FREE_THEME_NAMES})는 무료이고,
        움직이는 GIF 템플릿은 💎 유료예요. GIF 카드에는 치유미 표시로 프로필에 고양이 귀가 돋아요.
      </p>

      <PassBox pass={pass} />
      {status && <p className={`admin-status admin-status--${status.type}`}>{status.text}</p>}

      <div className="wcp-layout">
        <div className="wcp-steps">
          <section className="wcp-step">
            <p className="wcp-step-title">
              <span className="wcp-step-num">1</span>카드로 보내기
            </p>
            <p className="guild-section-desc">켜면 알림이 글·임베드 없이 카드 이미지 한 장으로 나가요.</p>
            <div className="wcp-toggles">
              <ToggleRow
                label="입장 알림을 카드로"
                checked={Boolean(options.joinCard)}
                disabled={busy}
                onChange={(value) => post({ section: 'welcome', field: 'option', key: 'joinCard', value })}
              />
              <ToggleRow
                label="퇴장 알림을 카드로"
                checked={Boolean(options.leaveCard)}
                disabled={busy}
                onChange={(value) => post({ section: 'welcome', field: 'option', key: 'leaveCard', value })}
              />
            </div>
            {sendWarnings.length > 0 && (
              <p className="wcp-warn">
                {sendWarnings.join('·')} 알림이 꺼져 있거나 채널이 정해지지 않아 카드가 나가지 않아요.{' '}
                <Link to={welcomePath}>입퇴장 설정에서 켜기 →</Link>
              </p>
            )}
          </section>

          <section className="wcp-step">
            <p className="wcp-step-title">
              <span className="wcp-step-num">2</span>테마 고르기
            </p>
            {[
              ['기본 테마', STATIC_THEMES, null],
              [
                '🎞️ GIF 템플릿',
                GIF_THEMES,
                '꽃잎·눈·색종이·별, 치유미 전용 고양이 별자리·냥이 풍선이 움직이는 카드로 나가요. 프로필에 고양이 귀가 돋아 까딱이고 반짝이가 둘레를 돌아요.',
              ],
            ].map(([groupTitle, themes, groupDesc]) => (
              <div key={groupTitle} className="wcp-theme-group">
                <p className="wcp-theme-group-title">{groupTitle}</p>
                {groupDesc && <p className="guild-section-desc">{groupDesc}</p>}
                <div className="wcp-themes" role="radiogroup" aria-label={groupTitle}>
                  {themes.map((t) => (
                    <ThemeTile
                      key={shake.value === t.value ? `${t.value}-${shake.n}` : t.value}
                      theme={t}
                      active={config.welcomeCard.theme === t.value}
                      locked={Boolean(t.premium && !pass?.active)}
                      shake={shake.value === t.value}
                      busy={busy}
                      onPick={pickTheme}
                    />
                  ))}
                </div>
              </div>
            ))}
            {themeLocked && (
              <p className="wcp-warn">
                저장된 테마는 {storedTheme.label}이지만 이용권이 없어 지금은 크림 테마로 나가요. 이용권이 다시 생기면 {storedTheme.label}로 돌아가요.
              </p>
            )}
            {themeNote && (
              <div className="wcp-note">
                <p className="admin-status admin-status--error">{themeNote.text}</p>
                {themeNote.apply && (
                  <a className="wcp-apply" href={PREMIUM_APPLY_URL} target="_blank" rel="noreferrer">
                    💎 치유미 서포트 서버에서 이용권 신청하기
                  </a>
                )}
              </div>
            )}
          </section>

          <section className="wcp-step">
            <p className="wcp-step-title">
              <span className="wcp-step-num">3</span>카드 문구
            </p>
            <p className="guild-section-desc">
              <code>{'{이름}'}</code>(서버 닉네임), <code>{'{서버}'}</code>, <code>{'{인원}'}</code>(현재 인원)을 넣을 수 있어요. 칸을 벗어나면
              저장돼요.
            </p>
            <div className="wcp-texts">
              {[
                ['join', '입장 카드'],
                ['leave', '퇴장 카드'],
              ].map(([type, title]) => (
                <div key={type} className="admin-form wcp-text-group" onFocus={() => setPreviewType(type)}>
                  <p className="wcp-text-title">{title}</p>
                  {CARD_TEXTS[type].map((field) => (
                    <label key={field.key} className="admin-field">
                      <span>{field.label}</span>
                      <input
                        type="text"
                        maxLength={60}
                        placeholder={field.placeholder}
                        value={cardTexts[field.key] ?? ''}
                        disabled={busy}
                        onChange={(e) => setCardTexts((cur) => ({ ...cur, [field.key]: e.target.value }))}
                        onBlur={() => saveText(field.key)}
                      />
                    </label>
                  ))}
                </div>
              ))}
            </div>
            <p className="guild-section-desc wcp-more">
              카드 말풍선에는 입퇴장 메시지가, 아래 칩에는 켜 둔 표시 항목(계정 생성일 등)이 들어가요.{' '}
              <Link to={welcomePath}>입퇴장 메시지·표시 항목 바꾸기 →</Link>
            </p>
          </section>
        </div>

        <aside className="wcp-preview">
          <div className="wcp-preview-head">
            <p className="guild-section-title">미리보기</p>
            <div className="wcp-preview-tabs" role="tablist">
              {[
                ['join', '입장'],
                ['leave', '퇴장'],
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
          </div>
          <WelcomeCardPreview
            card={{ ...config.welcomeCard, ...cardTexts, theme: effectiveTheme }}
            type={previewType}
            message={previewType === 'join' ? config.welcomeMessages.join : config.welcomeMessages.leave}
            options={options}
          />
          <p className="guild-section-desc wcp-preview-note">
            실제 카드에는 들어온 사람의 프로필 사진과 이름이 들어가고, 문구 속 이모지는 빠져요. 디스코드 /입퇴장 「🎨 카드 꾸미기」에서도 똑같이 바꿀 수
            있어요.
          </p>
        </aside>
      </div>
    </div>
  )
}
