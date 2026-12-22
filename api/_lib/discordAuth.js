import { randomBytes } from 'node:crypto'
import jwt from 'jsonwebtoken'
import { serialize, parse } from 'cookie'
import { isDbAdmin } from './admins.js'

const SESSION_COOKIE = 'fdt_session'
const STATE_COOKIE = 'fdt_oauth_state'
const NEXT_COOKIE = 'fdt_login_next'
const DEFAULT_AFTER_LOGIN = '/DiscordBot/Chiyumi'
const SESSION_MAX_AGE = 60 * 60 * 24 * 7 // 7일

function requireEnv(name) {
  const value = process.env[name]
  if (!value) throw new Error(`${name} 환경변수가 설정되지 않았습니다.`)
  return value
}

function getRedirectUri(req) {
  const host = req.headers['x-forwarded-host'] || req.headers.host
  const proto = req.headers['x-forwarded-proto'] || (host?.includes('localhost') ? 'http' : 'https')
  return `${proto}://${host}/api/auth/discord/callback`
}

// 로그인에 쓰는 Discord 애플리케이션. 방송 일정표 메이커는 따로 만든 「방송 일정표 메이커」 앱으로
// 이름·아바타(identify)만 받고, 나머지(치유미 대시보드 등)는 치유미 앱으로 서버 목록(guilds)까지 받는다.
// keepToken: 세션에 액세스 토큰을 넣을지. 서버 목록 권한이 없는 토큰은 넣지 않아서, 일정표로 로그인한 사람이
// 치유미 대시보드에 가면 guildAuth.js가 「다시 로그인해주세요」로 치유미 앱 로그인을 다시 받는다.
const LOGIN_APPS = {
  chiyumi: { tag: 'c', id: 'DISCORD_CLIENT_ID', secret: 'DISCORD_CLIENT_SECRET', scope: 'identify guilds', keepToken: true },
  schedule: { tag: 's', id: 'DISCORD_SCHEDULE_CLIENT_ID', secret: 'DISCORD_SCHEDULE_CLIENT_SECRET', scope: 'identify', keepToken: false },
}

// 로그인 뒤 돌아갈 경로로 앱을 고른다. 일정표 앱 값이 아직 없으면 치유미 앱으로 대신한다.
export function loginAppFor(next) {
  const wantsSchedule = /^\/utility\/stream-schedule(\/|$)/.test(String(next || ''))
  return wantsSchedule && process.env.DISCORD_SCHEDULE_CLIENT_ID && process.env.DISCORD_SCHEDULE_CLIENT_SECRET ? 'schedule' : 'chiyumi'
}

export function loginAppConfigured(app) {
  return Boolean(process.env[LOGIN_APPS[app].id])
}

export function keepsAccessToken(app) {
  return LOGIN_APPS[app].keepToken
}

// state 앞에 앱 표시(c. / s.)를 붙여 콜백에서 같은 앱으로 코드를 바꾼다. state는 쿠키 값과 통째로 비교하므로 바꿔치기할 수 없다.
export function randomState(app = 'chiyumi') {
  return `${LOGIN_APPS[app].tag}.${randomBytes(16).toString('hex')}`
}

export function loginAppOfState(state) {
  return String(state || '').startsWith(`${LOGIN_APPS.schedule.tag}.`) ? 'schedule' : 'chiyumi'
}

export function buildAuthorizeUrl(req, state, app = 'chiyumi') {
  const params = new URLSearchParams({
    client_id: requireEnv(LOGIN_APPS[app].id),
    redirect_uri: getRedirectUri(req),
    response_type: 'code',
    scope: LOGIN_APPS[app].scope,
    state,
  })
  return `https://discord.com/oauth2/authorize?${params.toString()}`
}

export async function exchangeCodeForToken(req, code, app = 'chiyumi') {
  const body = new URLSearchParams({
    client_id: requireEnv(LOGIN_APPS[app].id),
    client_secret: requireEnv(LOGIN_APPS[app].secret),
    grant_type: 'authorization_code',
    code,
    redirect_uri: getRedirectUri(req),
  })
  const res = await fetch('https://discord.com/api/oauth2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  })
  if (!res.ok) throw new Error(`디스코드 토큰 교환 실패: ${res.status}`)
  return res.json()
}

export async function fetchDiscordUser(accessToken) {
  const res = await fetch('https://discord.com/api/users/@me', {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (!res.ok) throw new Error(`디스코드 유저 정보 조회 실패: ${res.status}`)
  const data = await res.json()
  return {
    id: data.id,
    username: data.global_name || data.username,
    avatar: data.avatar
      ? `https://cdn.discordapp.com/avatars/${data.id}/${data.avatar}.png?size=128`
      : `https://cdn.discordapp.com/embed/avatars/${Number(data.discriminator || 0) % 5}.png`,
  }
}

// 서버 대시보드용 — 유저 액세스 토큰으로 "이 유저가 속한 길드 + 그 안에서의 권한
// 비트"를 가져온다. 봇이 그 길드에 있는지는 이걸로 알 수 없어서, api/_lib/discordApi.js
// 쪽의 봇 토큰 기반 fetchBotGuildIds()와 교집합을 내서 써야 한다.
export async function fetchUserGuilds(accessToken) {
  const res = await fetch('https://discord.com/api/users/@me/guilds', {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (!res.ok) throw new Error(`디스코드 길드 목록 조회 실패: ${res.status}`)
  const data = await res.json()
  return data.map((g) => ({
    id: g.id,
    name: g.name,
    icon: g.icon
      ? `https://cdn.discordapp.com/icons/${g.id}/${g.icon}.png?size=64`
      : null,
    permissions: BigInt(g.permissions ?? 0),
  }))
}

export function createSessionCookie(user) {
  const token = jwt.sign(user, requireEnv('SESSION_SECRET'), { expiresIn: SESSION_MAX_AGE })
  return serialize(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_MAX_AGE,
  })
}

export function clearSessionCookie() {
  return serialize(SESSION_COOKIE, '', { httpOnly: true, path: '/', maxAge: 0 })
}

export function readSession(req) {
  const cookies = parse(req.headers.cookie || '')
  const token = cookies[SESSION_COOKIE]
  if (!token) return null
  try {
    const { iat: _iat, exp: _exp, ...user } = jwt.verify(token, requireEnv('SESSION_SECRET'))
    return user
  } catch {
    return null
  }
}

export function createStateCookie(state) {
  return serialize(STATE_COOKIE, state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 300,
  })
}

export function readStateCookie(req) {
  const cookies = parse(req.headers.cookie || '')
  return cookies[STATE_COOKIE] || null
}

// 로그인 뒤 돌아갈 사이트 안 경로. 다른 사이트로 보내는 주소(//, 스킴)는 받지 않는다.
export function safeNextPath(value) {
  const path = String(value || '')
  return /^\/(?!\/)[A-Za-z0-9/_-]{0,120}$/.test(path) ? path : null
}

export function createNextCookie(next) {
  return serialize(NEXT_COOKIE, next, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 300,
  })
}

export function readNextPath(req) {
  const cookies = parse(req.headers.cookie || '')
  return safeNextPath(cookies[NEXT_COOKIE]) || DEFAULT_AFTER_LOGIN
}

export function clearNextCookie() {
  return serialize(NEXT_COOKIE, '', { httpOnly: true, path: '/', maxAge: 0 })
}

export function clearStateCookie() {
  return serialize(STATE_COOKIE, '', { httpOnly: true, path: '/', maxAge: 0 })
}

export function getRootAdminIds() {
  return (process.env.ADMIN_DISCORD_IDS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

export async function isAdminUser(id) {
  const strId = String(id)
  if (getRootAdminIds().includes(strId)) return true

  try {
    return await isDbAdmin(strId)
  } catch (error) {
    console.error('[isAdminUser]', error)
    return false
  }
}
