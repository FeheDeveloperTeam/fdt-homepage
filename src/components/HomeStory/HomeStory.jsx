import { Link } from 'react-router-dom'
import chiyumi from '../../assets/images/site/chiyumi-teatime.webp'
import fehe from '../../assets/images/site/fehe-paint.webp'
import yukiha from '../../assets/images/site/yukiha-face.webp'
import { DISCORD_INVITE } from '../../navLinks'
import { Clouds, Star } from '../Decor/Decor'
import NightSign from '../NightSign/NightSign'
import { NetworkArt, ScheduleArt, SuneungArt, WikiArt } from '../ProjectArt/ProjectArt'
import RevealItem from '../RevealItem/RevealItem'
import ServerWindow from '../ServerWindow/ServerWindow'
import styles from './HomeStory.module.css'

// 문구는 실제로 있는 것만 쓴다. 명령어는 치유미에 있는 것, 웹 서비스는 이 사이트에 있는 것이다.
const COMMANDS = ['/인증', '/티켓', '/로그', '/끝말잇기']

const WORKS = [
  { key: 'schedule', name: '방송 일정표 메이커', note: '일정만 적으면 주간 일정표 그림이 나와요', to: '/utility/stream-schedule', Art: ScheduleArt },
  { key: 'suneung', name: '수능 카운트다운', note: '한국 시간으로 초 단위까지 세어요', to: '/utility/suneung', Art: SuneungArt },
  { key: 'network', name: '네트워크 테스트', note: 'IP 주소, 지연 시간, 다운로드 속도를 재요', to: '/utility/network-test', Art: NetworkArt },
  { key: 'wiki', name: '마인크래프트 위키', note: '모드팩, 명령어, 게임모드를 찾아봐요', to: '/wiki/minecraft', Art: WikiArt },
]

// 홈의 첫 장면 아래로 이어지는 이야기: 서버 구축 → 봇 → 웹 → 팀과 운영
export default function HomeStory() {
  return (
    <>
      <section className={styles.server}>
        <div className={styles.serverInner}>
          <RevealItem className={styles.serverArt}>
            <ServerWindow />
            <span className={`${styles.sticker} ${styles.stickerA}`}>채널·역할 설계</span>
            <span className={`${styles.sticker} ${styles.stickerB}`}>방송 알림</span>
            <span className={`${styles.sticker} ${styles.stickerC}`}>입장 인증</span>
          </RevealItem>
          <RevealItem className={styles.serverText}>
            <h2 className="fdt-display">유튜브 디스코드 서버 구축</h2>
            <p>
              구독자가 모일 서버의 채널과 역할을 먼저 정리하고, 공지·방송 알림·입장 인증처럼
              운영에 꼭 필요한 봇을 연결합니다.
            </p>
            <Link to="/services" className="fdt-btn fdt-btn--white">하는 일 자세히 보기</Link>
          </RevealItem>
        </div>
        <Clouds color="#f3d9d3" className={styles.seam} />
      </section>

      <section className={styles.bot}>
        <div className={styles.botInner}>
          <RevealItem className={styles.botText}>
            <h2 className="fdt-display">디스코드 봇 개발</h2>
            <p>직접 운영하는 치유미 봇에 넣은 기능들을 바탕으로, 서버에 필요한 명령어를 맞춰 만듭니다.</p>
            <Link to="/DiscordBot/Chiyumi" className={`fdt-btn ${styles.cocoa}`}>치유미 만나러 가기</Link>
          </RevealItem>
          <div className={styles.botArt}>
            <img src={chiyumi} alt="찻잔을 두 손으로 든 치유미" width="865" height="1240" loading="lazy" />
            <ul className={styles.commands}>
              {COMMANDS.map((command) => <li key={command} className="fdt-display">{command}</li>)}
            </ul>
          </div>
        </div>
        <Star className={styles.botStar1} size={44} />
        <Star className={styles.botStar2} size={26} />
        <Star className={styles.botStar3} size={34} />
        <Clouds color="#08111f" flip className={styles.seam} />
      </section>

      <section className={styles.web}>
        <RevealItem className={styles.webHead}>
          <h2 className="fdt-display">웹 개발도 <em>직접</em> 합니다</h2>
          <p>치유미 관리 대시보드와 아래 웹 서비스를 React와 Node.js로 직접 만들었습니다. 눌러서 바로 써 보세요.</p>
        </RevealItem>
        <div className={styles.trail}>
          <svg className={styles.route} viewBox="0 0 1200 1180" fill="none" preserveAspectRatio="none" aria-hidden="true">
            <path d="M640 150C830 40 960 60 970 190" />
            <path d="M770 505C640 520 350 500 300 655" />
            <path d="M500 900C570 960 660 960 740 890" />
          </svg>
          {WORKS.map(({ key, name, note, to, Art }) => (
            <RevealItem key={key} className={`${styles.stop} ${styles[key]}`}>
              <Link to={to}>
                <span className={styles.stopArt}><Art /></span>
                <span className={styles.stopName}><Star size={26} />{name}</span>
                <span className={styles.stopNote}>{note}</span>
              </Link>
            </RevealItem>
          ))}
        </div>
      </section>

      <section className={styles.team}>
        <Link to="/about" className={styles.duo} aria-label="팀 소개 보기">
          <span className={styles.fehe}><img src={fehe} alt="페헤" width="900" height="900" loading="lazy" /></span>
          <span className={styles.yukiha}><img src={yukiha} alt="유키하" width="612" height="680" loading="lazy" /></span>
        </Link>
        <RevealItem className={styles.teamText}>
          <h2 className="fdt-display">둘이서 만들고,<br />출시 뒤에도 운영합니다</h2>
          <p>디스코드 서포터 서버에서 문의를 받아 버그를 고치고 기능을 다듬습니다.</p>
          <NightSign />
          <a href={DISCORD_INVITE} target="_blank" rel="noreferrer" className="fdt-btn">디스코드로 놀러 가기</a>
        </RevealItem>
      </section>
    </>
  )
}
