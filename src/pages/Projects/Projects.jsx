import { Link, Navigate, useParams } from 'react-router-dom'
import Seo from '../../components/Seo/Seo'
import { Star } from '../../components/Decor/Decor'
import { NetworkArt, ScheduleArt, SuneungArt, WikiArt } from '../../components/ProjectArt/ProjectArt'
import chiyumi from '../../assets/images/site/chiyumi-hello.webp'
import { SEO_DATA } from '../../seoData'
import styles from './Projects.module.css'

function IconBot() {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="4" y="8" width="16" height="11" rx="3" />
      <path d="M12 8V4" strokeLinecap="round" />
      <circle cx="12" cy="3" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="9" cy="13.5" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="15" cy="13.5" r="1.4" fill="currentColor" stroke="none" />
      <path d="M2.5 12v3M21.5 12v3" strokeLinecap="round" />
    </svg>
  )
}

function IconFolder() {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M3.5 6.5a1.5 1.5 0 0 1 1.5-1.5h4.2l2 2.2H19a1.5 1.5 0 0 1 1.5 1.5v9.3a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5V6.5Z" strokeLinejoin="round" />
    </svg>
  )
}

function IconBook() {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M4 4.5C4 3.7 4.7 3 5.5 3H12v18H5.5c-.8 0-1.5-.7-1.5-1.5v-15Z" strokeLinejoin="round" />
      <path d="M20 4.5c0-.8-.7-1.5-1.5-1.5H12v18h6.5c.8 0 1.5-.7 1.5-1.5v-15Z" strokeLinejoin="round" />
      <path d="M12 3v18" />
    </svg>
  )
}

const CATEGORIES = [
  { key: 'discord-bot', label: '디스코드 봇', Icon: IconBot },
  { key: 'general', label: '일반 프로젝트', Icon: IconFolder },
  { key: 'wiki', label: '위키', Icon: IconBook },
]

function ChiyumiArt() {
  return <img src={chiyumi} alt="찻잔을 들고 손을 흔드는 치유미" width="816" height="1229" />
}

// theme: 프로젝트마다 다른 무대 색(Projects.module.css의 같은 이름 클래스), Art: 무대에 올리는 그림
const PROJECTS = [
  {
    category: 'discord-bot',
    name: '치유미 (Chiyumi)',
    theme: 'chiyumi',
    Art: ChiyumiArt,
    description: '서버 운영과 놀이 기능을 함께 제공하는 디스코드 봇입니다.',
    features: [
      'AI 채팅 · 기억',
      '인증 · 티켓 · 로그 · 검열',
      '출석 · 코인 · 도박 미니게임',
      '고양이 키우기',
      '채팅/음성 순위',
      '롤 전적검색',
      '끝말잇기 파티 게임',
    ],
    github: 'https://github.com/FeheDeveloperTeam/Chiyumi',
    invite:
      'https://discord.com/oauth2/authorize?client_id=1517170922732388423&scope=bot&permissions=0',
    dashboard: '/DiscordBot/Chiyumi',
  },
  {
    category: 'general',
    name: '네트워크 테스트',
    theme: 'network',
    Art: NetworkArt,
    description: SEO_DATA['/utility/network-test'].description,
    features: ['IP 주소 확인', '지연 시간 측정', '다운로드 속도 측정'],
    link: '/utility/network-test',
  },
  {
    category: 'general',
    name: '수능 카운트다운',
    theme: 'suneung',
    Art: SuneungArt,
    description: '수능까지 남은 시간을 한국 시간 기준으로 초 단위까지 세는 수능 D-Day 타이머입니다. 실제 시험 시간과 종소리로 연습하는 실전 타이머, 교실 화면 모드, D-Day 배경화면 만들기도 있습니다.',
    features: ['한국 시간 기준 수능 디데이', '수능 실전 타이머', '교실 화면 모드', 'D-Day 배경화면', '앞으로 10년 수능 날짜', '응원 문구 30개', '공부 백색소음 10가지', '테마 색 바꾸기'],
    link: '/utility/suneung',
  },
  {
    category: 'general',
    name: '방송 일정표 메이커',
    theme: 'schedule',
    Art: ScheduleArt,
    description: SEO_DATA['/utility/stream-schedule'].description,
    features: ['계절·자연·스포츠·게임 테마 21가지 카테고리', '무료 템플릿 64종', '가로·정사각·세로·스토리 크기', '모든 템플릿에 자캐 넣기', '글자색 바꾸기', '로그인 없이 체험 저장·로그인하면 7일에 5번', '이용권 선물·선물 코드', '처음 쓰는 사람용 사용법 안내', '포토샵식 프리미엄 편집기'],
    link: '/utility/stream-schedule',
  },
  {
    category: 'wiki',
    name: '마인크래프트 위키',
    theme: 'wiki',
    Art: WikiArt,
    description: SEO_DATA['/wiki/minecraft'].description,
    features: ['모드팩', '서버 소프트웨어', '명령어', '게임모드'],
    link: '/wiki/minecraft',
  },
]

function Projects() {
  const { category } = useParams()
  const isValidCategory = CATEGORIES.some((c) => c.key === category)

  if (!isValidCategory) {
    return <Navigate to={`/projects/${CATEGORIES[0].key}`} replace />
  }

  const activeCategory = category
  const visibleProjects = PROJECTS.filter((project) => project.category === activeCategory)
  const seoPath = `/projects/${activeCategory}`

  return (
    <section className="fdt-under-footer">
      <Seo {...SEO_DATA[seoPath]} path={seoPath} />
      <header className={styles.head}>
        <h1 className="fdt-display">프로젝트</h1>
        <div>
          <p>FDT가 직접 운영하고 있는 프로젝트를 소개합니다.</p>
          <nav className={styles.tabs} aria-label="프로젝트 종류">
            {CATEGORIES.map((cat) => (
              <Link
                key={cat.key}
                to={`/projects/${cat.key}`}
                aria-current={cat.key === activeCategory ? 'page' : undefined}
              >
                <cat.Icon />
                {cat.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      {visibleProjects.map(({ Art, ...project }) => (
        <article key={project.name} className={`${styles.stage} ${styles[project.theme]}`}>
          <div className={styles.stageInner}>
            <div className={styles.art}><Art /></div>
            <div className={styles.content}>
              <h2 className="fdt-display">{project.name}</h2>
              <p className={styles.description}>{project.description}</p>
              <ul className={styles.features}>
                {project.features.map((feature) => (
                  <li key={feature}><Star size={15} />{feature}</li>
                ))}
              </ul>
              <div className={styles.actions}>
                {project.invite && (
                  <a href={project.invite} target="_blank" rel="noreferrer" className="fdt-btn fdt-btn--discord">
                    봇 초대하기
                  </a>
                )}
                {project.dashboard && <Link to={project.dashboard} className="fdt-btn">대시보드 보기</Link>}
                {project.link && <Link to={project.link} className="fdt-btn">바로가기</Link>}
                {project.github && (
                  <a href={project.github} target="_blank" rel="noreferrer" className="fdt-btn fdt-btn--white">
                    GitHub 저장소 보기
                  </a>
                )}
              </div>
            </div>
          </div>
        </article>
      ))}
    </section>
  )
}

export default Projects
