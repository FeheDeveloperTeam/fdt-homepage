import Seo from '../../components/Seo/Seo'
import NightSign from '../../components/NightSign/NightSign'
import { IconDiscord, IconMail } from '../../components/icons/icons'
import chiyumi from '../../assets/images/site/chiyumi-teatime.webp'
import { SEO_DATA } from '../../seoData'
import { CONTACT_EMAIL, DISCORD_INVITE } from '../../navLinks'
import styles from './Contact.module.css'

// 치유미가 창구에 앉아 말풍선으로 연락 방법을 알려 준다.
function Contact() {
  return (
    <section className={styles.contact}>
      <Seo {...SEO_DATA['/contact']} path="/contact" />
      <div className={styles.inner}>
        <div className={styles.talk}>
          <h1 className="fdt-display">문의</h1>
          <p className={`${styles.bubble} ${styles.hello}`}>
            치유미 봇 관련 문의나 버그 제보, 그 외에 하고 싶은 말이 있다면
            Discord나 이메일로 편하게 연락해주세요.
          </p>
          <div className={`${styles.bubble} ${styles.discord}`}>
            <h2>Discord 서포터 서버</h2>
            <p>실시간으로 문의하거나 팀과 소통하고 싶다면 디스코드로 참여해주세요.</p>
            <a href={DISCORD_INVITE} target="_blank" rel="noreferrer" className="fdt-btn fdt-btn--white">
              <IconDiscord />Discord 서버 참여하기
            </a>
          </div>
          <div className={`${styles.bubble} ${styles.mail}`}>
            <h2>이메일</h2>
            <a href={`mailto:${CONTACT_EMAIL}`}><IconMail width="24" height="24" />{CONTACT_EMAIL}</a>
          </div>
        </div>
        <div className={styles.booth}>
          <NightSign className={styles.sign} />
          <img src={chiyumi} alt="문의 창구에 앉아 차를 마시는 치유미" width="865" height="1229" />
          <div className={`${styles.desk} fdt-display`} aria-hidden="true"><span>FDT 문의 창구</span></div>
        </div>
      </div>
    </section>
  )
}

export default Contact
