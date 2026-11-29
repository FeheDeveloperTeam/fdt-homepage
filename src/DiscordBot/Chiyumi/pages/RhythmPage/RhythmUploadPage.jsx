import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useDocumentTitle } from '../../../../hooks/useDocumentTitle'
import { useDiscordUser } from '../../hooks/useDiscordUser'
import DiscordLoginButton from '../../components/DiscordLoginButton/DiscordLoginButton'
import { callGuildApi } from '../guildApi'
import { GAME_LABELS } from './rhythmShared'
import '../AdminForm.css'
import './RhythmPage.css'

// 북마클릿(rhythm-import.js)이 여는 업로드 창. 기록은 maimai DX NET·CHUNITHM-NET 창에서 postMessage로만 받는다.
const ALLOWED_ORIGINS = ['https://maimaidx-eng.com', 'https://chunithm-net-eng.com']

export default function RhythmUploadPage() {
  useDocumentTitle('기록 저장', 'Chiyumi')
  const { user, loading } = useDiscordUser()
  const [payload, setPayload] = useState(null)
  const [isPublic, setIsPublic] = useState(true)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const sourceRef = useRef(null)
  const hasOpener = typeof window !== 'undefined' && Boolean(window.opener)

  useEffect(() => {
    function onMessage(event) {
      if (!ALLOWED_ORIGINS.includes(event.origin)) return
      if (event.data?.type !== 'chiyumi-rhythm-data' || !event.data.payload) return
      sourceRef.current = { win: event.source, origin: event.origin }
      setPayload(event.data.payload)
    }
    window.addEventListener('message', onMessage)
    // 준비됐다고 알리면 북마클릿이 기록을 보낸다(이 신호에는 데이터가 없어서 대상 주소를 가리지 않는다).
    window.opener?.postMessage({ type: 'chiyumi-rhythm-ready' }, '*')
    return () => window.removeEventListener('message', onMessage)
  }, [])

  function notifyOpener(ok) {
    const src = sourceRef.current
    src?.win?.postMessage({ type: 'chiyumi-rhythm-done', ok }, src.origin)
  }

  async function save() {
    setBusy(true)
    setError(null)
    try {
      const data = await callGuildApi('/api/guild?resource=rhythm', {
        method: 'POST',
        body: JSON.stringify({ action: 'upload', payload, public: isPublic }),
      })
      setResult(data.saved)
      notifyOpener(true)
    } catch (err) {
      setError(err.message)
      notifyOpener(false)
    } finally {
      setBusy(false)
    }
  }

  const game = payload?.game
  const label = GAME_LABELS[game] || '리듬게임'

  return (
    <div className="rh-page rh-page--narrow">
      <p className="eyebrow">maimai DX · CHUNITHM</p>
      <h1 className="admin-page-title">치유미에 기록 저장</h1>

      {!hasOpener && !payload && (
        <p className="admin-page-desc">
          이 창은 maimai DX NET·CHUNITHM-NET에서 북마크 「치유미 기록 올리기」를 누르면 열려요.{' '}
          <Link to="/DiscordBot/Chiyumi/rhythm">올리는 방법 보기</Link>
        </p>
      )}

      {hasOpener && !payload && !result && <p className="admin-page-desc">기록을 받는 중이에요…</p>}

      {payload && !result && (
        <>
          <dl className="rh-card-stats rh-summary">
            <div>
              <dt>게임</dt>
              <dd>{label}</dd>
            </div>
            <div>
              <dt>플레이어</dt>
              <dd>{payload.player?.name || '-'}</dd>
            </div>
            <div>
              <dt>레이팅</dt>
              <dd>{payload.player?.rating ?? '-'}</dd>
            </div>
            <div>
              <dt>기록한 보면 · 최근 기록</dt>
              <dd>
                {payload.scores?.length ?? 0}개 · {payload.recent?.length ?? 0}개
              </dd>
            </div>
          </dl>

          {loading ? null : user ? (
            <>
              <p className="rh-text">
                <strong>{user.username}</strong> 디스코드 계정에 저장해요. 예전에 올린 {label} 기록이 있으면 새 기록으로 바뀌어요.
              </p>
              <label className="rh-check">
                <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} />
                서버 멤버가 /전적검색으로 내 기록을 볼 수 있게 하기
              </label>
              {error && <p className="admin-status admin-status--error">{error}</p>}
              <div className="admin-actions">
                <button type="button" className="admin-btn admin-btn--accent" disabled={busy} onClick={save}>
                  {busy ? '저장하는 중…' : '저장'}
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="rh-text">어떤 디스코드 계정의 기록인지 알아야 해서 먼저 로그인해 주세요. 로그인하면 이 창으로 돌아와요.</p>
              <DiscordLoginButton className="admin-btn admin-btn--accent" next="/DiscordBot/Chiyumi/rhythm/upload" />
            </>
          )}
        </>
      )}

      {result && (
        <div className="rh-done">
          <p className="admin-status admin-status--success">
            저장했어요! 디스코드에서 <code>/전적검색</code> → {GAME_LABELS[result.game]}을 눌러 보세요.
          </p>
          <p className="rh-text">
            레이팅 대상곡 {result.bestCount}곡 · 최근 기록 {result.recentCount}개를 저장했어요. 이 창은 닫아도 돼요.
          </p>
          <button type="button" className="admin-btn admin-btn--neutral" onClick={() => window.close()}>
            창 닫기
          </button>
        </div>
      )}
    </div>
  )
}
