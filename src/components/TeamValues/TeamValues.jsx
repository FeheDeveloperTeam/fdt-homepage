import RevealItem from '../RevealItem/RevealItem'
import styles from './TeamValues.module.css'

// 문구는 실제로 있는 것만 쓴다 — 명령어는 치유미에 있는 것, 웹 서비스는 이 사이트에 있는 것,
// 응답 시간은 문의 페이지(src/pages/Contact)에 적힌 운영 시간과 같다.
// icon은 24×24 선 아이콘의 path 목록, colors는 카드마다 다른 [주 색, 보조 색]이다.
// 색은 로고에서 뽑은 파랑·하늘색·연한 파랑·주황 네 가지.
const ITEMS = [
  {
    title: '디스코드 봇 개발',
    description: '직접 운영하는 치유미 봇에 넣은 기능들을 바탕으로, 서버에 필요한 명령어를 맞춰 만듭니다.',
    tags: ['/인증', '/티켓', '/로그', '/끝말잇기'],
    icon: ['M8 8h8a4 4 0 0 1 4 4v3a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-3a4 4 0 0 1 4-4z', 'M12 4v4', 'M9.5 13.5v.01', 'M14.5 13.5v.01'],
    colors: ['#5aa2f5', '#2f6fd0'],
  },
  {
    title: '유튜브 디스코드 서버 구축',
    description: '구독자가 모일 서버의 채널과 역할을 먼저 정리하고, 공지·방송 알림·입장 인증처럼 운영에 꼭 필요한 봇을 연결합니다.',
    tags: ['채널·역할 설계', '방송 알림', '입장 인증'],
    icon: ['M9 12.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4z', 'M3.5 19c.8-3 3-4.5 5.5-4.5s4.7 1.5 5.5 4.5', 'M16 6.2a3 3 0 0 1 0 5.6', 'M18 14.8c1.3.7 2.1 2 2.5 4.2'],
    colors: ['#7fd6f0', '#3d9ad8'],
  },
  {
    title: '웹 개발',
    description: '치유미 관리 대시보드, 네트워크 테스트, 마인크래프트 위키를 React와 Node.js로 직접 만들었습니다.',
    tags: ['React', 'Node.js', '관리 대시보드'],
    icon: ['m8 8-4 4 4 4', 'm16 8 4 4-4 4', 'M13.5 5l-3 14'],
    colors: ['#a8c8ee', '#5f8fd0'],
  },
  {
    title: '출시 뒤에도 운영',
    description: '디스코드 서포터 서버에서 문의를 받아 버그를 고치고 기능을 다듬습니다. 평일 19시부터 24시까지 답변합니다.',
    tags: ['서포터 서버', '버그 수정', '기능 개선'],
    icon: ['M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z'],
    colors: ['#f5a05a', '#e0702a'],
  },
]

/*
  하는 일 네 가지를 2×2 유리 카드로 보여 준다. 카드마다 색이 다른 아이콘 타일과
  같은 색 계열의 태그 알약을 두고, 마우스를 올리면 살짝 떠오르며 빛이 번진다.
*/
function TeamValues() {
  return (
    <section className={styles.values}>
      <div className={styles.inner}>
        <div className={styles.header}>
          <p className={styles.eyebrow}>What We Do</p>
          <h2 className={styles.headline}>직접 만들고, 직접 운영합니다</h2>
        </div>

        <ol className={styles.list}>
          {ITEMS.map((item, index) => (
            <RevealItem
              as="li"
              key={item.title}
              index={index}
              className={styles.item}
              style={{ '--reveal-i': index, '--c1': item.colors[0], '--c2': item.colors[1] }}
            >
              <div className={styles.top}>
                <span className={styles.icon} aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    {item.icon.map((d) => <path key={d} d={d} />)}
                  </svg>
                </span>
                <span className={styles.number}>{String(index + 1).padStart(2, '0')}</span>
              </div>
              <h3 className={styles.title}>{item.title}</h3>
              <p className={styles.description}>{item.description}</p>
              <ul className={styles.tags}>
                {item.tags.map((tag) => (
                  <li key={tag} className={styles.tag}>{tag}</li>
                ))}
              </ul>
            </RevealItem>
          ))}
        </ol>
      </div>
    </section>
  )
}

export default TeamValues
