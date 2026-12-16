import { clearSessionCookie, safeNextPath } from '../_lib/discordAuth.js'

// ?next=/경로(같은 사이트 경로만)를 주면 그곳으로, 없으면 치유미 홈으로 돌아간다.
export default function handler(req, res) {
  res.setHeader('Set-Cookie', clearSessionCookie())
  res.writeHead(302, { Location: safeNextPath(req.query?.next) || '/DiscordBot/Chiyumi' })
  res.end()
}
