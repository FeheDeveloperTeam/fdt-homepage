import { useEffect, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { useDocumentTitle } from '../../../../hooks/useDocumentTitle'
import { callGuildApi } from '../guildApi'
import { fileToDataUri } from './imageData'
import { PREMIUM_APPLY_URL } from '../../premiumApply'
import '../AdminForm.css'
import '../../components/GuildSettings/GuildSettings.css'
import './GuildProfilePage.css'

// 유료: 이 서버에서만 보이는 치유미 프로필(이름·프로필 사진·배너·소개글)을 바꾼다.
// 이용권은 운영자가 구글 시트 「유료이용권」 탭에 적고, 여기서는 읽기만 한다(api/_lib/premiumSheets.js).
const NICK_MAX = 32
const BIO_MAX = 190

function SubscriptionBox({ subscription }) {
  if (subscription.permanent) {
    return (
      <p className="gp-sub gp-sub--on">
        ✅ 이용 중 · <strong>영구 이용권</strong> (기간 제한 없음)
      </p>
    )
  }
  if (subscription.active) {
    return (
      <p className="gp-sub gp-sub--on">
        ✅ 이용 중 · 만료일 <strong>{subscription.endDate}</strong>
        {subscription.daysLeft === 0 ? ' (오늘까지)' : ` (${subscription.daysLeft}일 남음)`}
      </p>
    )
  }
  return (
    <div className="gp-sub gp-sub--off">
      <p>
        <strong>이 서버에는 이용권이 없어요.</strong>
        {subscription.endDate ? ` (${subscription.endDate}에 끝났어요)` : ''}
      </p>
      <p>
        봇 프로필 꾸미기는 서버마다 한 달 단위로 쓰는 유료 기능이에요. 이용 신청은{' '}
        <a href={PREMIUM_APPLY_URL} target="_blank" rel="noreferrer">
          치유미 서포트 서버
        </a>
        에서 해 주세요.
      </p>
    </div>
  )
}

function Preview({ profile, nick, bio, bioBlank }) {
  const banner = profile.bannerUrl || profile.defaultBannerUrl
  return (
    <div className="gp-card" aria-label="미리보기">
      <div className="gp-card-banner" style={banner ? { backgroundImage: `url(${banner})` } : undefined} />
      <img className="gp-card-avatar" src={profile.avatarUrl || profile.defaultAvatarUrl} alt="" />
      <div className="gp-card-body">
        <p className="gp-card-name">
          {nick || profile.defaultName} <span className="gp-card-tag">APP</span>
        </p>
        {!bioBlank && <p className={`gp-card-bio${bio ? '' : ' gp-card-bio--default'}`}>{bio || '(기본 치유미 소개글)'}</p>}
      </div>
    </div>
  )
}

// blank: 「아예 빼기」 상태(프로필 사진은 true, 배너는 단색 색상 문자열). onBlank(color)로 뺀다.
function ImagePicker({ label, desc, kind, currentUrl, defaultUrl, blank, disabled, onSave, onBlank }) {
  const [pending, setPending] = useState(null)
  const [error, setError] = useState(null)
  const [color, setColor] = useState(typeof blank === 'string' ? blank : '#2b2d31')

  const nowText = blank
    ? kind === 'banner'
      ? `지금: 배너 없이 단색(${blank})`
      : '지금: 사진 없이 비워 둠'
    : currentUrl
      ? '지금: 직접 올린 이미지'
      : '지금: 기본 치유미 이미지'

  async function pick(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setError(null)
    try {
      setPending(await fileToDataUri(file, kind))
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="guild-section">
      <p className="guild-section-title">{label}</p>
      <p className="guild-section-desc">{desc}</p>
      <div className={`gp-image gp-image--${kind}`}>
        {pending || currentUrl || defaultUrl ? <img src={pending || currentUrl || defaultUrl} alt="" /> : <span>기본 이미지 없음</span>}
      </div>
      <p className="gp-now">{pending ? '새로 고른 이미지 미리보기 · 적용을 눌러야 바뀌어요' : nowText}</p>
      {error && <p className="admin-status admin-status--error">{error}</p>}
      <div className="admin-actions">
        <label className={`admin-btn admin-btn--neutral gp-file${disabled ? ' is-disabled' : ''}`}>
          이미지 고르기
          <input type="file" accept="image/png,image/jpeg,image/gif,image/webp" onChange={pick} disabled={disabled} hidden />
        </label>
        <button
          type="button"
          className="admin-btn admin-btn--accent"
          disabled={disabled || !pending}
          onClick={async () => {
            if (await onSave(pending)) setPending(null)
          }}
        >
          적용
        </button>
        {currentUrl && (
          <button type="button" className="admin-btn admin-btn--neutral" disabled={disabled} onClick={() => onSave(null)}>
            기본 치유미로
          </button>
        )}
      </div>
      <div className="gp-blank">
        <span className="gp-blank-label">{kind === 'banner' ? '배너 아예 빼기' : '프로필 사진 아예 빼기'}</span>
        <span className="gp-blank-desc">
          {kind === 'banner'
            ? '기본 치유미 배너 대신, 그림 없이 고른 색 한 가지로만 채워요.'
            : '기본 치유미 사진 대신, 아무 그림 없이 투명하게 비워요.'}
        </span>
        <div className="admin-actions">
          {kind === 'banner' && (
            <input
              type="color"
              className="gp-color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              disabled={disabled}
              aria-label="배너 색"
            />
          )}
          <button
            type="button"
            className="admin-btn admin-btn--neutral"
            disabled={disabled || (kind === 'banner' ? blank === color : blank === true)}
            onClick={() => onBlank(kind === 'banner' ? color : undefined)}
          >
            {kind === 'banner' ? '이 색으로 배너 빼기' : '사진 빼기'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function GuildProfilePage() {
  useDocumentTitle('봇 프로필', 'Chiyumi')
  const { guildId } = useOutletContext()

  const [state, setState] = useState(null)
  const [nick, setNick] = useState('')
  const [bio, setBio] = useState('')
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState(null)
  const [loadError, setLoadError] = useState(null)

  function apply(data) {
    setState(data)
    setNick(data.profile.nick)
    setBio(data.profile.bio)
  }

  useEffect(() => {
    callGuildApi(`/api/guild?resource=profile&guildId=${guildId}`)
      .then(apply)
      .catch((err) => setLoadError(err.message))
  }, [guildId])

  async function send(action, value, doneText, extra = {}) {
    setBusy(true)
    setStatus(null)
    try {
      const data = await callGuildApi(`/api/guild?resource=profile&guildId=${guildId}`, {
        method: 'POST',
        body: JSON.stringify({ action, value, ...extra }),
      })
      apply(data)
      setStatus({ type: 'success', text: doneText })
      return true
    } catch (err) {
      setStatus({ type: 'error', text: err.message })
      return false
    } finally {
      setBusy(false)
    }
  }

  if (loadError) return <p className="admin-status admin-status--error">{loadError}</p>
  if (!state) return <p className="admin-page-desc">불러오는 중…</p>

  const { subscription, profile } = state
  const blanks = state.blanks || {}
  const locked = busy || !subscription.active
  const hasCustom = Boolean(profile.nick || profile.bio || blanks.bio || profile.avatarUrl || profile.bannerUrl)

  return (
    <div>
      <p className="eyebrow">Premium</p>
      <h1 className="admin-page-title">봇 프로필 꾸미기</h1>
      <p className="admin-page-desc">
        이 서버에서만 보이는 치유미의 이름, 프로필 사진, 배너, 소개글을 바꿔요. 다른 서버의 치유미는 그대로예요.
        디스코드·다른 사람을 사칭하거나 부적절한 이미지는 쓸 수 없고, 운영자가 해제할 수 있어요(
        <Link to="/DiscordBot/Chiyumi/terms">이용약관</Link>).
      </p>

      <SubscriptionBox subscription={subscription} />
      {status && <p className={`admin-status admin-status--${status.type}`}>{status.text}</p>}

      <div className="gp-layout">
        <div className="gp-preview">
          <p className="guild-section-title">미리보기</p>
          <Preview profile={profile} nick={nick} bio={bio} bioBlank={blanks.bio && !bio} />
          {hasCustom && (
            <button
              type="button"
              className="admin-btn admin-btn--danger gp-reset"
              disabled={busy}
              onClick={() => send('reset', null, '기본 치유미로 되돌렸어요.')}
            >
              기본 치유미로 모두 되돌리기
            </button>
          )}
        </div>

        <div className="gp-forms">
          <div className="guild-section">
            <p className="guild-section-title">이름</p>
            <p className="guild-section-desc">서버 멤버 목록과 채팅에 보이는 이름이에요. 비우면 기본 이름(치유미)으로 돌아가요. 디스코드는 이름을 빈칸으로 둘 수 없어서 이름은 뺄 수 없어요.</p>
            <label className="admin-field">
              <span>새 이름 · {nick.length}/{NICK_MAX}자</span>
              <input value={nick} maxLength={NICK_MAX} disabled={locked} onChange={(e) => setNick(e.target.value)} placeholder={profile.defaultName} />
            </label>
            <div className="admin-actions">
              <button type="button" className="admin-btn admin-btn--accent" disabled={locked || nick === profile.nick} onClick={() => send('nick', nick, '이름을 바꿨어요.')}>
                적용
              </button>
            </div>
          </div>

          <div className="guild-section">
            <p className="guild-section-title">소개글</p>
            <p className="guild-section-desc">프로필을 눌렀을 때 보이는 글이에요. 칸을 비우고 적용하면 기본 치유미 소개글로 돌아가요.</p>
            <label className="admin-field">
              <span>새 소개글 · {bio.length}/{BIO_MAX}자</span>
              <textarea rows={4} value={bio} maxLength={BIO_MAX} disabled={locked} onChange={(e) => setBio(e.target.value)} />
            </label>
            <div className="admin-actions">
              <button type="button" className="admin-btn admin-btn--accent" disabled={locked || (bio === profile.bio && !(blanks.bio && bio === ''))} onClick={() => send('bio', bio, bio ? '소개글을 바꿨어요.' : '기본 치유미 소개글로 되돌렸어요.')}>
                {bio ? '적용' : '기본 소개글로'}
              </button>
            </div>
            <p className="gp-now">{blanks.bio ? '지금: 소개글 없이 비워 둠' : profile.bio ? '지금: 직접 쓴 소개글' : '지금: 기본 치유미 소개글'}</p>
            <div className="gp-blank">
              <span className="gp-blank-label">소개글 아예 빼기</span>
              <span className="gp-blank-desc">기본 치유미 소개글도 보이지 않게, 프로필에서 소개글을 비워요.</span>
              <div className="admin-actions">
                <button type="button" className="admin-btn admin-btn--neutral" disabled={locked || blanks.bio} onClick={() => send('blank', null, '소개글을 뺐어요.', { field: 'bio' })}>
                  소개글 빼기
                </button>
              </div>
            </div>
          </div>

          <ImagePicker
            label="프로필 사진"
            desc="정사각형으로 잘라 512×512로 올려요. 움직이는 GIF는 3MB까지 그대로 올라가요."
            kind="avatar"
            currentUrl={profile.avatarUrl}
            defaultUrl={profile.defaultAvatarUrl}
            blank={blanks.avatar}
            disabled={locked}
            onSave={(value) => send('avatar', value, value ? '프로필 사진을 바꿨어요.' : '프로필 사진을 기본으로 되돌렸어요.')}
            onBlank={() => send('blank', null, '프로필 사진을 뺐어요.', { field: 'avatar' })}
          />
          <ImagePicker
            label="배너"
            desc="프로필 위쪽 배경이에요. 5:2 비율(960×384)로 잘라 올려요. 움직이는 GIF는 3MB까지 그대로 올라가요."
            kind="banner"
            currentUrl={profile.bannerUrl}
            defaultUrl={profile.defaultBannerUrl}
            blank={blanks.banner}
            disabled={locked}
            onSave={(value) => send('banner', value, value ? '배너를 바꿨어요.' : '배너를 기본으로 되돌렸어요.')}
            onBlank={(color) => send('blank', null, '배너를 뺐어요.', { field: 'banner', color })}
          />
        </div>
      </div>

      <p className="admin-page-desc gp-note">
        디스코드에 반영되기까지 몇 초 걸릴 수 있어요. 짧은 시간에 여러 번 바꾸면 디스코드가 잠시 막을 수 있어요. 이용권 기간이 끝나면
        치유미가 자동으로 기본 프로필로 돌아가요.
      </p>
    </div>
  )
}
