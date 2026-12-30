import Seo from '../../components/Seo/Seo'
import { Clouds, Star } from '../../components/Decor/Decor'
import RevealItem from '../../components/RevealItem/RevealItem'
import ServerWindow from '../../components/ServerWindow/ServerWindow'
import { SEO_DATA } from '../../seoData'
import styles from './Services.module.css'

const FEATURED = {
  title: '유튜브 디스코드 서버 구축',
  description:
    '유튜버·크리에이터의 팬 커뮤니티를 위해 채널과 권한 구조를 설계하고, 서버 개설부터 봇 연동까지 도와드립니다.',
}

const SERVICES = [
  {
    title: '디스코드 봇 개발',
    description:
      '인증, 티켓, 로그, 미니게임 등 커뮤니티 운영에 필요하다고 판단한 기능을 담아 봇을 직접 만듭니다.',
  },
  {
    title: '봇 대시보드 개발',
    description:
      '직접 운영하는 봇의 설정과 데이터를 웹에서 관리할 수 있는 대시보드를 만듭니다.',
  },
  {
    title: '웹사이트·웹 서비스 개발',
    description: 'React 기반으로 팀과 프로젝트를 소개하는 웹사이트, 웹 서비스를 기획부터 배포까지 직접 만듭니다.',
  },
  {
    title: '유지보수·운영',
    description: '출시 이후에도 기능 개선, 버그 대응, 봇 운영까지 팀이 계속 챙깁니다.',
  },
]

const PROCESS = [
  { title: '아이디어', description: '팀 내에서 필요하다고 느끼는 기능이나 프로젝트를 자유롭게 제안합니다.' },
  { title: '기획', description: '실제로 만들 가치가 있는지 논의하고 범위를 정합니다.' },
  { title: '개발', description: '실시간으로 소통하며 기능을 빠르게 구현해 나갑니다.' },
  { title: '운영', description: '출시 후에도 기능 개선과 대응을 팀이 직접 계속 이어갑니다.' },
]

// 기술 옆의 짧은 설명은 기술 자체의 성격만 적는다(어디에 쓰는지 지어내지 않는다).
const STACK = [
  { name: 'React', note: '웹 화면', group: 'Frontend' },
  { name: 'discord.js', note: 'JavaScript', group: 'Backend' },
  { name: 'discord.py', note: 'Python', group: 'Backend' },
  { name: 'MariaDB', note: '관계형 데이터베이스', group: 'Database' },
  { name: 'Supabase', note: 'PostgreSQL 기반 백엔드 서비스', group: 'Database' },
]

function Services() {
  return (
    <div className={styles.services}>
      <Seo {...SEO_DATA['/services']} path="/services" />
      <header className={styles.head}>
        <h1 className="fdt-display">하는 일 <em>&</em> 기술 스택</h1>
        <p>
          FDT는 유튜버·크리에이터를 위한 유튜브 디스코드 서버 구축과 디스코드 봇 코드 개발을
          도와드리고, 팀에 필요하다고 판단한 프로젝트도 직접 기획해 만듭니다.
        </p>
      </header>

      <Clouds color="#2a66b5" className={styles.seam} />
      <section className={styles.featured}>
        <div className={styles.featuredInner}>
          <RevealItem>
            <span className={styles.main}>주력</span>
            <h2 className="fdt-display">{FEATURED.title}</h2>
            <p>{FEATURED.description}</p>
          </RevealItem>
          <RevealItem className={styles.window}><ServerWindow /></RevealItem>
        </div>
      </section>
      <Clouds color="#2a66b5" className={styles.under} />

      {/* 별자리 선 하나에 네 가지 일이 매달려 있다 */}
      <div className={styles.listWrap}>
        <svg className={styles.string} viewBox="0 0 100 300" preserveAspectRatio="none" fill="none" aria-hidden="true">
          <path d="M0 0Q0 100 100 100Q0 100 0 200Q0 300 100 300" />
        </svg>
        <ul className={styles.list}>
        {SERVICES.map((service) => (
          <RevealItem as="li" key={service.title}>
            <Star className={styles.node} size={46} />
            <h2 className="fdt-display">{service.title}</h2>
            <p>{service.description}</p>
          </RevealItem>
        ))}
        </ul>
      </div>

      <section className={styles.process}>
        <h2 className="fdt-display">이렇게 만들어요</h2>
        <div className={styles.climb}>
          <svg viewBox="0 0 1200 420" preserveAspectRatio="none" fill="none" aria-hidden="true">
            <path d="M0 400C160 396 210 330 330 322S500 250 640 236 800 160 940 138 1100 40 1190 10" />
          </svg>
          <ol>
            {PROCESS.map((step, index) => (
              <li key={step.title}>
                <span className={`${styles.step} fdt-display`}>{index + 1}</span>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className={styles.stack}>
        <h2 className="fdt-display">이걸로 만들어요</h2>
        <ul>
          {STACK.map((tech) => (
            <li key={tech.name} className={styles[tech.group]}>
              <div>
                <span className={styles.group}>{tech.group}</span>
                <strong className="fdt-display">{tech.name}</strong>
                <span className={styles.note}>{tech.note}</span>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

export default Services
