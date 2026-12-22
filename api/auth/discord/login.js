import {
  buildAuthorizeUrl,
  clearNextCookie,
  createNextCookie,
  createStateCookie,
  loginAppConfigured,
  loginAppFor,
  randomState,
  safeNextPath,
} from '../../_lib/discordAuth.js'
import { rateLimit } from '../../_lib/rateLimit.js'
import { verifyTurnstileToken } from '../../_lib/turnstile.js'

export default async function handler(req, res) {
  if (!rateLimit(req, res, 'discord-login', { windowMs: 5 * 60_000, max: 20 })) return

  // ?next=/utility/stream-schedule 처럼 사이트 안 경로를 주면 로그인 뒤 그리로 돌아간다(없으면 치유미 화면).
  // 방송 일정표로 돌아가는 로그인은 「방송 일정표 메이커」 앱을 쓴다(discordAuth.js loginAppFor).
  const next = safeNextPath(req.query?.next)
  const app = loginAppFor(next)
  if (!loginAppConfigured(app)) {
    res.statusCode = 500
    res.end('Discord 로그인 애플리케이션 ID가 설정되지 않았습니다.')
    return
  }

  const remoteIp = req.headers['x-forwarded-for']?.split(',')[0]?.trim()
  const verified = await verifyTurnstileToken(req.query?.token, remoteIp)
  if (!verified) {
    res.statusCode = 403
    res.setHeader('Content-Type', 'text/plain; charset=utf-8')
    res.end('사람인지 확인이 필요해요. 다시 시도해주세요.')
    return
  }

  const state = randomState(app)
  res.setHeader('Set-Cookie', [createStateCookie(state), next ? createNextCookie(next) : clearNextCookie()])
  res.writeHead(302, { Location: buildAuthorizeUrl(req, state, app) })
  res.end()
}
