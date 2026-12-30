import { Link } from 'react-router-dom'
import { IconDiscord, IconMail } from '../icons/icons'
import { CONTACT_EMAIL, DISCORD_INVITE, FOOTER_LINKS } from '../../navLinks'
import { Clouds } from '../Decor/Decor'
import styles from './Footer.module.css'

function Footer() {
  const year = new Date().getFullYear()

  return (
    <footer className={styles.footer}>
      <Clouds color="#2a66b5" className={styles.clouds} />
      <div className={styles.ground}>
        <div className={styles.inner}>
          <p className={styles.brandDesc}>
            페헤개발팀(FDT)은 디스코드 봇과 웹 대시보드를 기획부터 운영까지 직접 만들어가는 팀입니다.
          </p>
          <nav aria-label="푸터 메뉴">
            <ul className={styles.navList}>
              {FOOTER_LINKS.map((link) => (
                <li key={link.to}><Link to={link.to}>{link.label}</Link></li>
              ))}
            </ul>
          </nav>
          <ul className={styles.contactList}>
            <li><a href={`mailto:${CONTACT_EMAIL}`}><IconMail />{CONTACT_EMAIL}</a></li>
            <li><a href={DISCORD_INVITE} target="_blank" rel="noreferrer"><IconDiscord />Discord 서포터 서버</a></li>
          </ul>
        </div>
        <p className={`${styles.wordmark} fdt-display`} aria-hidden="true">Fehe<em>Dev</em>Team</p>
        <div className={styles.bottom}>
          <p>© {year} FeheDeveloperTeam. All rights reserved.</p>
          <Link to="/privacy">개인정보 처리방침</Link>
        </div>
      </div>
    </footer>
  )
}

export default Footer
