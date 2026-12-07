import { useCallback, useEffect, useState } from 'react'
import { NavLink, Outlet, useParams, Link, useLocation } from 'react-router-dom'
import { useDiscordUser } from '../../hooks/useDiscordUser'
import { callGuildApi } from '../guildApi'
/*
  사이드바·메뉴·목록·안내 문구는 관리자 대시보드와 같은 클래스를 빌려 쓴다.
  그 스타일은 관리자 화면 파일에만 들어 있어서, 관리자 화면을 먼저 열지 않고 내 서버로
  바로 들어오면 스타일 없이 깨졌다. 관리자 쪽 파일은 그대로 두고 여기서 직접 불러온다.
*/
import '../AdminLayout/AdminLayout.css'
import '../AdminManagePage/AdminManagePage.css'
import '../../components/AdminCharts/AdminCharts.css'
import '../../components/GuildSettings/GuildSettings.css'
import './GuildLayout.css'

// 무료 설정과 유료 기능을 나눠 보여 준다. 유료 기능은 이용권(구글 시트 「유료이용권」 상품별)이 있어야 바꿀 수 있다.
const MENU_GROUPS = [
  {
    label: '서버 설정',
    items: [
      { label: '개요', to: '', end: true },
      { label: '로그', to: 'log' },
      { label: '입퇴장', to: 'welcome' },
      { label: '티켓', to: 'ticket' },
      { label: '경고', to: 'warn' },
      { label: '멤버 제재', to: 'moderation' },
      { label: '검열 · 스팸 · 레이드', to: 'censor' },
      { label: '끝말잇기', to: 'wordchain' },
      { label: '방송알림', to: 'streamalert' },
    ],
  },
  {
    label: '💎 유료 기능',
    premium: true,
    items: [
      { label: '봇 프로필 꾸미기', icon: '🤖', to: 'profile' },
      { label: '입퇴장 카드 꾸미기', icon: '🎨', to: 'welcome-card' },
    ],
  },
]
const MENU = MENU_GROUPS.flatMap((g) => g.items)

export default function GuildLayout() {
  const { guildId } = useParams()
  const { user, loading: userLoading } = useDiscordUser()
  const location = useLocation()

  const [meta, setMeta] = useState(null)
  const [config, setConfig] = useState(null)
  const [error, setError] = useState(null)

  const refreshConfig = useCallback(() => {
    return callGuildApi(`/api/guild?resource=config&guildId=${guildId}`)
      .then((data) => setConfig(data.config))
      .catch((err) => setError(err.message))
  }, [guildId])

  useEffect(() => {
    if (!user) return
    setError(null)
    // meta 요청 하나에 config까지 같이 받는다 — 인증 체크가 걸린 요청을 동시에
    // 여러 개 날리면 디스코드 API rate limit에 걸릴 수 있어서 하나로 합쳤다.
    callGuildApi(`/api/guild?resource=meta&guildId=${guildId}`)
      .then((data) => {
        setMeta(data)
        setConfig(data.config)
      })
      .catch((err) => setError(err.message))
  }, [guildId, user])

  // 브라우저 탭에 이 서버 이름이 보이게 한다(예: 「서버이름 · 봇 프로필 | Chiyumi」).
  // 하위 페이지가 각자 정한 제목보다 나중에 실행되므로(부모 effect가 자식 뒤에 실행) 이 제목이 남는다.
  const guildName = meta?.guild?.name
  useEffect(() => {
    if (!guildName) return
    const sub = location.pathname
      .replace(`/DiscordBot/Chiyumi/servers/${guildId}`, '')
      .replace(/^\/|\/$/g, '')
    const item = MENU.find((m) => m.to === sub)
    const page = item ? item.label.replace(/\s*✨$/, '') : ''
    document.title = `${guildName}${page ? ` · ${page}` : ''} | Chiyumi`
  }, [guildName, guildId, location.pathname])

  if (userLoading) return null

  if (!user) {
    return (
      <div className="admin-page admin-page--denied">
        <p className="admin-denied-title">로그인이 필요해요</p>
        <Link to="/DiscordBot/Chiyumi/servers" className="admin-denied-back">
          내 서버로 돌아가기
        </Link>
      </div>
    )
  }

  if (error) {
    return (
      <div className="admin-page admin-page--denied">
        <p className="admin-denied-title">이 서버를 관리할 수 없어요</p>
        <p className="admin-denied-desc">{error}</p>
        <Link to="/DiscordBot/Chiyumi/servers" className="admin-denied-back">
          내 서버로 돌아가기
        </Link>
      </div>
    )
  }

  if (!meta || !config) return null

  return (
    <div className="admin-shell guild-shell">
      <aside className="admin-sidebar">
        <div className="admin-sidebar-user">
          {meta.guild.icon ? (
            <img src={meta.guild.icon} alt="" className="admin-sidebar-avatar" />
          ) : (
            <span className="admin-sidebar-avatar guild-sidebar-fallback">{meta.guild.name.slice(0, 1)}</span>
          )}
          <div className="admin-sidebar-user-info">
            <strong>{meta.guild.name}</strong>
            <span>서버 설정</span>
          </div>
        </div>

        <nav className="admin-nav">
          {MENU_GROUPS.map((group) => (
            <div key={group.label} className={`admin-nav-group${group.premium ? ' guild-nav-premium' : ''}`}>
              <p className="admin-nav-label">{group.label}</p>
              {group.items.map((item) => (
                <NavLink
                  key={item.to || 'overview'}
                  to={`/DiscordBot/Chiyumi/servers/${guildId}${item.to ? `/${item.to}` : ''}`}
                  end={item.end}
                  className={({ isActive }) =>
                    'admin-nav-link' + (isActive ? ' admin-nav-link--active' : '')
                  }
                >
                  {item.icon && (
                    <span className="guild-nav-icon" aria-hidden="true">
                      {item.icon}
                    </span>
                  )}
                  {item.label}
                </NavLink>
              ))}
            </div>
          ))}
          <Link to="/DiscordBot/Chiyumi/servers" className="admin-nav-link guild-nav-back">
            ← 다른 서버
          </Link>
        </nav>
      </aside>

      <div className="admin-content">
        <Outlet
          context={{
            guildId,
            channels: meta.channels,
            roles: meta.roles,
            config,
            refreshConfig,
          }}
        />
      </div>
    </div>
  )
}
