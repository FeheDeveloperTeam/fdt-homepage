import { Suspense, lazy } from 'react'
import { Link } from 'react-router-dom'
import Seo from '../../../components/Seo/Seo'
import { SEO_DATA } from '../../../seoData'
import { EDITOR_PATH, MAKER_PATH, userNameOf, useAccount } from '../account'
import { GemIcon, LoginButton, PremiumPanel } from '../components/Premium'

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
            ← 메이커로 돌아가기
          </Link>
          <div className="fx-gate-head">
            <p className="fx-gate-kicker">
              <GemIcon /> PREMIUM
            </p>
            <h1>{account.user ? '이 계정에는 아직 이용권이 없어요' : '로그인하면 이용권을 확인해요'}</h1>
            <p>
              {account.user
                ? `${userNameOf(account.user)} 님, 아래로 문의하면 디스코드 계정에 이용권을 넣어 드려요. 들어오면 이 페이지를 새로 고치면 돼요.`
                : '프리미엄 편집기는 이용권이 있는 디스코드 계정만 열려요.'}
            </p>
            {!account.user && <LoginButton className="pm-btn pm-btn--discord pm-btn--big" next={EDITOR_PATH} />}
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
        <EditorWorkspace />
      </Suspense>
    </>
  )
}
