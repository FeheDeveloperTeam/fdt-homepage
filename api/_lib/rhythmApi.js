import { readSession } from './discordAuth.js'
import { rateLimit } from './rateLimit.js'
import { buildRecord, saveRecord, listUserRecords, setRecordVisibility, deleteRecord, RHYTHM_GAMES } from './rhythmRecords.js'

// /api/guild?resource=rhythm — 내 마이마이 DX·츄니즘 기록(북마클릿 업로드). 함수 수 제한 때문에 guild.js에 붙여 쓴다.
//   GET                                  내 기록 요약(게임별)
//   POST { action: 'upload', payload, public }
//   POST { action: 'visibility', game, public }
//   POST { action: 'delete', game }
function sendJson(res, status, body) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(body))
}

// 화면에 보여 줄 만큼만 보낸다(데이터 JSON 전체는 봇이 쓴다).
function publicSummary(s) {
  if (!s) return null
  return {
    game: s.game,
    playerName: s.playerName,
    rating: s.rating,
    dan: s.dan,
    cls: s.cls,
    public: s.public,
    chartCount: s.chartCount,
    uploadedAt: s.uploadedAt,
    bestCount: s.data?.best?.length ?? 0,
    recentCount: s.data?.recent?.length ?? 0,
  }
}

async function sendState(res, userId) {
  const records = await listUserRecords(userId)
  sendJson(res, 200, {
    records: Object.fromEntries(RHYTHM_GAMES.map((g) => [g, publicSummary(records[g])])),
  })
}

export async function handleRhythm(req, res) {
  const session = readSession(req)
  if (!session?.id) return sendJson(res, 401, { error: '먼저 디스코드로 로그인해주세요.' })
  const user = { id: String(session.id), username: session.username || '' }

  try {
    if (req.method === 'GET') return await sendState(res, user.id)
    if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method Not Allowed' })

    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {}
    const isPublic = body.public !== false

    if (body.action === 'upload') {
      // 한 번 올리는 데 곡 데이터(수 MB)를 받아 계산하므로 너무 자주 못 올리게 한다.
      if (!rateLimit(req, res, `rhythm-upload:${user.id}`, { windowMs: 60_000, max: 4 })) return
      const built = await buildRecord(body.payload)
      await saveRecord(user, built, isPublic)
      const { player, chartCount, best, recent } = built.record
      return sendJson(res, 200, {
        saved: { game: built.record.game, player, chartCount, bestCount: best.length, recentCount: recent.length },
        records: Object.fromEntries(
          Object.entries(await listUserRecords(user.id)).map(([g, s]) => [g, publicSummary(s)]),
        ),
      })
    }

    const game = RHYTHM_GAMES.includes(body.game) ? body.game : null
    if (!game) return sendJson(res, 400, { error: '게임을 골라 주세요.' })

    if (body.action === 'visibility') {
      if (!(await setRecordVisibility(user.id, game, isPublic))) return sendJson(res, 404, { error: '올린 기록이 없어요.' })
      return await sendState(res, user.id)
    }
    if (body.action === 'delete') {
      if (!(await deleteRecord(user.id, game))) return sendJson(res, 404, { error: '올린 기록이 없어요.' })
      return await sendState(res, user.id)
    }
    sendJson(res, 400, { error: 'action이 올바르지 않아요.' })
  } catch (err) {
    if (err.status === 400) return sendJson(res, 400, { error: err.message })
    console.error('[rhythm]', err)
    sendJson(res, 500, { error: '기록을 처리하지 못했어요. 잠시 후 다시 시도해주세요.' })
  }
}
