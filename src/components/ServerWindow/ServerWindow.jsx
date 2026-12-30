import chiyumiPhoto from '../../assets/images/projects/chiyumi.png'
import styles from './ServerWindow.module.css'

const CHANNELS = [
  ['안내', ['공지', '입장-인증']],
  ['방송', ['방송-알림', '일정표']],
  ['모여요', ['자유-채팅', '팬아트']],
]

// 디스코드 서버를 어떻게 꾸미는지 보여 주는 예시 그림(실제 서버 화면이 아니다).
export default function ServerWindow({ className = '' }) {
  return (
    <div className={`${styles.window} ${className}`} aria-hidden="true">
      <div className={styles.channels}>
        <strong>내 채널 팬 서버</strong>
        {CHANNELS.map(([group, names]) => (
          <div key={group}>
            <span className={styles.group}>{group}</span>
            {names.map((name) => (
              <span key={name} className={name === '입장-인증' ? styles.channelOn : styles.channel}># {name}</span>
            ))}
          </div>
        ))}
      </div>
      <div className={styles.chat}>
        <div className={styles.user}><b>새 구독자</b><span>/인증</span></div>
        <div className={styles.bot}>
          <img src={chiyumiPhoto} alt="" width="400" height="400" />
          <div>
            <b>치유미 <i>봇</i></b>
            <p>인증 완료! 구독자 역할을 달아 드렸어요.</p>
            <span className={styles.role}>구독자</span>
          </div>
        </div>
        <div className={styles.bot}>
          <img src={chiyumiPhoto} alt="" width="400" height="400" />
          <div>
            <b>치유미 <i>봇</i></b>
            <p>지금 방송이 시작됐어요. 다들 모여요!</p>
            <span className={styles.live}>방송 보러 가기</span>
          </div>
        </div>
      </div>
    </div>
  )
}
