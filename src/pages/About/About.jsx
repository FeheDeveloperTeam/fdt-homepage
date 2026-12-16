import { Link } from 'react-router-dom'
import Seo from '../../components/Seo/Seo'
import RevealItem from '../../components/RevealItem/RevealItem'
import feheProfile from '../../assets/images/team/fehe.png'
import yukihaProfile from '../../assets/images/team/yukiha.png'
import { SEO_DATA } from '../../seoData'
import { YUKIHA_PROFILE_URL, NATSUMI_CLOUD_URL } from '../../externalLinks'
import styles from './About.module.css'

// links: 카드 아래에 위에서부터 차례로 붙는 링크. http(s)로 시작하면 외부 사이트라 새 탭으로 연다.
const MEMBERS = [
  {
    name: '페헤',
    position: '팀장',
    role: '총괄 및 개발',
    email: 'fehe@fehe.dev',
    photo: feheProfile,
    links: [{ label: '자기소개 보러가기', url: '/member/fehe' }],
  },
  {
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

function About() {
  return (
    <section className={styles.about}>
      <Seo {...SEO_DATA['/about']} path="/about" />
      <div className={styles.inner}>
        <p className={`${styles.eyebrow} fdt-reveal fdt-reveal-visible`} style={{ '--reveal-i': 0 }}>
          About Us
        </p>
        <h1 className={`${styles.title} fdt-reveal fdt-reveal-visible`} style={{ '--reveal-i': 1 }}>
          팀 소개
        </h1>
        <p className={`${styles.description} fdt-reveal fdt-reveal-visible`} style={{ '--reveal-i': 2 }}>
          FeheDeveloperTeam(페헤개발팀, FDT)은 디스코드 봇 개발과 웹 개발을 중심으로 활동하는
          팀입니다. 커뮤니티 운영에 필요하다고 생각한 디스코드 봇과 이를 관리하는
          웹 대시보드를, 기획부터 운영까지 직접 만들어갑니다.
        </p>

        <div className={styles.members}>
          {MEMBERS.map((member, i) => (
            <RevealItem key={member.name} index={i} className={styles.card}>
              {member.photo ? (
                <img
                  src={member.photo}
                  alt={`${member.name} 프로필`}
                  className={styles.avatarImage}
                />
              ) : (
                <div className={styles.avatar}>{member.name[0]}</div>
              )}
              <h3>
                {member.name}
                <span className={styles.position}>{member.position}</span>
              </h3>
              <p className={styles.role}>{member.role}</p>
              <a href={`mailto:${member.email}`} className={styles.email}>
                {member.email}
              </a>
              {member.links?.map((link) =>
                /^https?:\/\//.test(link.url) ? (
                  <a
                    key={link.url}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.profileButton}
                  >
                    {link.label}
                  </a>
                ) : (
                  <Link key={link.url} to={link.url} className={styles.profileButton}>
                    {link.label}
                  </Link>
                ),
              )}
            </RevealItem>
          ))}
        </div>
      </div>
    </section>
  )
}

export default About
