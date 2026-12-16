import { FREE_SAVE_DAYS, MAKER_PATH } from '../account'
import { LoginButton } from './Premium'

// 메이커는 디스코드로 로그인해야 쓸 수 있다. 로그인 전에는 작업 화면 자리에 이 안내를 둔다(소개·FAQ는 그대로 보인다).
export default function LoginGate({ loading }) {
  return (
    <section className={`sm-gate${loading ? ' is-loading' : ''}`} aria-label="로그인 안내">
      <div className="sm-gate-bg" aria-hidden="true" />
      <div className="sm-gate-card">
        {loading ? (
          <p className="sm-gate-loading">로그인 상태를 확인하는 중…</p>
        ) : (
          <>
            <p className="sm-gate-kicker">START</p>
            <h2>디스코드로 로그인하고 바로 만들어요</h2>
            <ul className="sm-gate-list">
              <li>
                <b>✓</b> 42가지 템플릿·자캐 넣기·글자색까지 <strong>꾸미기는 무제한</strong>
              </li>
              <li>
                <b>✓</b> 무료 계정은 <strong>{FREE_SAVE_DAYS}일에 한 번</strong> 워터마크 없이 저장
              </li>
              <li className="is-premium">
                <b>💎</b> 프리미엄은 <strong>저장 무제한</strong> + 포토샵 같은 편집기
              </li>
            </ul>
            <LoginButton className="pm-btn pm-btn--discord pm-btn--big" next={MAKER_PATH}>
              디스코드로 로그인
            </LoginButton>
            <p className="sm-gate-note">디스코드 이름·ID만 확인하고, 작업 내용은 이 브라우저에만 저장돼요.</p>
          </>
        )}
      </div>
    </section>
  )
}
