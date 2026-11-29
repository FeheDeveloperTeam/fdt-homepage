import { createHmac, createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { serialize, parse } from 'cookie'
import { readTab, sheetsRequest, rangeOf, nowKstText } from './premiumSheets.js'

// 치유미 /전적검색 → 마이마이 DX의 「maishift로 연결」(본인 확인).
//   1) 봇이 디스코드 유저 ID·이름을 담아 MAISHIFT_LINK_SECRET으로 서명한 링크(15분)를 준다.
//   2) GET /api/guild?resource=maishift-login&t=…  서명을 확인하고 PKCE를 만들어 maishift 동의 화면으로 보낸다(범위: profile).
//   3) GET /api/guild?resource=maishift-callback&code=…&state=…  코드를 토큰으로 바꿔 /me로 핸들·플레이어 ID를 확인하고,
//      토큰은 바로 폐기한다(저장하지 않음). 연동된 구글 시트 「maishift연결」 탭에 적으면 봇이 1분 안에 읽는다.
// 「maishift연결」 디스코드ID | 디스코드 이름 | maishift 핸들 | 연결 일시 | maishift 플레이어ID
//   봇(src/utils/maishiftLinks.js)과 같은 탭·컬럼을 쓴다. 바꿀 때는 두 저장소를 함께 고친다.
export const LINK_TAB = 'maishift연결'
export const LINK_HEADER = ['디스코드ID', '디스코드 이름', 'maishift 핸들', '연결 일시', 'maishift 플레이어ID']

const MS = 'https://maimai.shiftpsh.com'
const COOKIE = 'fdt_maishift_oauth'
const COOKIE_MAX_AGE = 10 * 60

function requireEnv(name) {
  const value = process.env[name]
  if (!value) throw new Error(`${name} 환경변수가 설정되지 않았습니다.`)
  return value
}

const b64url = (buf) => Buffer.from(buf).toString('base64url')
const sign = (data) => createHmac('sha256', requireEnv('MAISHIFT_LINK_SECRET')).update(data).digest('base64url')

function verifySigned(token) {
  const [data, sig] = String(token || '').split('.')
  if (!data || !sig) return null
  const expected = Buffer.from(sign(data))
  const given = Buffer.from(sig)
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null
  try {
    const payload = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'))
    return payload.e > Date.now() ? payload : null
  } catch {
    return null
  }
}

const signed = (payload) => {
  const data = b64url(JSON.stringify(payload))
  return `${data}.${sign(data)}`
}

// ---- 결과 화면(짧은 HTML). 디스코드로 돌아가라고 안내한다.
function sendPage(res, status, title, message) {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
  res.statusCode = status
  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(`<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>${esc(title)} | Chiyumi</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#fdf6ec;color:#5a3b22;font:16px/1.7 system-ui,-apple-system,"Malgun Gothic",sans-serif}
main{max-width:440px;margin:24px;padding:28px 26px;border-radius:16px;background:#fff;box-shadow:0 8px 30px rgba(90,59,34,.12)}
h1{margin:0 0 10px;font-size:1.25rem}p{margin:0;color:#7a5a3f}small{display:block;margin-top:16px;color:#a08670}</style></head>
<body><main><h1>${esc(title)}</h1><p>${esc(message)}</p><small>maishift 데이터를 이용하는 비공식 기능이며 SEGA와 관계없습니다.</small></main></body></html>`)
}

// ---- 1단계: 동의 화면으로 보내기
export function handleMaishiftLogin(req, res) {
  const link = verifySigned(req.query?.t)
  if (!link?.u) {
    return sendPage(res, 400, '링크가 만료됐어요', '디스코드에서 /전적검색 → 아케이드 게임 → 마이마이 DX를 다시 눌러 새 연결 링크를 받아 주세요.')
  }
  const verifier = b64url(randomBytes(48)) // 64자, 43~128자 조건
  const challenge = b64url(createHash('sha256').update(verifier).digest())
  const state = b64url(randomBytes(24))
  const cookieValue = signed({ s: state, v: verifier, u: link.u, n: link.n || '', e: Date.now() + COOKIE_MAX_AGE * 1000 })
  res.setHeader(
    'Set-Cookie',
    serialize(COOKIE, cookieValue, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: COOKIE_MAX_AGE }),
  )
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: requireEnv('MAISHIFT_CLIENT_ID'),
    redirect_uri: requireEnv('MAISHIFT_REDIRECT_URI'),
    scope: 'profile',
    state,
    code_challenge: challenge,
    code_challenge_method: 'S256',
  })
  res.writeHead(302, { Location: `${MS}/oauth/authorize?${params.toString().replace(/\+/g, '%20')}` })
  res.end()
}

async function msFetch(path, init = {}) {
  const res = await fetch(`${MS}${path}`, {
    ...init,
    headers: { 'X-API-Key': requireEnv('MAISHIFT_API_KEY'), Accept: 'application/json', ...init.headers },
    signal: AbortSignal.timeout(15_000),
  })
  const body = await res.json().catch(() => null)
  return { ok: res.ok, status: res.status, body }
}

async function saveLink({ discordId, discordName, handle, playerId }) {
  const rows = await readTab(LINK_TAB, LINK_HEADER)
  const index = rows.findIndex((r) => String(r[0] || '').trim() === discordId)
  const values = [[discordId, discordName, handle, nowKstText(), playerId]]
  if (index >= 0) {
    const n = index + 2
    await sheetsRequest(`/values/${rangeOf(LINK_TAB, `A${n}:E${n}`)}?valueInputOption=RAW`, { method: 'PUT', body: JSON.stringify({ values }) })
  } else {
    await sheetsRequest(`/values/${rangeOf(LINK_TAB, 'A1')}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`, {
      method: 'POST',
      body: JSON.stringify({ values }),
    })
  }
}

// ---- 2단계: 돌아온 코드로 본인 확인 → 시트에 연결 저장
export async function handleMaishiftCallback(req, res) {
  const saved = verifySigned(parse(req.headers.cookie || '')[COOKIE])
  res.setHeader('Set-Cookie', serialize(COOKIE, '', { httpOnly: true, path: '/', maxAge: 0 }))
  const { code, state, error } = req.query || {}

  if (!saved || !state || state !== saved.s) {
    return sendPage(res, 400, '연결을 확인하지 못했어요', '시간이 너무 지났거나 다른 창에서 열렸어요. 디스코드에서 마이마이 DX를 다시 눌러 새 링크로 시도해 주세요.')
  }
  if (error) {
    return sendPage(res, 200, '연결을 취소했어요', 'maishift 연결을 허용하지 않았어요. 원하시면 디스코드에서 다시 시도해 주세요.')
  }
  if (!code) return sendPage(res, 400, '연결을 확인하지 못했어요', 'maishift에서 돌아온 정보가 없어요. 다시 시도해 주세요.')

  try {
    const token = await msFetch('/api/oauth/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code: String(code),
        redirect_uri: requireEnv('MAISHIFT_REDIRECT_URI'),
        code_verifier: saved.v,
      }).toString(),
    })
    if (!token.ok || !token.body?.access_token) {
      console.error('[maishift oauth] token', token.status, token.body?.error)
      return sendPage(res, 400, '연결하지 못했어요', 'maishift 확인에 실패했어요. 디스코드에서 다시 시도해 주세요.')
    }
    const accessToken = token.body.access_token
    const me = await msFetch('/api/v1/me', { headers: { Authorization: `Bearer ${accessToken}` } })
    // 본인 확인만 하면 되니 토큰은 바로 폐기한다(치유미는 토큰을 저장하지 않음).
    await msFetch('/api/oauth/revoke', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ token: accessToken }).toString(),
    }).catch(() => {})

    if (!me.ok || !me.body?.playerId) {
      console.error('[maishift oauth] me', me.status, me.body?.error?.code)
      return sendPage(res, 400, '연결하지 못했어요', 'maishift 계정 정보를 읽지 못했어요. 잠시 후 다시 시도해 주세요.')
    }
    if (!me.body.handle) {
      return sendPage(res, 400, 'maishift 핸들이 없어요', 'maishift 설정에서 핸들을 먼저 정하고 프로필을 공개로 둔 뒤 다시 연결해 주세요.')
    }

    await saveLink({ discordId: String(saved.u), discordName: saved.n, handle: me.body.handle, playerId: me.body.playerId })
    return sendPage(
      res,
      200,
      '연결했어요!',
      `maishift 「${me.body.handle}」 계정을 연결했어요. 디스코드로 돌아가 「연결했어요」 버튼이나 /전적검색 → 마이마이 DX를 눌러 주세요. maishift 프로필이 공개여야 기록이 보여요.`,
    )
  } catch (err) {
    console.error('[maishift oauth]', err.message)
    return sendPage(res, 500, '연결하지 못했어요', '잠시 후 다시 시도해 주세요.')
  }
}
