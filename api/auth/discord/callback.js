import {
  exchangeCodeForToken,
  fetchDiscordUser,
  createSessionCookie,
  readStateCookie,
  clearStateCookie,
  clearNextCookie,
  readNextPath,
} from '../../_lib/discordAuth.js'
import { rateLimit } from '../../_lib/rateLimit.js'

function redirectTo(res, path) {
  res.writeHead(302, { Location: path })
  res.end()
}

export default async function handler(req, res) {
  if (!rateLimit(req, res, 'discord-callback', { windowMs: 5 * 60_000, max: 20 })) return

  const { code, state, error } = req.query || {}
  const next = readNextPath(req)

  if (error) {
    res.setHeader('Set-Cookie', clearNextCookie())
    redirectTo(res, `${next}?login=cancelled`)
    return
  }

  const expectedState = readStateCookie(req)
  if (!code || !state || state !== expectedState) {
    res.setHeader('Set-Cookie', clearNextCookie())
    redirectTo(res, `${next}?login=error`)
    return
  }

  try {
    const { access_token: accessToken } = await exchangeCodeForToken(req, code)
    const user = await fetchDiscordUser(accessToken)
    res.setHeader('Set-Cookie', [createSessionCookie({ ...user, accessToken }), clearStateCookie(), clearNextCookie()])
    redirectTo(res, `${next}?login=success`)
  } catch (err) {
    console.error('[discord-auth] callback failed:', err)
    res.setHeader('Set-Cookie', clearNextCookie())
    redirectTo(res, `${next}?login=error`)
  }
}
