import { readSession, isAdminUser } from '../_lib/discordAuth.js'
import { getSchedulePass } from '../_lib/schedulePass.js'
import { claimScheduleSave, getScheduleQuota } from '../_lib/scheduleQuota.js'

function sendJson(res, status, body) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(body))
}

// POST /api/auth/me?action=schedule-save — 방송 일정표 저장 한 번 쓰기(무료는 7일에 한 번, 이용권은 무제한).
// Vercel 함수 수 제한 때문에 새 파일 대신 여기에 붙였다.
async function handleScheduleSave(req, res, session) {
  if (!session) return sendJson(res, 401, { ok: false, error: '디스코드로 로그인해 주세요.' })
  const origin = req.headers.origin
  if (origin && req.headers.host && new URL(origin).host !== req.headers.host) {
    return sendJson(res, 403, { ok: false, error: '허용되지 않은 요청이에요.' })
  }
  try {
    const result = await claimScheduleSave(session)
    return sendJson(res, result.ok ? 200 : 429, result)
  } catch (err) {
    console.error('[auth/me] schedule save', err)
    return sendJson(res, 503, { ok: false, error: '저장 횟수를 확인하지 못했어요. 잠시 뒤 다시 해 주세요.' })
  }
}

export default async function handler(req, res) {
  const session = readSession(req)
  if (req.method === 'POST') {
    if (req.query?.action === 'schedule-save') return handleScheduleSave(req, res, session)
    return sendJson(res, 405, { error: 'Method not allowed' })
  }

  let payload = null
  if (session) {
    // accessToken은 길드 목록 조회 등 서버 쪽에서만 쓰는 값이라 클라이언트로는 안 보낸다.
    const { accessToken: _accessToken, ...user } = session
    payload = { ...user, isAdmin: await isAdminUser(user.id) }
    // 방송 일정표 메이커는 ?include=schedule로 이용권과 무료 저장 횟수를 같이 받는다(시트를 읽으므로 필요할 때만).
    // 예전 이름 schedule-pass는 이용권만 준다.
    const include = req.query?.include
    if (include === 'schedule' || include === 'schedule-pass') {
      try {
        payload.schedulePass = await getSchedulePass(user.id)
      } catch (err) {
        console.error('[auth/me] schedule pass', err)
        payload.schedulePass = { active: false, error: true }
      }
      if (include === 'schedule') {
        try {
          payload.scheduleQuota = await getScheduleQuota(user.id, payload.schedulePass)
        } catch (err) {
          console.error('[auth/me] schedule quota', err)
          payload.scheduleQuota = { error: true, canSave: true, unlimited: false }
        }
      }
    }
  }
  sendJson(res, 200, { user: payload })
}
