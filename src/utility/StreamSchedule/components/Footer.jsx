import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="sm-footer">
      <div className="sm-footer-inner">
        <p>
          템플릿 글꼴: Pretendard, 갈무리(Galmuri), 검은고딕, 도현, 개구, 나눔손글씨 펜, 고운바탕, 나눔명조, 오르빗,
          Chakra Petch · 프리미엄 편집기 추가 글꼴: 주아, 구기, 해바라기, 동글, 고딕 A1, 송명, 연성, 감자꽃, 하이멜로디, 동해 독도, 베이글 팻 원, 스타일리시, Bungee, Press Start 2P, Bebas Neue, Russo One, Orbitron, Pacifico, Permanent Marker, Monoton — 모두 SIL Open Font License.
        </p>
        <p className="sm-footer-row">
          <span>© {new Date().getFullYear()} FeheDeveloperTeam</span>
          <Link to="/privacy">개인정보 처리방침</Link>
          <Link to="/projects/general">다른 도구 보기</Link>
        </p>
      </div>
    </footer>
  )
}
