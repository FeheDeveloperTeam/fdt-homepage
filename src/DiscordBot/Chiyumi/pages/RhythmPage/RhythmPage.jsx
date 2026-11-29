import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useDocumentTitle } from '../../../../hooks/useDocumentTitle'
import { useDiscordUser } from '../../hooks/useDiscordUser'
import DiscordLoginButton from '../../components/DiscordLoginButton/DiscordLoginButton'
import { callGuildApi } from '../guildApi'
import '../AdminForm.css'
import './RhythmPage.css'
import { GAME_LABELS, bookmarkletCode } from './rhythmShared'

const NET_LINKS = {
  maimaidx: { label: 'maimai DX NET (인터내셔널)', url: 'https://maimaidx-eng.com/maimai-mobile/' },
  chunithm: { label: 'CHUNITHM-NET (인터내셔널)', url: 'https://chunithm-net-eng.com/mobile/' },
}

function RecordCard({ game, record, busy, onToggle, onDelete }) {
  if (!record) {
    return (
      <div className="rh-card">
        <p className="rh-card-title">{GAME_LABELS[game]}</p>
        <p className="rh-card-empty">아직 올린 기록이 없어요.</p>
      </div>
    )
  }
  return (
    <div className="rh-card">
      <p className="rh-card-title">{GAME_LABELS[game]}</p>
      <dl className="rh-card-stats">
        <div>
          <dt>플레이어</dt>
          <dd>{record.playerName || '-'}</dd>
        </div>
        <div>
          <dt>레이팅</dt>
          <dd>{record.rating || '-'}</dd>
        </div>
        <div>
          <dt>기록한 보면</dt>
          <dd>{record.chartCount.toLocaleString('ko-KR')}개</dd>
        </div>
        <div>
          <dt>올린 때</dt>
          <dd>{record.uploadedAt || '-'}</dd>
        </div>
      </dl>
      <label className="rh-check">
        <input type="checkbox" checked={record.public} disabled={busy} onChange={(e) => onToggle(game, e.target.checked)} />
        서버 멤버가 /전적검색으로 내 기록을 볼 수 있게 하기
      </label>
      <div className="admin-actions">
        <button
          type="button"
          className="admin-btn admin-btn--danger"
          disabled={busy}
          onClick={() => {
            if (window.confirm(`${GAME_LABELS[game]} 기록을 치유미에서 지울까요?`)) onDelete(game)
          }}
        >
          기록 지우기
        </button>
      </div>
    </div>
  )
}

export default function RhythmPage() {
  useDocumentTitle('마이마이·츄니즘 기록 올리기', 'Chiyumi')
  const { user, loading } = useDiscordUser()
  const [records, setRecords] = useState(null)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState(null)
  const linkRef = useRef(null)

  const code = useMemo(() => bookmarkletCode(window.location.origin), [])

  // React는 javascript: 주소를 href로 넣지 못하게 막아서, 화면에 그린 뒤 직접 넣는다.
  useEffect(() => {
    linkRef.current?.setAttribute('href', code)
  }, [code])

  const load = useCallback(() => {
    callGuildApi('/api/guild?resource=rhythm')
      .then((data) => setRecords(data.records))
      .catch((err) => setStatus({ type: 'error', text: err.message }))
  }, [])

  useEffect(() => {
    if (user) load()
  }, [user, load])

  async function post(body, okText) {
    setBusy(true)
    setStatus(null)
    try {
      const data = await callGuildApi('/api/guild?resource=rhythm', { method: 'POST', body: JSON.stringify(body) })
      setRecords(data.records)
      if (okText) setStatus({ type: 'success', text: okText })
    } catch (err) {
      setStatus({ type: 'error', text: err.message })
    } finally {
      setBusy(false)
    }
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code)
      setStatus({ type: 'success', text: '북마크 코드를 복사했어요. 새 북마크의 주소(URL) 칸에 붙여 넣으세요.' })
    } catch {
      setStatus({ type: 'error', text: '복사하지 못했어요. 아래 코드를 직접 골라서 복사해 주세요.' })
    }
  }

  return (
    <div className="rh-page">
      <p className="eyebrow">maimai DX · CHUNITHM</p>
      <h1 className="admin-page-title">마이마이·츄니즘 기록 올리기</h1>
      <p className="admin-page-desc">
        SEGA는 기록을 꺼내 볼 공식 API가 없어서, 내 브라우저에서 maimai DX NET·CHUNITHM-NET(인터내셔널판, 한국 기계)의
        기록을 읽어 치유미에 올리는 방식이에요. SEGA 비밀번호는 치유미로 보내지 않아요. 올리고 나면 디스코드에서{' '}
        <code>/전적검색</code> → 마이마이 DX·츄니즘으로 레이팅 대상곡과 최근 기록을 볼 수 있어요.
      </p>

      <section className="rh-section">
        <h2 className="rh-h2">1. 디스코드로 로그인</h2>
        {loading ? null : user ? (
          <p className="rh-text">
            <strong>{user.username}</strong> 계정으로 로그인했어요. 이 계정으로 기록이 저장돼요.
          </p>
        ) : (
          <>
            <p className="rh-text">어떤 디스코드 계정의 기록인지 알아야 해서 먼저 로그인해 주세요.</p>
            <DiscordLoginButton className="admin-btn admin-btn--accent" next="/DiscordBot/Chiyumi/rhythm" />
          </>
        )}
      </section>

      <section className="rh-section">
        <h2 className="rh-h2">2. 북마크 만들기 (처음 한 번만)</h2>
        <p className="rh-text">
          PC 크롬·엣지에서 <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>B</kbd>로 북마크바를 켠 뒤, 아래 버튼을 마우스로 끌어서
          북마크바에 놓으세요. (누르지 말고 <strong>끌어다 놓기</strong>)
        </p>
        <a ref={linkRef} className="rh-bookmarklet" onClick={(e) => e.preventDefault()} draggable="true">
          치유미 기록 올리기
        </a>
        <details className="rh-details">
          <summary>휴대폰이거나 끌어다 놓기가 안 되면</summary>
          <ol className="rh-list">
            <li>아무 페이지나 북마크(즐겨찾기)에 추가하고, 이름을 「치유미 기록 올리기」로 바꿔요.</li>
            <li>
              그 북마크의 주소(URL)를 지우고 아래 코드를 붙여 넣어 저장해요.{' '}
              <button type="button" className="admin-btn admin-btn--neutral rh-inline-btn" onClick={copyCode}>
                코드 복사
              </button>
            </li>
            <li>휴대폰 크롬은 maimai DX NET 화면의 주소창에 「치유미 기록 올리기」를 입력하고, 아래에 뜨는 북마크를 눌러요.</li>
          </ol>
          <textarea className="rh-code" readOnly value={code} rows={4} onFocus={(e) => e.target.select()} />
        </details>
      </section>

      <section className="rh-section">
        <h2 className="rh-h2">3. 기록 올리기 (기록을 새로 받고 싶을 때마다)</h2>
        <ol className="rh-list">
          <li>
            {NET_LINKS.maimaidx.label} 또는 {NET_LINKS.chunithm.label}에 SEGA ID로 로그인해요:{' '}
            <a href={NET_LINKS.maimaidx.url} target="_blank" rel="noreferrer">
              maimai DX NET
            </a>{' '}
            ·{' '}
            <a href={NET_LINKS.chunithm.url} target="_blank" rel="noreferrer">
              CHUNITHM-NET
            </a>
          </li>
          <li>로그인한 화면에서 북마크바의 「치유미 기록 올리기」를 눌러요. 화면 위에 진행 상자가 뜨고 기록을 읽어요(30초쯤).</li>
          <li>다 읽으면 「치유미로 보내기」를 누르고, 새로 뜨는 창에서 계정을 확인한 뒤 「저장」을 눌러요.</li>
        </ol>
        <p className="rh-note">
          게임을 한 뒤 기록이 자동으로 바뀌지는 않아요. 새 기록을 보여 주고 싶으면 3번을 다시 하면 돼요. 팝업이 막히면 주소창의
          팝업 차단을 풀어 주세요.
        </p>
      </section>

      {user && (
        <section className="rh-section">
          <h2 className="rh-h2">내가 올린 기록</h2>
          {status && <p className={`admin-status admin-status--${status.type}`}>{status.text}</p>}
          {!records ? (
            <p className="rh-text">불러오는 중이에요…</p>
          ) : (
            <div className="rh-cards">
              {Object.keys(GAME_LABELS).map((game) => (
                <RecordCard
                  key={game}
                  game={game}
                  record={records[game]}
                  busy={busy}
                  onToggle={(g, value) =>
                    post({ action: 'visibility', game: g, public: value }, value ? '이제 서버 멤버도 볼 수 있어요.' : '이제 나만 볼 수 있어요.')
                  }
                  onDelete={(g) => post({ action: 'delete', game: g }, '기록을 지웠어요.')}
                />
              ))}
            </div>
          )}
        </section>
      )}

      <p className="rh-note">
        레이트는 arcade-songs(zetaraku) 공개 데이터의 보면 상수로 계산해서, 상수가 아직 안 알려진 신곡은 대략값이에요. 이 기능은
        SEGA의 공식 서비스가 아니며, maimai와 CHUNITHM은 SEGA의 상표예요.
      </p>
    </div>
  )
}
