/*
 * 치유미 리듬게임 기록 올리기 (북마클릿이 불러오는 스크립트)
 *
 * maimai DX NET(maimaidx-eng.com)·CHUNITHM-NET(chunithm-net-eng.com) 인터내셔널판에 로그인한 화면에서 실행된다.
 * 그 사이트의 내 기록 페이지를 같은 브라우저 로그인으로 읽어(비밀번호·쿠키는 밖으로 보내지 않음),
 * fehe.dev 업로드 창(/DiscordBot/Chiyumi/rhythm/upload)으로 넘긴다. 저장은 업로드 창에서 디스코드 로그인으로 한다.
 *
 * 페이지 구조 근거: Kamaitachi 사이트 임포터(kt-maimaidx-site-importer, kt-chunithm-site-importer)와
 * tomomai의 CHUNITHM-NET 조사 문서. 사이트 구조가 바뀌면 여기 선택자를 고친다.
 */
(function () {
  'use strict'

  var SCRIPT_SRC = (document.currentScript && document.currentScript.src) || ''
  var SITE = SCRIPT_SRC ? new URL(SCRIPT_SRC).origin : 'https://www.fehe.dev'
  var UPLOAD_URL = SITE + '/DiscordBot/Chiyumi/rhythm/upload'
  var HOST = location.host
  var GAME = HOST === 'maimaidx-eng.com' ? 'maimaidx' : HOST === 'chunithm-net-eng.com' ? 'chunithm' : null
  var PANEL_ID = 'chiyumi-rhythm-panel'

  if (!GAME) {
    alert('maimai DX NET(maimaidx-eng.com) 또는 CHUNITHM-NET(chunithm-net-eng.com)에 로그인한 화면에서 눌러 주세요.')
    return
  }
  if (document.getElementById(PANEL_ID)) {
    document.getElementById(PANEL_ID).remove()
  }

  // ---- 화면 위 안내 상자
  var panel = document.createElement('div')
  panel.id = PANEL_ID
  panel.style.cssText =
    'position:fixed;z-index:2147483647;top:12px;left:50%;transform:translateX(-50%);width:min(440px,calc(100vw - 24px));' +
    'box-sizing:border-box;padding:14px 16px;border-radius:12px;background:#1f2230;color:#f2f3f5;' +
    'font:14px/1.55 system-ui,-apple-system,"Malgun Gothic",sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.35);text-align:left'
  panel.innerHTML =
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">' +
    '<strong style="font-size:15px">치유미 기록 올리기 · ' + (GAME === 'maimaidx' ? '마이마이 DX' : '츄니즘') + '</strong>' +
    '<button type="button" data-close style="all:unset;cursor:pointer;padding:0 4px;font-size:18px;color:#b5bac1">×</button></div>' +
    '<p data-status style="margin:8px 0 0;white-space:pre-line"></p>' +
    '<div data-actions style="margin-top:10px;display:none;gap:8px"></div>'
  document.body.appendChild(panel)
  panel.querySelector('[data-close]').onclick = function () {
    panel.remove()
  }
  var statusEl = panel.querySelector('[data-status]')
  var actionsEl = panel.querySelector('[data-actions]')

  function setStatus(text, isError) {
    statusEl.textContent = text
    statusEl.style.color = isError ? '#ff8a8a' : '#f2f3f5'
  }

  function button(label, onClick, primary) {
    var b = document.createElement('button')
    b.type = 'button'
    b.textContent = label
    b.style.cssText =
      'all:unset;cursor:pointer;padding:8px 14px;border-radius:8px;font-weight:700;' +
      (primary ? 'background:#5865f2;color:#fff' : 'background:#3a3d4a;color:#f2f3f5')
    b.onclick = onClick
    return b
  }

  // ---- 공통 도우미
  var parser = new DOMParser()
  var wait = function (ms) {
    return new Promise(function (r) {
      setTimeout(r, ms)
    })
  }

  // 사용자에게 그대로 보여 줄 안내(로그인 풀림·점검 등)
  class SiteError extends Error {}

  async function getDoc(path, init) {
    var res = await fetch(path, Object.assign({ credentials: 'include' }, init || {}))
    if (res.status === 503) throw new SiteError('지금 점검 중이에요. 점검이 끝난 뒤 다시 눌러 주세요.')
    var url = new URL(res.url)
    if (url.host !== HOST) throw new SiteError('로그인이 풀렸어요. 다시 로그인한 뒤 눌러 주세요.')
    if (/\/error\/?$/.test(url.pathname)) throw new SiteError('사이트에서 오류가 났어요. 잠시 후 다시 눌러 주세요.')
    var doc = parser.parseFromString(await res.text(), 'text/html')
    await wait(300) // 사이트에 부담을 주지 않게 요청 사이를 조금 띄운다.
    return doc
  }

  var fileName = function (src) {
    return String(src || '').split('/').pop().split('?')[0].split('.')[0]
  }
  var text = function (el) {
    return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''
  }
  var toInt = function (s) {
    var digits = String(s || '').replace(/[^\d]/g, '')
    return digits ? Number(digits) : null
  }

  // 「2026/11/30 21:05」(일본 시간) → ms
  function parseJstDate(s) {
    var m = /(\d{4})\/(\d{1,2})\/(\d{1,2}) (\d{1,2}):(\d{2})/.exec(s || '')
    if (!m) return null
    var pad = function (v) {
      return String(v).padStart(2, '0')
    }
    return new Date(m[1] + '-' + pad(m[2]) + '-' + pad(m[3]) + 'T' + pad(m[4]) + ':' + m[5] + ':00+09:00').valueOf()
  }

  // ---- 마이마이 DX
  var MAI_LAMPS = { fc: 'FULL COMBO', fcp: 'FULL COMBO+', fcplus: 'FULL COMBO+', ap: 'ALL PERFECT', app: 'ALL PERFECT+', applus: 'ALL PERFECT+' }
  var MAI_DAN = [null, '初段', '二段', '三段', '四段', '五段', '六段', '七段', '八段', '九段', '十段',
    '真初段', '真二段', '真三段', '真四段', '真五段', '真六段', '真七段', '真八段', '真九段', '真十段', '真皆伝', '裏皆伝']
  var MAI_CLASS = ['B5', 'B4', 'B3', 'B2', 'B1', 'A5', 'A4', 'A3', 'A2', 'A1', 'S5', 'S4', 'S3', 'S2', 'S1',
    'SS5', 'SS4', 'SS3', 'SS2', 'SS1', 'SSS5', 'SSS4', 'SSS3', 'SSS2', 'SSS1', 'LEGEND']
  var MAI_DIFF_FILES = { basic: 'basic', advanced: 'advanced', expert: 'expert', master: 'master', remaster: 'remaster' }

  function maiLamp(iconName, achievement) {
    return MAI_LAMPS[iconName] || (achievement >= 80 ? 'CLEAR' : 'FAILED')
  }

  function maiType(row) {
    if (row.id) return row.id.indexOf('sta_') >= 0 ? 'std' : 'dx'
    var icon = row.querySelector('.music_kind_icon, .playlog_music_kind_icon')
    if (!icon || !icon.src) return 'dx'
    return fileName(icon.src).indexOf('standard') >= 0 ? 'std' : 'dx'
  }

  function maiDiff(row, selector) {
    var img = row.querySelector(selector)
    var name = img ? fileName(img.src).replace('diff_', '') : ''
    return MAI_DIFF_FILES[name] || null // utage 등은 뺀다
  }

  async function scrapeMaimai() {
    setStatus('플레이어 정보를 읽는 중…')
    var pd = await getDoc('/maimai-mobile/playerData/')
    var player = { name: text(pd.querySelector('.name_block')), rating: toInt(text(pd.querySelector('.rating_block'))) }
    // 단: .../course/course_rank_10xxxx.png, 클래스: .../class/class_rank_s_00xxxx.png (뒤는 임의 문자)
    var danImg = pd.querySelector('img[src*="/course/course_rank_"]')
    var danMatch = danImg && /course_rank_(\d{2})/.exec(danImg.src)
    if (danMatch) {
      var danNo = Number(danMatch[1])
      if (danNo > 11) danNo -= 1 // 11번 이미지는 쓰지 않아 12번부터 하나씩 당긴다(Kamaitachi 임포터와 같음)
      player.dan = MAI_DAN[danNo] || null
    }
    var classImg = pd.querySelector('img[src*="/class/class_rank_"]')
    var classMatch = classImg && /class_rank_s_(\d{2})/.exec(classImg.src)
    if (classMatch) player.cls = MAI_CLASS[Number(classMatch[1])] || null
    if (!player.name) throw new SiteError('플레이어 정보를 못 읽었어요. 로그인했는지 확인하고 다시 눌러 주세요.')

    var scores = []
    var diffNames = ['BASIC', 'ADVANCED', 'EXPERT', 'MASTER', 'Re:MASTER']
    for (var i = 0; i < 5; i++) {
      setStatus('곡 기록을 읽는 중… ' + diffNames[i] + ' (' + (i + 1) + '/5)')
      var doc = await getDoc('/maimai-mobile/record/musicGenre/search/?genre=99&diff=' + i)
      var rows = doc.querySelectorAll('.w_450.m_15.p_r.f_0')
      for (var j = 0; j < rows.length; j++) {
        var row = rows[j]
        var scoreEl = row.querySelector('.music_score_block.w_112.t_r.f_l.f_12')
        if (!scoreEl) continue // 안 친 곡
        var m = /([0-9]+\.[0-9]+)/.exec(scoreEl.textContent)
        if (!m) continue
        var achievement = parseFloat(m[1])
        var diff = maiDiff(row, '.h_20.f_l')
        if (!diff) continue
        // 아이콘(랭크·FC/AP·싱크) 순서가 바뀌어도 되게 FC/AP 아이콘을 이름으로 찾는다.
        var lampName = ''
        row.querySelectorAll('.h_30.f_r').forEach(function (icon) {
          var name = fileName(icon.src).replace('music_icon_', '')
          if (MAI_LAMPS[name] && !lampName) lampName = name
        })
        scores.push({
          title: text(row.querySelector('.music_name_block')),
          type: maiType(row),
          diff: diff,
          score: achievement,
          lamp: maiLamp(lampName, achievement),
        })
      }
    }

    setStatus('최근 기록을 읽는 중…')
    var recent = []
    var rd = await getDoc('/maimai-mobile/record/')
    var plays = rd.querySelectorAll('.p_10.t_l.f_0.v_b')
    for (var k = 0; k < plays.length; k++) {
      var p = plays[k]
      var titleBlock = p.querySelector('.basic_block.m_5.m_t_17.m_r_60.p_5.p_l_10.f_13.break')
      var pdiff = maiDiff(p, '.playlog_diff.v_b')
      var achEl = p.querySelector('.playlog_achievement_txt')
      if (!titleBlock || !pdiff || !achEl) continue
      var am = /([0-9]+\.[0-9]+)/.exec(achEl.textContent)
      if (!am) continue
      var ach = parseFloat(am[1])
      var lampBlock = p.querySelector('.playlog_result_innerblock.basic_block.p_5.f_13')
      var lampImg = lampBlock && lampBlock.children[1]
      var dateEls = p.querySelectorAll('.sub_title.t_c.f_r.f_11 .v_b')
      recent.push({
        title: (titleBlock.childNodes[2] ? titleBlock.childNodes[2].textContent : titleBlock.textContent).trim(),
        type: maiType(p),
        diff: pdiff,
        score: ach,
        lamp: maiLamp(lampImg ? fileName(lampImg.src) : '', ach),
        at: parseJstDate(text(dateEls[1])),
      })
    }
    return { player: player, scores: scores, recent: recent }
  }

  // ---- 츄니즘
  var CHUNI_DIFFS = ['Basic', 'Advanced', 'Expert', 'Master', 'Ultima']
  var CHUNI_DAN = [null, 'I', 'II', 'III', 'IV', 'V', '∞']

  function chuniLamps(imgs) {
    var srcs = Array.prototype.map.call(imgs, function (i) {
      return i.src || ''
    })
    var has = function (name) {
      return srcs.some(function (s) {
        return s.indexOf(name) >= 0
      })
    }
    var lamp = has('icon_alljusticecritical') ? 'ALL JUSTICE CRITICAL' : has('icon_alljustice') ? 'ALL JUSTICE' : has('icon_fullcombo') ? 'FULL COMBO' : 'NONE'
    var clearLamp = has('icon_catastrophy') ? 'CATASTROPHY' : has('icon_absolute') ? 'ABSOLUTE' : has('icon_brave') ? 'BRAVE'
      : has('icon_hard') ? 'HARD' : has('icon_clear') || has('icon_course_clear') ? 'CLEAR' : 'FAILED'
    return { lamp: lamp, clearLamp: clearLamp }
  }

  function chuniDiffFromClass(box) {
    var m = /bg_(basic|advanced|expert|master|ultima)/.exec(box.className || '')
    return m ? m[1] : null
  }

  // 레이팅 숫자는 이미지(rating_<색>_<두 자리 숫자>.png, 소수점은 rating_<색>_comma.png)로 나온다.
  function chuniRatingFromImages(doc) {
    var imgs = doc.querySelectorAll('.player_rating_num_block img')
    var out = ''
    for (var i = 0; i < imgs.length; i++) {
      var m = /rating_[a-z]+_(\d{2}|comma)\.png/.exec(imgs[i].src || '')
      if (!m) return null
      out += m[1] === 'comma' ? '.' : String(Number(m[1]))
    }
    var n = parseFloat(out)
    return out && Number.isFinite(n) ? n : null
  }

  function chuniToken(doc) {
    var input = doc.querySelector('input[name=token]')
    if (input && input.value) return input.value
    var c = document.cookie.split(';').map(function (s) {
      return s.trim()
    }).find(function (s) {
      return s.indexOf('_t=') === 0
    })
    return c ? c.slice(3) : null
  }

  function chuniTargetRows(doc) {
    var out = []
    doc.querySelectorAll('.musiclist_box').forEach(function (box) {
      var scoreEl = box.querySelector('.play_musicdata_highscore .text_b')
      var diff = chuniDiffFromClass(box)
      if (!scoreEl || !diff) return
      out.push({ title: text(box.querySelector('.music_title')), diff: diff, score: toInt(scoreEl.textContent) })
    })
    return out
  }

  async function scrapeChunithm() {
    setStatus('플레이어 정보를 읽는 중…')
    var pd = await getDoc('/mobile/home/playerData')
    var player = { name: text(pd.querySelector('.player_name_in')), rating: chuniRatingFromImages(pd) }
    var danImg = pd.querySelector('.player_classemblem_top img')
    if (danImg) player.dan = CHUNI_DAN[Number((fileName(danImg.src).split('_').pop()) || 0)] || null
    var emblemImg = pd.querySelector('.player_classemblem_base img')
    if (emblemImg) player.cls = CHUNI_DAN[Number((fileName(emblemImg.src).split('_').pop()) || 0)] || null
    player.playCount = toInt(text(pd.querySelector('.user_data_play_count .user_data_text')))
    if (!player.name) throw new SiteError('플레이어 정보를 못 읽었어요. 로그인했는지 확인하고 다시 눌러 주세요.')

    setStatus('레이팅 대상곡을 읽는 중…')
    var frames = { best: [], new: [] }
    try {
      frames.best = chuniTargetRows(await getDoc('/mobile/home/playerData/ratingDetailBest/'))
      frames.new = chuniTargetRows(await getDoc('/mobile/home/playerData/ratingDetailRecent/'))
    } catch (e) {
      if (!(e instanceof SiteError)) throw e
      frames = null // 대상곡을 못 읽어도 전체 기록으로 계산한다.
    }

    var genreDoc = await getDoc('/mobile/record/musicGenre/')
    var token = chuniToken(genreDoc)
    if (!token) throw new SiteError('곡 목록을 열지 못했어요. 다시 로그인한 뒤 눌러 주세요.')

    var scores = []
    for (var i = 0; i < CHUNI_DIFFS.length; i++) {
      setStatus('곡 기록을 읽는 중… ' + CHUNI_DIFFS[i].toUpperCase() + ' (' + (i + 1) + '/' + CHUNI_DIFFS.length + ')')
      var doc = await getDoc('/mobile/record/musicGenre/send' + CHUNI_DIFFS[i], {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ genre: '99', token: token }).toString(),
      })
      token = chuniToken(doc) || token // 응답마다 새 토큰이 올 수 있다.
      doc.querySelectorAll('.musiclist_box').forEach(function (box) {
        var scoreEl = box.querySelector('.play_musicdata_highscore .text_b')
        if (!scoreEl) return // 안 친 곡
        var lamps = chuniLamps(box.querySelectorAll('.play_musicdata_icon img'))
        scores.push({
          title: text(box.querySelector('.music_title')),
          type: 'std',
          diff: chuniDiffFromClass(box) || CHUNI_DIFFS[i].toLowerCase(),
          score: toInt(scoreEl.textContent),
          lamp: lamps.lamp,
          clearLamp: lamps.clearLamp,
        })
      })
    }

    setStatus('최근 기록을 읽는 중…')
    var recent = []
    var rd = await getDoc('/mobile/record/playlog')
    rd.querySelectorAll('.frame02.w400').forEach(function (row) {
      var diffImg = row.querySelector('.play_track_result img')
      var dm = diffImg && /musiclevel_([a-z]+)/.exec(diffImg.src || '')
      var diff = dm ? (dm[1] === 'ultimate' ? 'ultima' : dm[1]) : null
      if (!diff || ['basic', 'advanced', 'expert', 'master', 'ultima'].indexOf(diff) < 0) return // WORLD'S END는 뺀다
      var lamps = chuniLamps(row.querySelectorAll('.play_musicdata_icon img'))
      recent.push({
        title: text(row.querySelector('.play_musicdata_title')),
        type: 'std',
        diff: diff,
        score: toInt(text(row.querySelector('.play_musicdata_score_text'))),
        lamp: lamps.lamp,
        clearLamp: lamps.clearLamp,
        at: parseJstDate(text(row.querySelector('.play_datalist_date'))),
      })
    })
    return { player: player, scores: scores, recent: recent, frames: frames }
  }

  // ---- 업로드 창으로 넘기기
  var payload = null
  var uploadWindow = null

  window.addEventListener('message', function (event) {
    if (event.origin !== SITE || !event.data || typeof event.data !== 'object') return
    if (event.data.type === 'chiyumi-rhythm-ready' && payload && uploadWindow) {
      uploadWindow.postMessage({ type: 'chiyumi-rhythm-data', payload: payload }, SITE)
    }
    if (event.data.type === 'chiyumi-rhythm-done') {
      setStatus(event.data.ok ? '치유미에 저장했어요! 디스코드에서 /전적검색으로 확인해 보세요.' : '저장하지 못했어요. 업로드 창의 안내를 확인해 주세요.', !event.data.ok)
    }
  })

  function openUpload() {
    uploadWindow = window.open(UPLOAD_URL, 'chiyumi-rhythm-upload', 'width=480,height=760')
    if (!uploadWindow) {
      setStatus('팝업이 막혔어요. 주소창의 팝업 차단을 풀고 다시 「치유미로 보내기」를 눌러 주세요.', true)
      return
    }
    setStatus('업로드 창에서 디스코드 계정을 확인하고 「저장」을 눌러 주세요.')
  }

  async function run() {
    try {
      var data = GAME === 'maimaidx' ? await scrapeMaimai() : await scrapeChunithm()
      payload = Object.assign({ v: 1, game: GAME, region: 'intl' }, data)
      setStatus(
        '다 읽었어요.\n플레이어: ' + data.player.name +
          (data.player.rating != null ? ' · 레이팅 ' + data.player.rating : '') +
          '\n기록한 보면 ' + data.scores.length + '개 · 최근 기록 ' + data.recent.length + '개',
      )
      actionsEl.style.display = 'flex'
      actionsEl.appendChild(button('치유미로 보내기', openUpload, true))
    } catch (e) {
      setStatus(e instanceof SiteError ? e.message : '기록을 읽다가 문제가 생겼어요. 잠시 후 다시 눌러 주세요.', true)
      if (!(e instanceof SiteError)) console.error('[치유미 기록 올리기]', e)
    }
  }

  run()
})()
