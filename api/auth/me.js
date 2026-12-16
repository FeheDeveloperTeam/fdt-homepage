import { readSession, isAdminUser } from '../_lib/discordAuth.js'
import { getSchedulePass } from '../_lib/schedulePass.js'

export default async function handler(req, res) {
  const session = readSession(req)
  let payload = null
  if (session) {
    // accessToken은 길드 목록 조회 등 서버 쪽에서만 쓰는 값이라 클라이언트로는 안 보낸다.
    const { accessToken: _accessToken, ...user } = session
    payload = { ...user, isAdmin: await isAdminUser(user.id) }
    // 방송 일정표 메이커는 ?include=schedule-pass로 프리미엄 편집기 이용권도 같이 받는다(시트를 읽으므로 필요할 때만).
    if (req.query?.include === 'schedule-pass') {
      try {
        payload.schedulePass = await getSchedulePass(user.id)
      } catch (err) {
        console.error('[auth/me] schedule pass', err)
        payload.schedulePass = { active: false, error: true }
      }
    }
  }
  res.statusCode = 200
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify({ user: payload }))
}
