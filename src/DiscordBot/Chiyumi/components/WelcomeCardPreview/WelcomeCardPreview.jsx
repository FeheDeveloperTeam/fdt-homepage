import { themeOf, fillCard, fillMessage, previewInfo } from './cardThemes'
import CardEffect from './CardEffect'
import './WelcomeCardPreview.css'

// 고양이 귀 모양(봇 welcomeCard.js earPath와 같은 곡선). 밑변 가운데가 (0, 0), 위로 h만큼
const earPath = (w, h, dy = 0) =>
  `M${-w / 2} ${dy} Q${-w * 0.32} ${dy - h * 0.62} ${-w * 0.07} ${dy - h * 0.96} Q0 ${dy - h * 1.04} ${w * 0.07} ${dy - h * 0.96} Q${w * 0.32} ${dy - h * 0.62} ${w / 2} ${dy} Z`
const EAR_PATHS = [
  ['#ffffff', earPath(118, 88)],
  ['var(--ring)', earPath(94, 76, -3)],
  ['#ffc2d4', earPath(54, 52, -9)],
]

function CatEar({ side }) {
  return (
    <svg className={`welcome-card-ear is-${side}`} viewBox="-60 -92 120 92" aria-hidden="true">
      {EAR_PATHS.map(([fill, d]) => (
        <path key={fill} d={d} fill={fill} />
      ))}
    </svg>
  )
}

// 봇이 그리는 입퇴장 카드를 화면에서 비슷하게 보여 주는 미리보기: 왼쪽 큰 프로필, 오른쪽 제목·이름·스티커,
// 아래 말풍선(입퇴장 문구)과 정보 칩. 카드를 켜면 알림은 이 이미지 한 장만 나간다.
// 테마·입장/퇴장이 바뀌면 key가 달라져 카드가 살짝 튀어나오는 애니메이션이 다시 돈다.
// GIF 템플릿 테마는 움직이는 장식(CardEffect)을 글자 뒤·앞에 깔고 오른쪽 위에 「GIF」 표시를 단다.
// 치유미 표시(봇 GIF와 같음): 프로필에 고양이 귀가 돋아 가끔 까딱이고, 반짝이 두 개가 프로필 둘레를 돈다.
export default function WelcomeCardPreview({ card, type, message, options, className = '' }) {
  const theme = themeOf(card.theme)
  const join = type === 'join'
  const text = fillMessage(message).trim()
  const info = previewInfo(options, join)
  const sub = fillCard(join ? card.joinSub : card.leaveSub).trim()
  const s = theme.stroke
  const stroke = [[3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [-2, 2], [2, -2], [-2, -2]].map(([x, y]) => `${x}px ${y}px 0 ${s}`).join(', ')
  return (
    <div
      key={`${theme.value}-${type}`}
      className={`welcome-card-preview ${className}`.trim()}
      style={{ background: `linear-gradient(135deg, ${theme.bg[0]}, ${theme.bg[1]})` }}
      role="img"
      aria-label={`${theme.label} 테마 ${join ? '입장' : '퇴장'} 카드 미리보기`}
    >
      {theme.animated && <CardEffect kind={theme.animated} />}
      {theme.animated && <span className="welcome-card-gif">GIF</span>}
      <div className="welcome-card-top">
        <div className="welcome-card-avatar-wrap" style={{ '--ring': theme.ring, '--accent': theme.accent }}>
          {theme.animated && (
            <>
              <CatEar side="left" />
              <CatEar side="right" />
            </>
          )}
          <div
            className={`welcome-card-avatar${theme.animated ? ' has-ears' : ''}`}
            style={{ borderColor: theme.ring, '--avatar-bg': `color-mix(in srgb, #ffffff 60%, ${theme.bg[0]})` }}
          >
            {theme.animated && <s className="welcome-card-orbit" />}
            <span>🐾</span>
            <i className={join ? 'is-join' : 'is-leave'}>{join ? '+' : '−'}</i>
          </div>
        </div>
        <div className="welcome-card-col">
          <strong style={{ color: theme.text, textShadow: stroke }}>{fillCard(join ? card.joinTitle : card.leaveTitle) || (join ? '환영해요!' : '안녕히 가세요')}</strong>
          <b style={{ color: theme.name }}>새 멤버</b>
          <small style={{ color: theme.sub }}>@new_member</small>
          <span className="welcome-card-badge" style={{ background: theme.accent, color: theme.accentText }}>
            {join ? (
              <>
                <em>128</em>번째 멤버!
              </>
            ) : (
              <>
                함께한 지 <em>170</em>일
              </>
            )}
          </span>
          {sub && <span className="welcome-card-sub" style={{ color: theme.sub }}>{sub}</span>}
        </div>
      </div>
      {text && (
        <p className="welcome-card-bubble" style={{ background: theme.bubble, color: theme.bubbleText }}>
          {text}
        </p>
      )}
      {info.length > 0 && (
        <ul className="welcome-card-chips">
          {info.map(([icon, label, value]) => (
            <li key={label} style={{ background: theme.bubble, borderColor: theme.ring }}>
              <span aria-hidden="true">{icon}</span>
              <em style={{ color: theme.sub }}>{label}</em>
              <b style={{ color: theme.bubbleText }}>{value}</b>
            </li>
          ))}
        </ul>
      )}
      {theme.animated && <CardEffect kind={theme.animated} layer="front" />}
    </div>
  )
}
