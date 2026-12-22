import { readSession, isAdminUser } from '../_lib/discordAuth.js'
import { getSchedulePass, markScheduleGiftSeen, redeemScheduleCode } from '../_lib/schedulePass.js'
import { claimScheduleSave, getGuestQuota, getScheduleQuota, guestIdOf } from '../_lib/scheduleQuota.js'
import { rateLimit } from '../_lib/rateLimit.js'

function sendJson(res, status, body) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(body))
}

// POST /api/auth/me?action=schedule-save — 방송 일정표 저장 한 번 쓰기.
// 로그인 안 함(체험)은 7일에 1번(브라우저 쿠키 ss_guest로 구분), 로그인은 7일에 5번, 이용권은 무제한.
// Vercel 함수 수 제한 때문에 새 파일 대신 여기에 붙였다.
async function handleScheduleSave(req, res, session) {
  const origin = req.headers.origin
  if (origin && req.headers.host && new URL(origin).host !== req.headers.host) {
    return sendJson(res, 403, { ok: false, error: '허용되지 않은 요청이에요.' })
  }
  // 체험 기록을 시트에 마구 쌓지 못하게 IP마다 10분에 10번까지
  if (!session && !rateLimit(req, res, 'schedule-guest-save', { windowMs: 600_000, max: 10 })) return undefined
  try {
    let guestId = null
    if (!session) {
      const guest = guestIdOf(req, { create: true })
      guestId = guest.id
      if (guest.cookie) res.setHeader('Set-Cookie', guest.cookie)
    }
    const result = await claimScheduleSave({ user: session, guestId })
    return sendJson(res, result.ok ? 200 : 429, result)
  } catch (err) {
    console.error('[auth/me] schedule save', err)
    return sendJson(res, 503, { ok: false, error: '저장 횟수를 확인하지 못했어요. 잠시 뒤 다시 해 주세요.' })
  }
}

const sameOrigin = (req) => {
  const origin = req.headers.origin
  return !(origin && req.headers.host && new URL(origin).host !== req.headers.host)
}

// 선물 코드를 마구 넣어 보는 것을 막는다(함수 인스턴스마다, 10분에 10번)
const redeemTries = new Map()
function tooManyTries(userId) {
  const now = Date.now()
  const recent = (redeemTries.get(userId) || []).filter((t) => now - t < 600_000)
  recent.push(now)
  redeemTries.set(userId, recent)
  return recent.length > 10
}

// POST ?action=schedule-redeem { code } — 선물 코드로 이용권 받기 / POST ?action=schedule-gift-seen — 선물 알림 닫기
async function handleScheduleGift(req, res, session, action) {
  if (!session) return sendJson(res, 401, { ok: false, error: '디스코드로 로그인해 주세요.' })
  if (!sameOrigin(req)) return sendJson(res, 403, { ok: false, error: '허용되지 않은 요청이에요.' })
  try {
    if (action === 'schedule-gift-seen') {
      await markScheduleGiftSeen(session.id)
      return sendJson(res, 200, { ok: true })
    }
    if (tooManyTries(session.id)) return sendJson(res, 429, { ok: false, error: '잠시 뒤 다시 넣어 주세요.' })
    const result = await redeemScheduleCode(session, req.body?.code)
    if (result.error) return sendJson(res, result.status, { ok: false, error: result.error })
    return sendJson(res, 200, { ok: true, ...result })
  } catch (err) {
    console.error('[auth/me] schedule gift', err)
    return sendJson(res, 503, { ok: false, error: '잠시 뒤 다시 해 주세요.' })
  }
}

export default async function handler(req, res) {
  const session = readSession(req)
  if (req.method === 'POST') {
    if (req.query?.action === 'schedule-save') return handleScheduleSave(req, res, session)
    if (req.query?.action === 'schedule-redeem' || req.query?.action === 'schedule-gift-seen') return handleScheduleGift(req, res, session, req.query.action)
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
  // 로그인하지 않았으면 체험 저장 횟수만 준다(?include=schedule).
  if (!session && req.query?.include === 'schedule') {
    let scheduleQuota
    try {
      scheduleQuota = await getGuestQuota(guestIdOf(req).id)
    } catch (err) {
      console.error('[auth/me] guest quota', err)
      scheduleQuota = { error: true, guest: true, canSave: true, unlimited: false }
    }
    return sendJson(res, 200, { user: null, scheduleQuota })
  }
  sendJson(res, 200, { user: payload })
}
