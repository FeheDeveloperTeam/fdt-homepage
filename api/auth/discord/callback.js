import {
  exchangeCodeForToken,
  fetchDiscordUser,
  createSessionCookie,
  readStateCookie,
  clearStateCookie,
  readNextCookie,
  clearNextCookie,
} from '../../_lib/discordAuth.js'
import { rateLimit } from '../../_lib/rateLimit.js'

function redirectTo(res, path) {
  res.writeHead(302, { Location: path })
  res.end()
}

export default async function handler(req, res) {
  if (!rateLimit(req, res, 'discord-callback', { windowMs: 5 * 60_000, max: 20 })) return

  const { code, state, error } = req.query || {}

  if (error) {
    redirectTo(res, '/DiscordBot/Chiyumi?login=cancelled')
    return
  }

  const expectedState = readStateCookie(req)
  if (!code || !state || state !== expectedState) {
    redirectTo(res, '/DiscordBot/Chiyumi?login=error')
    return
  }

  try {
    const { access_token: accessToken } = await exchangeCodeForToken(req, code)
    const user = await fetchDiscordUser(accessToken)
    const next = readNextCookie(req)
    res.setHeader('Set-Cookie', [createSessionCookie({ ...user, accessToken }), clearStateCookie(), clearNextCookie()])
    redirectTo(res, next || '/DiscordBot/Chiyumi?login=success')
  } catch (err) {
    console.error('[discord-auth] callback failed:', err)
    redirectTo(res, '/DiscordBot/Chiyumi?login=error')
  }
}
