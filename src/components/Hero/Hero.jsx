import { Link } from 'react-router-dom'
import chiyumi from '../../assets/images/site/chiyumi-wink.webp'
import moon from '../../assets/images/site/fdt-moon.webp'
import spring from '../../assets/images/site/schedule-spring.webp'
import { Clouds, Star } from '../Decor/Decor'
import { WikiArt } from '../ProjectArt/ProjectArt'
import styles from './Hero.module.css'

/*
  홈 첫 장면: 밤하늘에 FDT 로고가 보름달처럼 떠 있고, 그 앞 구름 위에 치유미가 서 있다.
  로고의 글자가 치유미에게 가리지 않게 자리를 비껴 둔다.
  별자리에 매달린 물건은 실제 프로젝트이고 누르면 그 프로젝트로 간다.
*/
function Hero() {
  return (
    <section className={styles.hero}>
      <div className={styles.inner}>
        <div className={styles.copy}>
          <h1 className={`${styles.title} fdt-display`}>
            디스코드 봇부터 웹까지
            <br />
            우리 손으로 <em>직접</em>
            <br />
            기획하고 만드는 팀
          </h1>
          <p className={styles.subtitle}>
            유튜브 채널 팬들이 모일 디스코드 서버 구축부터 디스코드 봇 코드 개발까지 도와드립니다.
            유튜버·크리에이터 커뮤니티에 필요한 기능은 기획부터 운영까지 팀이 직접 만듭니다.
          </p>
          <div className={styles.actions}>
            <Link to="/projects" className="fdt-btn">프로젝트 보러가기</Link>
            <Link to="/about" className="fdt-btn fdt-btn--white">팀 소개 보기</Link>
          </div>
        </div>

        <div className={styles.scene}>
          <svg className={styles.map} viewBox="0 0 640 640" fill="none" aria-hidden="true">
            <path className={styles.line} d="M-14 452 -30 330 20 250M370 60 452 22 560 108 622 212 596 290" />
            {[[-30, 330], [20, 250], [370, 60], [452, 22], [622, 212]].map(([x, y], i) => (
              <circle key={x} cx={x} cy={y} r={i % 2 ? 5 : 8} />
            ))}
          </svg>
          <img className={styles.moon} src={moon} alt="FDT(FeheDevTeam) 로고" width="720" height="720" fetchPriority="high" />
          <Link to="/utility/stream-schedule" className={styles.sheet} aria-label="방송 일정표 메이커">
            <img src={spring} alt="" width="900" height="506" />
          </Link>
          <Link to="/wiki/minecraft" className={styles.island} aria-label="마인크래프트 위키">
            <WikiArt />
          </Link>
          <Link to="/utility/suneung" className={styles.clock} aria-label="수능 카운트다운">
            <img src="/suneung-icon.svg" alt="" width="64" height="64" />
          </Link>
          <Link to="/DiscordBot/Chiyumi" className={styles.chiyumi} aria-label="디스코드 봇 치유미">
            <img src={chiyumi} alt="케이크를 들고 윙크하는 치유미" width="556" height="604" fetchPriority="high" />
          </Link>
          <p className={styles.bubble}>어서 와요!<br />난 치유미예요</p>
        </div>
      </div>

      <Star className={styles.s1} size={34} />
      <Star className={styles.s2} size={18} />
      <Star className={styles.s4} size={14} />
      <Clouds color="#174074" className={styles.cloudBack} />
      <Clouds color="#2a66b5" flip className={styles.cloudFront} />
    </section>
  )
}

export default Hero
