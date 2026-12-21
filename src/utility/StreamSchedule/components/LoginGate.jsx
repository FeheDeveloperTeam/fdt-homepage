import { FREE_SAVE_DAYS, MAKER_PATH } from '../account'
import { LoginButton } from './Premium'

// 메이커는 디스코드로 로그인해야 쓸 수 있다. 로그인 전에는 작업 화면 자리에 이 안내를 둔다(소개·FAQ는 그대로 보인다).
const POINTS = [
  ['꾸미기는 무제한', '템플릿·색·글자·자캐를 마음껏 바꿔 보세요.'],
  [`저장은 ${FREE_SAVE_DAYS}일에 한 번`, 'PNG로 저장하거나 복사해요. 무료 저장에는 귀퉁이에 작은 fehe.dev 표시가 들어가요.'],
  ['내 정보는 최소한만', '디스코드 이름·ID만 쓰고, 일정과 그림은 이 브라우저에만 남아요.'],
]

export default function LoginGate({ loading }) {
  return (
    <section className="sm-gate" aria-label="로그인 안내">
      {loading ? (
        <p className="sm-gate-loading">로그인 상태를 확인하는 중…</p>
      ) : (
        <>
          <div className="sm-gate-text">
            <h2>디스코드로 로그인하고 시작하세요</h2>
            <ol className="sm-gate-list">
              {POINTS.map(([t, d], i) => (
                <li key={t}>
                  <span>{i + 1}</span>
                  <div>
                    <strong>{t}</strong>
                    <p>{d}</p>
                  </div>
                </li>
              ))}
            </ol>
            <LoginButton className="pm-btn pm-btn--discord pm-btn--big" next={MAKER_PATH}>
              디스코드로 로그인
            </LoginButton>
          </div>
          <figure className="sm-gate-sample">
            <img src="/og-stream-schedule.png" alt="방송 일정표 메이커로 만든 일정표 예시" width="1200" height="630" loading="lazy" />
          </figure>
        </>
      )}
    </section>
  )
}
