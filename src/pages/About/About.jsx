import { Link } from 'react-router-dom'
import Seo from '../../components/Seo/Seo'
import { Star } from '../../components/Decor/Decor'
import feheProfile from '../../assets/images/site/fehe-paint.webp'
import yukihaProfile from '../../assets/images/site/yukiha-paint.webp'
import { SEO_DATA } from '../../seoData'
import { YUKIHA_PROFILE_URL, NATSUMI_CLOUD_URL } from '../../externalLinks'
import styles from './About.module.css'

// links: http(s)로 시작하면 외부 사이트라 새 탭으로 연다.
// side: 화면을 사선으로 나눈 양쪽 자리(색과 그림 위치가 다르다).
const MEMBERS = [
  {
    side: 'fehe',
    name: '페헤',
    position: '팀장',
    role: '총괄 및 개발',
    email: 'fehe@fehe.dev',
    photo: feheProfile,
    links: [{ label: '자기소개 보러가기', url: '/member/fehe' }],
  },
  {
    side: 'yukiha',
    name: '유키하',
    position: '팀원',
    role: '아이디어 제공 및 개발 피드백',
    email: 'yukiha@fehe.dev',
    photo: yukihaProfile,
    links: [
      // 유키하가 직접 운영하는 외부 자기소개 사이트
      { label: '자기소개 보러가기', url: YUKIHA_PROFILE_URL },
      // 유키하가 만든 게임 팬 허브
      { label: '나츠미 클라우드 보러가기', url: NATSUMI_CLOUD_URL },
    ],
  },
]

function MemberLink({ link, className }) {
  return /^https?:\/\//.test(link.url) ? (
    <a href={link.url} target="_blank" rel="noopener noreferrer" className={className}>{link.label}</a>
  ) : (
    <Link to={link.url} className={className}>{link.label}</Link>
  )
}

function About() {
  return (
    <section className="fdt-under-footer">
      <Seo {...SEO_DATA['/about']} path="/about" />
      <header className={styles.head}>
        <h1 className="fdt-display">팀 소개</h1>
        <p>
          FeheDeveloperTeam(페헤개발팀, FDT)은 디스코드 봇 개발과 웹 개발을 중심으로 활동하는
          팀입니다. 커뮤니티 운영에 필요하다고 생각한 디스코드 봇과 이를 관리하는
          웹 대시보드를, 기획부터 운영까지 직접 만들어갑니다.
        </p>
      </header>

      <div className={styles.split}>
        {MEMBERS.map((member) => (
          <article key={member.name} className={`${styles.half} ${styles[member.side]}`}>
            <img src={member.photo} alt={`${member.name} 프로필`} />
            <div className={styles.info}>
              <span className={styles.position}>{member.position}</span>
              <h2 className="fdt-display">{member.name}</h2>
              <p className={styles.role}>{member.role}</p>
              <a href={`mailto:${member.email}`} className={styles.email}>{member.email}</a>
              <div className={styles.links}>
                {member.links.map((link, i) => (
                  <MemberLink key={link.url} link={link} className={`fdt-btn ${i ? 'fdt-btn--white' : styles.mainLink}`} />
                ))}
              </div>
            </div>
          </article>
        ))}
        <Star className={styles.spark} size={96} />
      </div>
    </section>
  )
}

export default About
