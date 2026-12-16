import { Suspense, lazy } from 'react'
import { Link } from 'react-router-dom'
import Seo from '../../../components/Seo/Seo'
import { SEO_DATA } from '../../../seoData'
import { EDITOR_PATH, MAKER_PATH, userNameOf, useAccount } from '../account'
import { LoginButton, PremiumPanel } from '../components/Premium'

const EditorWorkspace = lazy(() => import('../editor/EditorWorkspace'))

// 프리미엄 편집기 입구. 체험은 없다: 디스코드로 로그인하고 이용권이 확인돼야 편집기를 불러온다.
// (운영자 계정은 서버에서 늘 이용권이 있는 것으로 확인된다.)
export default function EditorPage() {
  const account = useAccount()
  const seo = <Seo {...SEO_DATA[EDITOR_PATH]} path={EDITOR_PATH} />

  if (account.loading) {
    return (
      <div className="fx-gate">
        {seo}
        <p className="fx-gate-loading">이용권을 확인하는 중…</p>
      </div>
    )
  }

  if (!account.active) {
    return (
      <div className="fx-gate">
        {seo}
        <div className="fx-gate-card">
          <Link className="fx-back" to={MAKER_PATH}>
            ← 무료 메이커로
          </Link>
          <div className="fx-gate-head">
            <span className="fx-gate-lock" aria-hidden="true">
              🔒
            </span>
            <div>
              <p className="fx-gate-kicker">PREMIUM ONLY · 체험 없음</p>
              <h1>프리미엄 편집기는 이용권이 있어야 열려요</h1>
              <p>
                {account.user
                  ? `${userNameOf(account.user)} 님 계정에는 아직 이용권이 없어요. 아래로 문의하면 디스코드 ID에 이용권을 넣어 드려요.`
                  : '먼저 디스코드로 로그인해 주세요. 이용권이 있는 계정이면 바로 편집기가 열려요.'}
              </p>
              {!account.user && <LoginButton className="pm-btn pm-btn--discord pm-btn--big" next={EDITOR_PATH} />}
            </div>
          </div>
          <PremiumPanel account={account} reason="editor" />
        </div>
      </div>
    )
  }

  return (
    <>
      {seo}
      <Suspense fallback={<p className="fx-gate-loading">편집기를 불러오는 중…</p>}>
        <EditorWorkspace account={account} />
      </Suspense>
    </>
  )
}
