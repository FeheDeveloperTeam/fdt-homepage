# FDT Homepage 프로젝트 가이드

이 문서는 새 작업 세션에서 저장소의 구조와 결합 지점을 빠르게 파악하기 위한 기준 문서입니다. 코드 구조가 바뀌면 관련 절을 함께 갱신합니다.

## 1. 프로젝트 한눈에 보기

이 저장소는 `www.fehe.dev`에서 제공하는 여러 화면을 하나의 Vite/React SPA로 묶고, 필요한 백엔드 기능을 같은 저장소의 Node.js 핸들러로 제공합니다.

라이선스: 공개 저장소이지만 오픈 소스가 아닙니다. 루트 `LICENSE`(한국어·영어, All rights reserved — 복제·수정·배포·상업적 이용·AI 학습 금지, GitHub 열람·포크와 이용자가 메이커로 만든 결과물 사용만 허용)와 `package.json`의 `"license": "UNLICENSED"`를 따릅니다. 제3자 패키지·글꼴(갈무리 OFL 등)은 각자의 라이선스를 따르므로, 새 글꼴·그림을 넣을 때 그 라이선스 파일을 함께 둡니다.

| 영역 | 역할 | 진입 코드 |
| --- | --- | --- |
| FDT 메인 | 팀·서비스·프로젝트·문의 소개 | `src/App.jsx`, `src/pages/`, `src/components/` |
| Fehe | 개인 소개, YouTube, 상태, 숨김·미리보기 화면 | `src/member/fehe/FeheApp.jsx` |
| Yukiha | 외부 자기소개 사이트(`https://yukiha.hatsuki7777.chatgpt.site/`)로 연결. 예전 페이지 파일은 라우트에서 끊긴 채 보관 | `src/externalLinks.js` (보관: `src/member/yukiha/`) |
| Chiyumi | Discord 봇 소개, 관리자 도구, 길드 설정 | `src/DiscordBot/Chiyumi/ChiyumiApp.jsx` |
| 네트워크 테스트 | IP, 왕복 지연, 다운로드 처리량 진단 | `src/utility/NetworkTest/NetworkTestApp.jsx` |
| 수능 카운트다운 | 한국 시간 기준 수능 D-day, 앞으로 10년·원하는 학년도의 수능 날짜, 시험 당일 시간표 | `src/utility/Suneung/SuneungApp.jsx` |
| 방송 일정표 메이커 | 스트리머용 주간 방송 일정표를 21가지 카테고리·64가지 무료 템플릿(사계절·이슬 숲·바다 자연 테마, 축구·야구·농구 스포츠 테마, 로블록스 라이벌 방송용 테마 포함, 모두 자캐 자리 있음)으로 만들어 PNG로 저장, 로그인 없이 체험 가능·저장은 체험 7일에 1번/Discord 로그인 7일에 5번(이용권 없으면 귀퉁이에 작은 fehe.dev 표시), 이용권으로만 여는 포토샵식 프리미엄 편집기, 운영자 이용권 선물·선물 코드 화면 | `src/utility/StreamSchedule/StreamScheduleApp.jsx` |
| Minecraft 위키 | Java 문서, Bedrock 준비 페이지 | `src/wiki/Minecraft/MinecraftWikiApp.jsx` |
| API | 인증, 관리자, 길드, 네트워크 진단 | `api/` |
| 로컬·독립 서버 | API 핸들러 연결, Vite 미들웨어 또는 `dist` 제공 | `server/index.js` |

`src/main.jsx`가 `HelmetProvider`와 `BrowserRouter`를 만들고 `src/App.jsx`를 렌더링합니다. 큰 서브앱은 `lazy`/`Suspense`로 분할되며, Vercel Analytics와 Speed Insights는 앱 루트에서 수집됩니다. `App.jsx`의 `ScrollToTop`은 링크·`navigate`로 경로가 바뀌면 맨 위로 올리고(예: 방송 일정표 바닥글 → 개인정보 처리방침), 뒤로/앞으로 가기(POP)와 `#앵커`가 있는 주소는 건드리지 않습니다.

## 2. 실행과 검증

Node.js 버전은 `package.json` 기준 22.x입니다.

```bash
npm install
npm run dev
```

기본 주소는 `http://localhost:3000`입니다. `npm run dev`는 Node의 `--env-file-if-exists=.env`로 환경 변수를 읽고 Express를 실행합니다. 개발 모드에서는 Express가 `/api`를 먼저 처리하고 Vite를 미들웨어로 연결합니다.

개발 서버는 이 컴퓨터(`127.0.0.1`)에서만 열립니다. 모든 네트워크(`0.0.0.0`)에 열면 외부에서 Vite 개발 서버 취약점으로 이 PC의 명령을 실행하는 공격이 실제로 들어오기 때문에, 개발 모드는 `127.0.0.1`에 묶고 Vite는 취약점이 고쳐진 8.3.8 이상을 씁니다. 같은 와이파이의 휴대폰 등으로 꼭 봐야 할 때만 `HOST=0.0.0.0`을 직접 주고, 확인이 끝나면 바로 끕니다. 개발 서버를 백그라운드로 켰다면 끌 때 `node server/index.js` 자식 프로세스까지 함께 꺼졌는지 3000번 포트로 확인합니다. 커밋 전에는 `git diff index.html`로 모르는 외부 스크립트가 끼어 있지 않은지 봅니다.

변경 후 기본 검증은 다음 두 명령입니다.

```bash
npm run lint
npm run build
```

별도의 테스트 스크립트는 현재 없습니다. 프로덕션 방식의 로컬 확인은 빌드 후 `npm start`를 사용합니다.

## 3. 프런트엔드 라우트

### FDT 메인과 멤버

| 경로 | 화면 |
| --- | --- |
| `/` | FDT 홈 |
| `/about` | 팀 소개 |
| `/services` | 서비스·기술 소개 |
| `/projects` | 전체 프로젝트 |
| `/projects/:category` | 카테고리별 프로젝트 |
| `/contact` | 문의 |
| `/status` | fehe.dev 주요 경로 응답 시간 실시간 확인 |
| `/privacy` | 사이트 전체 개인정보 처리방침(접속 기록·방문 통계·브라우저 저장소·Google AdSense 광고 쿠키 안내). FDT 푸터와 수능 타이머 푸터에서 링크 |
| `/member/yukiha` | 유키하 외부 자기소개 사이트로 임시 이동(하위 경로 포함, 배포 307·로컬 302) |
| `/member/fehe` | Fehe 홈 |
| `/member/fehe/youtube` | YouTube 콘텐츠 |
| `/member/fehe/secret` | 숨김 페이지 |
| `/member/fehe/status` | 외부 서비스 상태 확인 |
| `/member/fehe/live-preview` | 라이브 UI 미리보기 |
| `/fehe/*` | 같은 하위 경로의 `/member/fehe/*`로 리다이렉트하는 구형 URL |

`/status`는 `src/pages/Status/`가 담당합니다. `statusMonitor.js`의 `TARGETS`에 정의한 세 경로(문서 `/`, 정적 파일 `/robots.txt`, API `/api/network-test?type=ping`)를 5초마다 요청해 응답 시간과 성공 여부를 최근 36개까지 모읍니다. 세 경로는 배포 상 서로 다른 계층(렌더 함수 · 정적 전송 · Node 핸들러)을 지나므로 어디가 느린지 구분할 수 있습니다. 측정은 방문자 브라우저에서 이뤄져 회선 상태가 함께 반영되며, 서버 측 가동률 통계가 아니라는 점을 화면에도 밝혀 둡니다. 탭이 가려지거나 사용자가 자동 확인을 끄면 요청을 멈춥니다.

유키하 자기소개는 유키하가 직접 운영하는 외부 사이트 `https://yukiha.hatsuki7777.chatgpt.site/`로 옮겼습니다. 주소는 `src/externalLinks.js`의 `YUKIHA_PROFILE_URL` 한 곳에 두고, 팀 소개(`/about`)의 「자기소개 보러가기」는 이 주소를 새 탭으로 엽니다. 카드 아래 링크는 `About.jsx` `MEMBERS`의 `links` 배열(`{ label, url }`) 순서대로 붙고, `http(s)://`로 시작하는 주소는 `<a target="_blank" rel="noopener noreferrer">`, 사이트 안 경로는 `Link`로 그립니다. 유키하 카드에는 자기소개 아래에 유키하가 만든 게임 팬 허브 「나츠미 클라우드 보러가기」(`NATSUMI_CLOUD_URL`, `https://natsumi-cloud-1071d1c7.base44.app/`)가 하나 더 붙습니다. 예전 주소 `/member/yukiha`(하위 경로 포함)는 배포에서 `vercel.json`의 `redirects`(`permanent: false` → 307)가, 로컬·독립 실행에서는 `server/index.js`가 302로 같은 주소에 보내고, 사이트 안에서 클라이언트 이동으로 들어온 경우는 `App.jsx`의 `ExternalRedirect`가 `location.replace`로 넘깁니다. 주소를 바꿀 때는 `src/externalLinks.js`와 `vercel.json` 두 곳을 함께 고칩니다(JSON이라 상수를 가져올 수 없음). 영구 이동(308)이 아니라 임시 이동이라 브라우저가 기억하지 않아, 나중에 주소를 바꾸거나 되돌려도 바로 반영됩니다.

예전 페이지 파일(`src/member/yukiha/` — `YukihaApp.jsx` 셸과 GitHub README를 옮긴 `YukihaPage.jsx`)은 지우지 않고 보관하지만 라우트에서 끊겨 빌드에 포함되지 않습니다. `src/seoData.js`의 `'/member/yukiha'` 항목도 보관 파일이 참조하므로 남겨 둡니다. 다시 살리려면 `App.jsx`에 `lazy(() => import('./member/yukiha/YukihaApp'))` 라우트를 되돌리고 `ExternalRedirect` 라우트, `vercel.json`의 `redirects`, `server/index.js`의 이동 처리를 지웁니다. 사이트맵에는 원래부터 넣지 않았습니다.

### Chiyumi

기준 경로는 `/DiscordBot/Chiyumi`입니다.

| 하위 경로 | 화면 |
| --- | --- |
| `/` | 봇 소개·로그인 |
| `/servers` | 사용자가 관리할 수 있고 봇이 참가한 서버 목록 |
| `/servers/:guildId` | 서버 개요. 사람·봇 수는 받아 온 멤버(최대 1,000명)만 센 값이라, 전체 멤버 수보다 적으면 「앞 N명 중 사람 · 봇」으로 밝힌다 |
| `/servers/:guildId/log` | 로그 설정. 항목을 메시지·음성채널·검열·경고·레이드로 묶고, 한 줄에 「이름 · 보낼 채널 · 켜기」를 둔다(꺼진 항목은 「꺼져 있어요」). 레이드 공지 두 항목은 로그 채널이 아니라 공지 채널(`announceChannelId`)을 쓴다 |
| `/servers/:guildId/welcome` | 입장·퇴장 채널·메시지·표시 항목. 맨 위 배너(`CardPromo`)가 지금 카드 상태(실제로 나가는 알림만 셈)·테마·이용권을 보여 주고 「입퇴장 카드 꾸미기」로 보낸다 |
| `/servers/:guildId/welcome-card` | 입퇴장 카드 꾸미기(`GuildWelcomeCardPage`, 사이드바 「💎 유료 기능」 묶음). 1 카드로 보내기(입장·퇴장 켜기, 알림이 꺼졌거나 채널이 없으면 경고) → 2 테마 고르기(「기본 테마」·「🎞️ GIF 템플릿」 두 묶음 타일, 기본 테마 4가지 무료·GIF 템플릿 6가지 💎 유료(치유미 전용 고양이 별자리·냥이 풍선은 「💎 치유미 전용」 표시, `cardThemes.js`의 `signature`), 이용권 없으면 🔒·누르면 흔들림과 WELCOME-003·신청 버튼) → 3 카드 문구, 오른쪽에 따라오는 미리보기(`components/WelcomeCardPreview`, 테마 색은 `cardThemes.js`가 봇 THEMES와 같게 유지, GIF 템플릿은 `CardEffect`가 CSS로 꽃잎·눈·색종이·별·고양이 별자리(SVG 선이 그려짐)·고양이 풍선을 움직이고, 미리보기 프로필에 봇과 같은 모양의 고양이 귀(SVG, 가끔 까딱)·둘레를 도는 반짝이를 붙여 비슷하게 보여 줌 — 실제 GIF는 봇이 그림). 이용권 신청 링크는 `src/DiscordBot/Chiyumi/premiumApply.js`의 치유미 서포트 디스코드 서버(봇 `premium.js` `PREMIUM_APPLY_URL`과 같은 주소)이고 봇 프로필 화면도 같은 링크를 쓴다. 애니메이션은 `prefers-reduced-motion`이면 끈다 |
| `/servers/:guildId/ticket` | 티켓 설정 |
| `/servers/:guildId/warn` | 경고 설정·조회. 자동 조치는 봇이 실행하는 값(`none`·`mute`·`kick`·`ban`, 봇 `WARN_ACTION_LABEL`과 같은 이름)만 고르는 선택 칸이고, 뮤트 기간은 화면에서 분으로 받아 봇이 읽는 밀리초로 바꿔 저장한다(예전에 분 그대로 저장된 값은 「다시 저장」 안내). 여기서 준 경고는 횟수만 늘고 자동 조치는 디스코드 `/경고`로 줄 때만 실행된다고 화면에 밝힌다 |
| `/servers/:guildId/moderation` | 차단·추방 |
| `/servers/:guildId/censor` | 스팸·레이드 방어 |
| `/servers/:guildId/wordchain` | 끝말잇기 설정 |
| `/servers/:guildId/streamalert` | 방송 알림 설정(유튜브 라이브·업로드, 치지직, SOOP). 설명 문구는 「SOOP」으로 쓰고 플랫폼 선택 칸만 「숲(SOOP)」으로 둔다 |
| `/servers/:guildId/profile` | 유료: 이 서버에서만 보이는 치유미 이름·프로필 사진·배너·소개글 꾸미기(`GuildProfilePage`). 이용권이 없으면 안내만 보이고 입력이 잠긴다. 항목마다 「기본 치유미로」(null → 기본 치유미 값)와 별도로 「아예 빼기」가 있다: 소개글은 한글 채움 문자(U+3164) 한 글자, 프로필 사진은 투명 PNG(128×128), 배너는 고른 색 한 가지 PNG(600×240)로 서버가 만들어 넣고 시트에 `[비움]`·`[단색 #rrggbb]`로 적는다(디스코드는 이름 빈칸을 기본 이름으로 되돌려서 이름 빼기는 없음). 「기본으로 모두 되돌리기」·해지·만료는 실제로 바뀐 항목만 null로 보낸다(사진·배너는 디스코드가 `AVATAR_RATE_LIMIT`으로 변경 횟수를 제한해서, 안 바꾼 항목까지 보내면 전체가 실패할 수 있음). 서버 설정 화면(`GuildLayout`) 사이드바는 「서버 설정」과 「💎 유료 기능」(봇 프로필 꾸미기·입퇴장 카드 꾸미기) 두 묶음이고, 브라우저 탭 제목을 「서버이름 · 메뉴 | Chiyumi」로 바꾼다. 봇 `/봇프로필` 명령의 버튼이 이 화면으로 온다 |
| `/admin` | 관리자 통계 |
| `/admin/restrict`, `/admin/unrestrict`, `/admin/check` | 이용 제한 관리. 제한된 유저는 AI 대화만이 아니라 치유미의 모든 기능(명령어·버튼·AI 대화)을 못 쓰고, 입력한 사유가 그 유저에게 그대로 보인다 |
| `/admin/admins` | 웹 관리자 관리 |
| `/admin/sheets` | 허용된 Google Sheet 조회(`api/admin/sheet.js`의 `ALLOWED_SHEETS`와 화면 `SHEETS`를 같이 고친다. 봇 백업 탭 + 키우기·이용제한·약관동의 + 유료이용권·봇프로필) |
| `/admin/coins/check`, `/admin/coins/adjust` | 코인 조회·조정 |
| `/admin/premium` | 사이드바 「💎 유료 이용권」 묶음의 하위 메뉴 3개(`pages/AdminPremiumPage/`, 공용 값·훅 `premiumAdmin.js`, 양식·목록 `PremiumParts.jsx`): **유료 대시보드**(`/admin/premium`, 상품별 이용 중·영구·기간제·곧 끝남(7일 이내)·만료 카드, 「⚡ 한 번에 주기」 — 서버 하나에 여러 상품을 같은 기간으로 차례로 줌(이미 영구인 상품에 기간제를 고르면 건너뜀, 중간에 실패하면 거기서 멈추고 준 것·못 준 것을 알림), 곧 끝나는 이용권과 지금 이용 중 목록), **봇 프로필 꾸미기**(`/admin/premium/bot-profile`)·**입퇴장 카드 테마**(`/admin/premium/welcome-card`)(상품 하나 고정 주기 양식 — 영구인 서버에 기간제를 주면 경고 후 그대로 바꿈 — + 이용 중·곧 끝남·만료·전체 필터 목록, `?guild=서버ID`로 서버 미리 선택). 새 유료 상품은 `premiumAdmin.js` `PRODUCT_PAGES`·`AdminLayout` 메뉴·`ChiyumiApp` 라우트에 함께 추가한다. 상품 「봇 프로필 꾸미기」(`봇프로필`) · 「입퇴장 카드 테마」(`입퇴장카드`): 치유미가 있는 서버를 골라 **기간제**(1·3·6·12개월 또는 만료일 직접) 또는 **영구**로 주고, 목록에서 +1개월·영구로·해지. 이용 중인 기간제에 기간을 더하면 남은 기간 뒤로 이어 붙인다. 해지는 만료일을 어제로 바꾸고, 봇프로필이면 적용 중인 커스텀 프로필을 바로 되돌린다(입퇴장카드는 되돌릴 것 없이 봇이 크림 테마로 그림). API는 함수 수 제한 때문에 `/api/admin/coins?resource=premium`(`api/_lib/adminPremium.js`) |
| `/admin/premium/stream-schedule` | 「💎 유료 이용권」 묶음의 **방송 일정표 편집기**(`pages/AdminPremiumPage/AdminSchedulePassPage.jsx`). 서버가 아니라 Discord 사용자 ID 단위 이용권이라 `PRODUCT_PAGES`와 따로 둔다. 사용자 ID·기간제(1·3·6·12개월 또는 만료일 직접)/영구·메모로 주고, 이용 중·곧 끝남·만료·전체 필터 목록에서 +1개월·영구로·해지. 이용 중인 기간제에 더하면 남은 기간 뒤로 이어 붙이고, 해지는 만료일을 어제로 바꾼다. 선물 알림·선물 코드는 메이커 쪽 운영자 화면 `/utility/stream-schedule/admin`에서 다룬다. API는 `/api/admin/coins?resource=schedule-pass`(`api/_lib/schedulePass.js`) |
| `/terms`, `/privacy`, `/errors` | 약관, 개인정보 처리방침, 오류 코드 안내 |
| `/terms/en`, `/privacy/en` | 약관·개인정보 처리방침 영어판(`TermsPageEn.jsx`, `PrivacyPageEn.jsx`). Riot 심사 등 해외 검토용 번역이며 내용이 다르면 한국어판이 우선한다고 밝힌다. 두 언어판 위쪽의 `DocLangSwitch`로 서로 오가고, 한국어판을 고치면 영어판도 같은 내용·날짜로 함께 고친다 |
| `/valorant` | 발로란트 전적검색 시연(Riot VALORANT Production 키 심사용, 영어 위주). 심사 담당자는 디스코드에 들어올 수 없어 봇 메시지(`Chiyumi/src/utils/valorantStats.js`·`statsUi.js`)를 같은 문구·배치로 다시 그리고, 승인 후 바꿀 RSO 계정 연결 흐름을 설명한다. 예시 이름은 가상. 봇 화면이 바뀌면 함께 고친다 |

서버 대시보드(`GuildLayout`)는 사이드바·메뉴·목록·안내 문구에 관리자 대시보드와 같은 `admin-` 클래스를 빌려 씁니다. 그 스타일은 관리자 쪽 파일(`AdminLayout.css`, `AdminManagePage.css`, `components/AdminCharts/AdminCharts.css`)에 들어 있고 두 레이아웃 모두 지연 로딩되므로, `GuildLayout.jsx`와 `ServersPage.jsx`가 필요한 파일을 **직접 import**합니다(관리자 쪽 파일은 수정하지 않고 읽기만 함). 이걸 빠뜨리면 관리자 화면을 먼저 열지 않고 내 서버로 바로 들어왔을 때 사이드바 없이 메뉴가 한 줄로 붙어 나오는 등 화면이 깨집니다. 서버 대시보드 전용 모바일 보정은 `GuildLayout.css`의 `.guild-shell`에만 둡니다. 섹션 제목·설명 스타일(`.guild-section` 등)이 든 `GuildSettings.css`는 `GuildLayout`이 항상 불러온다(이 파일을 직접 안 부르는 화면을 바로 열면 제목이 깨졌음). 좁은 화면에서 본문이 내용 폭만큼 넓어져 오른쪽이 잘리지 않도록 `AdminLayout.css` 모바일 규칙과 `.admin-shell.guild-shell`에 `align-items: stretch`를 둔다(빌드하면 `AdminLayout.css`가 따로 나뉘어 나중에 불릴 수 있어 같은 우선순위로는 덮어써짐). 페이지 설명(`.admin-page-desc`)·폼·목록 폭은 700px로 맞추고, 폼은 `auto-fill`이라 한 칸짜리 입력이 끝까지 늘어나지 않는다.

관리자 화면은 애플리케이션 권한 검사와 별도로 배포 환경의 국가 헤더가 존재할 때 한국(`KR`) 이외의 요청을 차단합니다.

### 유틸리티와 위키

| 경로 | 화면 |
| --- | --- |
| `/utility/network-test` | 네트워크 진단 |
| `/utility/suneung` | 수능 카운트다운 (`?year=<학년도>`로 볼 수능 지정, 없으면 가장 가까운 수능) |
| `/utility/stream-schedule` | 방송 일정표 메이커 |
| `/utility/stream-schedule/editor` | 방송 일정표 프리미엄 편집기(지연 로딩, 체험 없음 — 이용권이 있는 로그인 계정만 열림) |
| `/utility/stream-schedule/admin` | 방송 일정표 운영자 화면(지연 로딩, `noindex`·sitemap 제외, `isAdmin` 계정만 — 이용권 선물·관리, 선물 코드 만들기·중지) |
| `/wiki/minecraft` | 위키 홈 |
| `/wiki/minecraft/java` | Java 문서 목록 |
| `/wiki/minecraft/java/:slug` | Java 문서 상세 |
| `/wiki/minecraft/bedrock` | Bedrock 준비 페이지 |

수능 카운트다운은 `src/utility/Suneung/`이 담당하는 분리 페이지(자체 Header/Footer, `.suneung-app` 스코프)이며 백엔드 없이 브라우저에서만 계산합니다.

- 날짜 데이터와 계산은 `suneungDates.js` 한 곳에 있습니다. `CONFIRMED`는 교육부가 발표한 시행일(키는 학년도, 시험은 그 전해 11월)과 성적 통지일·시간표·비고이고, 없는 학년도는 `estimateExamDate`가 「11월 13~19일 사이 목요일」 규칙(2016년 시행부터 처음 계획된 시행일이 모두 이 범위)으로 계산해 「예상」으로 표시합니다. 새 학년도 시행일이 발표되면 `CONFIRMED`에 한 줄을 추가합니다. 2026-11-18 기준 확정은 2027학년도(2026-11-19, 성적 12-11)와 2028학년도(2027-11-18, 성적 12-10, 첫 통합형)이고, 교시별 시간표는 2027학년도만 발표돼 있습니다.
- 모든 시각은 기기 시간대와 관계없이 KST(UTC+9 고정)로 계산합니다. 카운트다운 기준은 1교시 시작 08:40, 시험 당일은 마지막 교시 종료 17:45까지 진행 중으로 보고 지금 교시를 강조합니다. 종료 후에도 그날 자정까지는 「수고하셨습니다」를 기본 화면으로 둡니다.
- `useKstClock.js`의 `useClockOffset`이 `/robots.txt`에 HEAD 요청을 보내 응답 `Date` 헤더로 기기 시계 오차를 재고, 1.5초를 넘으면 그만큼 보정합니다. 실패하면 기기 시계를 씁니다.
- 화면 순서: 페이지 제목(h1 「수능 D-Day 타이머」) → 카운트다운 수험표 + 오른쪽 패널(`SidePanel`: 숫자로 보는 남은 시간·도구) → 수능 실전 타이머 → 공부 백색소음 → 시험 당일 시간표 | 10년 목록 → 수능 응원 문구 → 더 먼 수능 찾기 | 자주 묻는 질문 → 날짜 기준 안내. 1100px 이상에서는 `|`로 표시한 두 부분이 좌우 두 칸(5:7)으로, 수험표와 오른쪽 패널이 나란히 놓입니다(본문 최대 1200px). 그보다 좁으면 위아래로 쌓입니다.
- 숫자로 보는 남은 시간(`SidePanel`): 위쪽은 매초 바뀌는 실시간 카운터(남은 시간·분·초, 라벨 왼쪽·숫자 오른쪽의 한 줄씩이라 자릿수가 많아도 크게 보임), 아래쪽은 남은 날·주말·평일 세 칸입니다. 숫자가 바뀌면 카운트다운 칸과 같은 `components/RollingNumber`로 바뀐 자리만 굴러 내려오고, 0에서 올라가는 효과는 크게 바뀔 때(처음 보일 때·다른 학년도를 고를 때)만 씁니다(`useCountUp`의 `minJump`). 1씩 바뀌는 작은 변화는 같은 렌더에서 바로 반영해 굴림 숫자가 다시 마운트되지 않게 하고(그래서 남은 초는 끝자리만 굴러감), 올라가는 도중 실시간 값이 바뀌면 애니메이션을 끊지 않고 새 값으로 이어 갑니다. 같은 줄 칸은 가장 긴 숫자에 맞춰 크기를 같게 합니다(`--chars`).
- 시계와 선택 상태: `SuneungApp`이 1초 시계(`useKstClock.js`)를 한 번만 돌려 `suneungState.js`의 `ClockContext`로 내려 주고, 페이지와 푸터가 `useSelectedExam(now)`로 같은 수능(주소의 `?year=`)을 고릅니다. 헤더와 OMR 장식은 `memo`라 매초 다시 그리지 않습니다.
- 따라오는 헤더·푸터: 둘 다 `position: sticky`입니다. 서브앱 루트는 가로 넘침을 `overflow-x: clip`으로 막습니다 — `hidden`으로 바꾸면 루트가 스크롤 컨테이너가 되어 sticky가 화면에 붙지 않습니다. 푸터(`components/Footer/`)는 760px보다 넓으면 실시간 「○○학년도 수능 D-1 21:32:41」 + 저작권 바, 760px 이하에서는 앱 같은 하단 탭 바(D-Day·실전·소리·시간표·날짜·응원, `IntersectionObserver`로 지금 보는 섹션 표시, 안전 영역 여백 포함)가 되고 저작권 줄은 문서 끝 흐름으로 내려갑니다. 백색소음이 나는 동안 넓은 화면 푸터에는 「백색소음 n개 재생 중」과 정지 버튼, 탭 바의 소리 탭에는 작은 점이 보입니다.
- 모바일 전용 화면(760px 이하): 헤더는 아래로 스크롤하면 숨고 위로 올리면 나타남, 오른쪽 패널 도구는 2×2 큰 버튼, 실전 타이머 영역은 옆으로 넘기는 칩과 손가락 크기 버튼, 응원 문구 30개는 옆으로 넘기는 카드(접기 버튼 없음), 배경화면 만들기는 아래에서 올라오는 시트(600px 이하).
- 로고: OMR 답안지 마킹 칸이 시계처럼 4분의 3까지 찬 모양(`components/Logo/Logo.jsx`, 같은 그림의 `public/suneung-icon.svg`). 서브앱에 들어오면 `SuneungApp`이 탭 아이콘 링크의 `href`와 `type`(`image/svg+xml`)을 함께 바꾸고 나갈 때 되돌립니다. 공유 이미지는 `public/og-suneung.png`(1200×630, 연도 없음)이고 `SEO_DATA`의 이 경로 항목에 연결돼 있습니다.
- 수능 실전 타이머(`components/PracticeTimer/`, `#practice`): 칠판 모양. 영역(국어 80·수학 100·영어 70·한국사 30·탐구 한 과목 30·제2외국어/한문 40분, 직접 설정 1~300분)을 고르면 실제 시험 시간으로 카운트다운하고, 「실제 수능이라면 지금」 칸에 그 영역의 실제 시작 시각(2027학년도 시간표)에 지난 시간을 더한 벽시계 시각을 보여 줍니다. 시작·종료 10분 전·5분 전·종료 때 `bell.js`가 Web Audio로 합성한 종소리를 냅니다(음원 파일 없음, 버튼을 누른 뒤에만 소리 가능). 이 알림은 연습용이며 실제 수능 타종 규정을 뜻하지 않습니다. 칠판만 전체 화면으로 띄울 수 있습니다.
- 화면 설정(`theme.js`, `components/ThemeSettings/`): 헤더 오른쪽 팔레트 버튼에서 화면 밝기(기기 설정·밝게·어둡게)와 강조색 8가지(OMR 빨강·사인펜 파랑·칠판 초록·청록·보라·분홍·귤 주황·먹색)를 고릅니다. 값은 브라우저 `localStorage`의 `suneung-theme`에만 저장합니다. `SuneungApp`이 앱 루트에 `data-mode`와 `--accent-light`/`--accent-dark`를 붙이고, `styles/variables.css`가 모드에 맞는 쪽을 `--accent`로, `--accent-soft`/`--accent-line`은 `color-mix`로 만듭니다. 강조색은 밝은·어두운 바탕 모두 4.5:1 이상입니다. 새 색은 `ACCENTS`에 밝은/어두운 값 한 쌍으로 추가합니다. 교실 화면과 배경화면도 고른 강조색을 씁니다.
- 공부 백색소음·ASMR(`components/Ambient/`, `ambient/`, `#sound`): 기본 소음(백색·핑크·브라운 노이즈)은 원래 계산으로 만드는 소리라 `ambient/ambientEngine.js`가 브라우저에서 만들고(8초 스테레오 버퍼 반복, 두 단 저역 통과와 3.2kHz high-shelf -9dB로 「치지직」 성분 제거), 빗소리·파도·장작·여름밤 귀뚜라미·교실 필기 소리·선풍기 바람·시계 초침은 실제 녹음을 반복합니다. 녹음은 Freesound에 CC0(퍼블릭 도메인)로 공개된 것만 쓰고(유튜브 등 저작권이 있는 음원은 쓰지 않음), 출처는 `ambient/sounds.js`의 `credit`과 화면의 「소리 출처」에 있습니다. 파일은 `public/sounds/*.mp3`(96kbps 스테레오)로, 원본에서 갑자기 튀는 소리가 가장 적은 구간을 골라 2초 더 길게 잘라 두고 2-pass loudnorm(선형)으로 -20 LUFS에 맞췄습니다(11kHz 위는 깎고, 원본이 작아 크게 키운 장작·교실·시계는 afftdn으로 바탕 잡음을 줄임). 구간마다 크기 차이가 큰 녹음(예: 조용하다가 갑자기 커지는 교실 녹음)은 반복용으로 맞지 않아 고르지 않습니다. 브라우저는 처음 켤 때만 내려받아 끝 2초를 처음과 equal-power로 겹쳐 이음매 없이 반복하고, 매번 다른 위치부터 시작합니다. 시계는 겹치면 똑딱이 두 번 들려서 똑딱 직전의 조용한 순간에서 잘라 두고 겹치지 않습니다(`fade: 0`). 여러 소리를 함께 틀고 소리마다·전체 크기를 따로 맞추며(소리 50·전체 70 기본), 켜고 끌 때 약 2초 페이드, 묶음 5개(`PRESETS`)와 끄기 타이머(25·50·80·100분, 소리가 나는 동안만 셈)가 있습니다. 내려받는 동안 카드는 「불러오는 중」으로 보입니다. 상태는 `ambient/useAmbient.js`가 `AmbientContext`로 페이지와 푸터에 나눠 주고, 크기만 `localStorage`의 `suneung-ambient`에 저장합니다(재생 여부는 저장하지 않음). 마지막 리미터 덕분에 여러 소리를 겹쳐도 찢어지지 않고, 분석기 값으로 「지금 듣는 소리」 막대를 그립니다. 서브앱을 떠나면 모두 끕니다. 녹음을 바꿀 때는 원본 라이선스(CC0)를 소리 페이지에서 확인하고, 같은 방식으로 잘라 크기를 맞춘 뒤 헤드리스 브라우저에서 분석기로 RMS를 재서 `gain`을 다른 소리와 맞춥니다.
- 교실 화면 모드(`components/ClassroomMode/`): `<dialog>`를 전체 화면으로 띄워 큰 D-Day·남은 시간·현재 시각과 12초마다 바뀌는 응원 문구를 보여 줍니다. 테마와 상관없이 어두운 바탕입니다.
- D-Day 배경화면(`components/WallpaperMaker/`): 캔버스로 휴대폰(1080×1920)·PC(1920×1080), 밝게·어둡게(처음에는 지금 화면 밝기), 응원 문구를 골라 PNG로 저장합니다. 브라우저 안에서만 그리고 서버로 보내지 않습니다. 강조색은 화면 설정에서 고른 색을 씁니다. 그림 배치는 `drawWallpaper.js`에 있습니다.
- 애니메이션: 수험표 등장·붉은 띠 그리기·빛 지나감, D-Day 숫자가 조금 큰 수에서 줄어드는 카운트다운(0을 거치지 않게), 바뀐 숫자 자리만 굴러 내려오는 칸, 진행 막대 채우기, 섹션 스크롤 등장(`useMotion.js`의 `useReveal`, `[data-reveal]`), 1640px 이상 화면 양옆의 OMR 답안지가 차례로 마킹되는 장식(`components/OmrMargins/`)이 있습니다. 모두 `prefers-reduced-motion: reduce`에서 꺼지고, 탭이 가려져 있으면 숫자는 바로 최종값을 보여 줍니다. `data-reveal`은 React가 `className`을 바꾸지 않는 요소에만 붙입니다(바꾸면 `is-revealed`가 지워짐).
- 수능 응원 문구 30개는 `components/CheerSection/cheerMessages.js`에 있습니다. 「오늘의 응원」은 한국 날짜마다 다음 문구로 넘어가고, 이전·다음 버튼과 쪽지 목록으로 고르며 복사 버튼으로 클립보드에 담습니다. 목록은 처음 9개만 펼치고 나머지는 「모두 보기」로 엽니다(30개 모두 DOM에 있어 검색에 잡힘). 특정 D-day를 가정하지 않는 문장으로 씁니다.
- 검색 노출: 노출이 많은 검색어(수능 디데이·수능 D-Day·수능 타이머·수능 카운트다운·「2027 수능」처럼 연도가 붙은 검색어·수능 시간표·수능 응원 문구)를 제목·설명·본문 제목에 자연스럽게 넣습니다. 문장은 `suneungSeo.js` 한 곳에서 만들고, `src/seoData.js`의 이 경로 항목은 getter라 서버 렌더도 요청 시점의 가장 가까운 수능 연도로 제목·설명을 씁니다(수능이 끝나면 다음 해로 자동 전환). 화면에는 연도별 질문이 들어간 FAQ(`components/Faq/`)를 「더 먼 수능 찾기」와 나란히 두고(넓은 화면에서 `.sn-grid--paired`의 subgrid로 두 칸의 제목 줄·본문 시작선을 맞춤), 같은 내용을 `FAQPage`와 `WebApplication` 구조화 데이터(JSON-LD, Helmet)로 넣습니다. 브라우저 탭 제목은 「수능 D-1 타이머 · 2027 수능 디데이」처럼 남은 날을 보여 줍니다.
- 목록은 올해부터 10년 뒤 해까지 치르는 수능이고, 「더 먼 수능 찾기」는 학년도 또는 출생연도(학년도 − 19, 제때 입학 기준)로 올해 + 100학년도까지 고를 수 있습니다. 학년은 3월에 바뀌는 것으로 계산합니다.

방송 일정표 메이커는 `src/utility/StreamSchedule/`이 담당하는 분리 페이지(자체 Header/Footer, `.schedule-app` 스코프)이고 일정·그림·작업 내용은 브라우저에만 두고, 서버는 Discord 로그인·이용권 확인·무료 저장 횟수 기록에만 씁니다. 처음 대상은 게임 스트리머라 기본 템플릿(`esports-champion`), 예시 일정, 태그(랭크·시참·대회·신작 등)는 게임 방송에 맞춰 두었고, 게임이 아닌 방송을 위해 계절·자연 테마(`season`·`forest`·`sea`)와 스포츠 테마(`soccer`·`baseball`·`basketball`)를 목록 맨 앞에 둡니다. 공유 미리보기 그림은 `public/og-stream-schedule.png`(1200×630, `src/seoData.js`에 연결)입니다. 아이콘은 `public/stream-schedule-icon.svg`(보라 바탕 달력 + 빨간 라이브 점)이고, 서브앱에 들어오면 `StreamScheduleApp`이 탭 아이콘을 이것으로 바꾸고 나갈 때 되돌립니다(수능 카운트다운과 같은 방식). `/projects`의 프로젝트 카드도 수능 카운트다운(`/suneung-icon.svg`)과 함께 이 아이콘을 씁니다(`Projects.jsx`의 `photo` + `icon: true` → `.photoIcon`, 둥근 모서리·테두리 없음).

- 화면: 왼쪽 탭(템플릿·일정·정보·꾸미기)에서 고르고 적으면 오른쪽 미리보기(`components/Stage.jsx`)에 바로 그려지고, 「PNG 저장」「2배 고화질」「이미지 복사」로 내보냅니다. 이용권이 없는 계정(무료)은 그림 귀퉁이에 작은 「방송 일정표 메이커 · https://www.fehe.dev/utility/stream-schedule」 한 줄 표시(`ScheduleImage`의 `watermark` → `Watermark`, `.st-watermark`·`.st-wm-text`, 캐릭터 반대쪽 아래 가장자리 — 두 줄로 하면 여러 템플릿의 맨 아래 채널 줄과 겹쳐서 낮은 한 줄로 둠)가 미리보기와 저장본에 함께 들어가고, 이용권·운영자 계정은 빠집니다(`Stage.jsx`: `!unlimited && !account.loading`, 계정을 불러오는 동안은 깜박이지 않게 숨김). 점검은 `?qa=<id>&wm=1`. 작업 내용은 `localStorage`의 `stream-schedule:v1`에 저장하고(용량이 넘치면 사진만 빼고 저장), 꾸미기 탭에서 JSON으로 내보내고 불러올 수 있습니다.
- 프리미엄 편집기 버튼(`MakerPage.jsx` 소개 오른쪽 `sm-premium-cta`, 소개 글 가운데 높이): 이용권이 있으면 편집기로 가고, 없으면(체험·무료) 페이지를 옮기지 않고 `PremiumModal reason="editor"` 팝업을 띄웁니다(헤더 프로필 메뉴의 「프리미엄 편집기」도 같음). 바탕은 화면 테마 `--panel`, 제목은 그라데이션 글자(`--cta-t1`·`--cta-t2`, 어두운 화면은 밝은 색) — 예전에 바탕을 어두운 색으로 고정하고 글자를 `--ink`로 둬서 밝은 화면에서 제목이 안 보였음. 보석 아이콘 타일(반짝이 두 개), 금색 「PRO」 배지, 도는 무지개 테두리(`@property --sm-cta-angle` + `conic-gradient`, `@property`는 `@scope` 밖 파일 맨 위), 지나가는 빛(`::after`), 보라·분홍 빛 번짐으로 눈에 띄게 했습니다. 움직임 줄이기 설정이면 기존 `prefers-reduced-motion` 규칙이 애니메이션을 끕니다.
- 이용권 창 꾸밈(`components/Premium.jsx` + `premium.css`): 혜택 다섯 칸(`PREMIUM_FEATURES` = 제목·설명·아이콘 path·색 두 가지)은 칸마다 그라데이션 테두리·아이콘 타일·글자색과 차례로 지나가는 빛(`--i` 시차), 홀수 개면 마지막 칸이 두 열을 차지합니다. Patreon 칸(`pm-card--patreon`)은 코랄·분홍 바탕에 도는 금·흰 테두리(`--sm-cta-angle`, `index.css` 키프레임 공유), 흰 로고 타일·반짝이, 「월 $3」 배지, 흰 화살표입니다 — Patreon 등급 가격을 바꾸면 이 배지 글자도 고칩니다. 밝은·어두운 화면 모두 `--panel` 바탕을 따릅니다.
- 로그인·저장 횟수: 메이커는 로그인 없이도 바로 쓸 수 있고(로그인 안내 화면 없음, 사용법 안내도 처음 들어오면 바로 뜸), 꾸미기는 누구나 무제한입니다. 이미지 저장(PNG·2배·이미지 복사 모두 한 번으로 셈)만 횟수가 다릅니다: 로그인 안 함(체험) 최근 7일에 1번, Discord 로그인(이용권 없음) 7일에 5번, 이용권 무제한. 「7일」은 달력 주가 아니라 저장 시각마다 7일이며, 다 쓰면 가장 오래된 저장이 7일을 넘길 때 한 번이 다시 생깁니다. 계정 표시는 헤더 오른쪽(`components/Header.jsx`의 `AccountArea`)에 모았습니다: 로그인 전 상태 버튼(「체험 · 저장 1회 남음」「체험 · 다음 저장 …」) + 「로그인」, 로그인 뒤 상태 버튼(`account.js`의 `statusLabel`: 「운영자 · 저장 무제한」「프리미엄 · …」「무료 · 저장 n회 남음」「무료 · 다음 저장 …」, 누르면 이용권 창)과 프로필 버튼(아바타·이름 → 메뉴: ID, 상태, 이용권 정보/프리미엄 이용권, 프리미엄 편집기, 로그아웃 `/api/auth/logout?next=현재 주소`). 헤더가 sticky·blur라 안쪽 fixed 창이 헤더에 갇히므로 이용권 창은 `createPortal`로 `.schedule-app` 루트에 띄웁니다. 계정 상태는 `StreamScheduleApp`이 `useAccountState()`로 한 번 불러 `AccountContext`로 내려 주고 헤더·메이커·편집기가 `useAccount()`로 함께 씁니다(`GET /api/auth/me?include=schedule`: 로그인했으면 `user.schedulePass`·`user.scheduleQuota`, 아니면 `{ user: null, scheduleQuota }`). 560px 이하에서는 상태 버튼을 숨깁니다. `Stage.jsx`는 저장 버튼 아래 안내(`sm-save-note`, 체험이면 「디스코드로 로그인」 버튼)를 두고, 이용권이 없으면 먼저 확인 창(`sm-confirm`: 체험은 다음 체험 저장 시각, 로그인은 남는 횟수)을 띄운 뒤 그림을 다 만든 다음 내려받기 직전에 `claimSave()`(`account.js`, `POST /api/auth/me?action=schedule-save`)로 한 번을 씁니다 — 그림 만들기가 실패하면 횟수가 줄지 않습니다. 다 썼으면(429) 자물쇠 아이콘과 함께 `PremiumModal reason="limit"`이 뜨고, 체험이면 「체험 저장을 이미 썼어요」 + 로그인(7일에 5번) 안내, 로그인 계정이면 다음 저장 시각과 이용권 안내를 보여 줍니다. 서버(`api/_lib/scheduleQuota.js`)는 치유미 데이터 시트 「일정표저장」 탭에 기록하고 같은 Origin에서 온 POST만 받습니다. 체험은 무작위 ID 쿠키 `ss_guest`(httpOnly, 400일, 처음 저장할 때 서버가 만듦)로 구분하고 IP는 적지 않으며, 체험 저장 요청은 IP마다 10분에 10번까지(`rateLimit`)입니다. 쿠키를 지우거나 시크릿 창을 쓰면 체험 횟수가 새로 생기고, 저장 버튼 확인은 브라우저에서 하는 것이므로 화면을 고쳐 내려받는 것까지 막지는 못한다는 점을 알고 둡니다. 개발 서버에서만 `localStorage`의 `ss-dev-account`(`{"user":{...},"pass":{...}}`, 체험은 `{"user":null}`)와 `ss-dev-saves`(저장 시각 배열)로 로그인·이용권·저장 기록을 흉내 낼 수 있습니다(배포 빌드에서는 빠짐).
- 사용법 안내: 처음 들어오면(`localStorage`의 `stream-schedule:tour-done`이 없으면) `components/Tour.jsx`가 10단계 안내(카테고리 → 크기 → 일정 → 정보 → 자캐 → 글자색 → 저장 → 프리미엄 편집기 → 다시 보기)를 띄웁니다. 안내할 자리는 `data-tour` 속성으로 찾고, 단계마다 해당 탭으로 옮겨 그 부분만 밝힙니다. 「건너뛰기」·Esc·마지막 단계에서 본 것으로 기록하고(`tourStore.js`), 위쪽 「사용법」 버튼으로 다시 볼 수 있습니다.
- 자캐(캐릭터 그림): 「정보」 탭 「자캐 · 캐릭터 그림」(`InfoPanel.jsx`의 `CharacterSection`)에 그림을 올리면 `readImageFile(..., { trim: true })`가 투명한 여백을 잘라(알파 > 12 범위) 최대 1600px로 `state.char`에 넣습니다. 상태는 `charSlot`(기본 true — 「자캐 자리 두기」/「자캐 없이」), `charSide`(left·right), `charScale`(50~200%), `charX`·`charY`(캔버스의 ±30%), `charFlip`, `charLayer`(auto·front·behind — 「정보」 탭의 자동/일정표 앞에/일정표 뒤에). `charSlot`이 켜져 있으면(그림을 아직 안 넣었어도) `ScheduleImage.jsx`가 바깥에 실제 크기 틀(`.st.st-frame`, `data-frame`=실제 크기, `data-side`=left·right·top)을 두고 화면을 나눕니다: 한쪽은 캐릭터(`CharacterLayer`), 다른 쪽은 일정 칸(`.st-panel`)이고 — 그림이 없으면 캐릭터 대신 `CharSlot`이 같은 자리·크기로 반신 실루엣과 「자캐 자리 · 투명 배경 PNG를 넣어 주세요」를 그려(밝기는 `data-tone`으로) 템플릿 목록 썸네일부터 큰 캐릭터 자리가 보입니다 — 일정 칸에는 이미 모든 글자 수로 검증된 다른 크기(`variant`, `data-size`)의 템플릿을 `k = min(칸 높이/원래 높이, 칸 너비/원래 너비)`로 맞추고 남는 쪽만 넓혀(넓히기만 하므로 글자가 넘치지 않음) 채웁니다. 일정 칸은 바탕·테두리·그림자가 없는 투명 칸이라 바깥 틀의 바탕(사진·배경 그림 포함)이 캐릭터 뒤에서 일정 뒤까지 선 없이 이어지고, 템플릿의 바탕 그림(`photo`)도 바깥에 한 번만 그립니다. `CHAR_FRAMES`는 크기마다 일정 칸에 쓸 템플릿 크기(`variant`), 캐릭터 칸 너비 범위(`colMin`~`colMax`, 스토리는 위쪽 높이 `col`), 캐릭터 기준(`char`: 위 `top`, 최대 높이 `maxH`, 일정 칸과 겹치는 `overlap`, 반신을 내리는 `floor`), 머리 위 이름(`mark`: 위치 `y`, 최대 글자 크기 `fs`)과 기본 겹침(`layer`)을 정하고, `composeFrame()`이 그림 비율(`useImageRatio`)로 실제 배치를 계산합니다 — 캐릭터를 높이 기준으로 크게 세우고, 그림이 칸보다 넓으면 찌그러뜨리지 않고 바깥 가장자리 밖으로 최대 20%(`BLEED`, 크게 키우면 34%)까지 밀어내며, 칸 너비는 그 범위 안에서 그림에 맞게 넓어집니다(가로 600~720px·정사각 340~420px·세로 4:5 321~430px, 스토리는 위쪽 640px + 아래 세로 4:5 템플릿 `stack`). 「일정표 뒤에」일 때는 `fadeMask()`가 일정 칸 쪽 가장자리(스토리는 아래)를 `mask-image`로 부드럽게 지워 선이 생기지 않습니다. 머리 위 이름(`CharMark`, `.st-mark`)은 템플릿마다 `registry.js`의 `mark`(글꼴·굵기)와 `--mark-ink` 색으로 크게 쓰고, 글자 수에 따라 줄어들며 반신이 낮게 서면 머리 바로 위로 내려옵니다. 「정보」 탭의 「캐릭터 머리 위에 이름 크게 쓰기」(`charMark`, 기본 켬)로 끕니다. 미리보기 위에서는 `components/CharGrab.jsx`가 그려진 `.st-char-img`의 실제 좌표를 읽어 같은 자리에 손잡이를 겹칩니다: 끌면 `charX`·`charY`(화면의 ±30%), 휠이나 위에 뜨는 작은 막대의 −·+로 `charScale`(5% 단위, 50~200%)이 바뀌고 「처음대로」로 되돌립니다(휠은 `passive: false`로 붙여 페이지가 스크롤되지 않게 함). 「정보」 탭 슬라이더와 같은 값입니다. 「오른쪽에」를 고르면 좌우가 뒤집힙니다. 기본 자리는 왼쪽이고(`charSide: 'left'`), 예전 저장본(`charV` 없음)은 `normalizeState`가 한 번 왼쪽으로 옮긴 뒤 `charV: 2`를 붙입니다. 반신 그림처럼 짧으면 `floor`까지 내려 공중에 뜨지 않게 합니다. 그래서 어떤 템플릿이든 새 레이아웃 없이 자캐 자리가 생깁니다. 비어 있는 자캐 자리는 저장되지 않게 `Stage.jsx`가 저장·복사 버튼을 막고 안내 토스트를 띄웁니다(무료 저장 횟수도 쓰지 않음). 「자캐 없이」면 예전처럼 템플릿이 화면을 가득 채우고, 넣어 둔 `char`는 지우지 않고 감춰 둡니다. 템플릿 안의 작은 프로필 사진 칸(예전 `Avatar`·`state.avatar`)은 없앴습니다 — 이름·아이디는 글자로만 나옵니다. 프리미엄 편집기의 템플릿 요소(`ElementView`)는 `charSlot: false`로 그립니다. 저장 공간이 넘치면 배경 사진과 함께 `char`도 빼고 저장합니다. 개발 서버의 `?qa=sheet&char=1`(전신, `&char=2`는 반신 `QA_BUST_SVG`, `&side=right`, `&layer=front|behind`, `&mark=0` 머리 위 이름 끔, `&only=season,sea` 그 틀만)로 모든 템플릿에 예시 실루엣을 넣어 볼 수 있고, `&char=0`은 「자캐 없이」, 값이 없으면 빈 자캐 자리입니다. 공유 그림(`?qa=og`)은 「자캐 없이」로 찍습니다.
- 프리미엄 편집기(`pages/EditorPage.jsx` → 지연 로딩 `editor/EditorWorkspace.jsx`): 포토샵·일러스트처럼 처음부터 만드는 캔버스입니다. 체험은 없고, `EditorPage`가 이용권을 확인해 로그인 전이면 로그인 안내, 이용권이 없으면 잠금 화면(`PremiumPanel reason="editor"` + 결제 문의)을 보이며 편집기 코드 자체를 불러오지 않습니다. 화면은 위 막대(파일 메뉴: 새로 시작·프로젝트 열기/저장 `.json`(`docToFile`/`docFromFile`)·내보내기, 크기 4종, 실행 취소, 확대), 도구 옵션 줄(`OptionsBar`: 도구별 색·굵기·도형 모양·선 끝·붓 불투명도, 격자 보이기·붙이기·간격), 왼쪽 도구 막대(`Panels.jsx`의 `ToolRail`, `editor/tools.js`의 `TOOLS`: 고르기 V·손 H·글자 T·사각형 R·원 O·도형 U·선 L·펜 P·붓 B), 넣기(기본·도형 12종·스티커 탭, 그림·자캐·빈 자리)와 레이어(끌어서 순서, 두 번 눌러 이름 바꾸기, 그룹 줄 표시, 숨기기·잠그기), 오른쪽 속성 칸(`Inspector.jsx`, 접히는 칸)입니다. 문서 모델은 v2(`editorDoc.js`, `DOC_VERSION = 2`, 예전 v1은 `migrate`로 옮김): 요소 종류는 text·rect·ellipse·shape(`shapes.js`의 `SHAPE_KINDS`: 삼각형·마름모·다각형·별·폭발·하트·말풍선·화살표·십자·고리·평행사변형·리본)·line·path(0~1 정규화 점 `{x,y,ix,iy,ox,oy}` 베지어)·icon·image·schedule·template이고, 공통으로 `fill`(칠: `paint.js`의 none·solid·linear·radial, 색 멈춤점 2~6개·각도), `stroke`(색·굵기·실선/점선/동그라미), `fx`(그림자·빛 번짐·안쪽 그림자·흐림 → `filterOf`의 CSS `drop-shadow`/`blur`), `adj`(밝기·대비·채도·색조·흑백·세피아·반전, 프리셋 8가지), `blend`(혼합 모드 16가지), `flipX/flipY`, `groupId`를 가집니다. 글자는 글꼴 30가지(`EDITOR_FONTS`, 묶음 `FONT_GROUPS`), 굵기 100~900, 기울임·밑줄·취소선·대문자, 양끝 정렬, 세로 정렬, 휘어 쓰기(`textPath`), 외곽선, 형광펜 배경을 지원하고 `{제목} {이름} {아이디} {기간} {공지} {채널}`은 메이커 값으로 바뀝니다(`resolveTokens`). 그림은 마스크 10가지(`MASKS`, SVG data URL `mask-image`)·자르기(확대·위치)·채우기 방식을 고릅니다. `Canvas.jsx`는 끌어 그리기(Shift 비율·45°, Alt 가운데부터), 펜(누르면 점·끌면 곡선·첫 점 누르면 닫힘·Enter/Esc 끝·Backspace 점 지우기), 붓(`smoothStroke`: RDP 단순화 + Catmull-Rom), 패스 점 편집(두 번 누르기: 점·손잡이 끌기, Alt 손잡이 따로, 두 번 눌러 곡선↔꺾임, Delete), 그룹 단위 고르기(Ctrl은 그룹 안 하나), Alt+끌기 복제, 여러 개 모서리로 한꺼번에 크기(`scaleElement`), 스냅·격자, 회전, 범위 선택, 오른쪽 클릭 메뉴를 맡습니다. 단축키: 도구 글자키, Space+끌기 화면 이동, Ctrl+휠·Ctrl+=/-/0 확대, Ctrl+Z/Shift+Z/Y, Ctrl+C/X/V(밖에서 복사한 그림 파일 붙여넣기 포함, 끌어 놓기도 됨), Ctrl+D, Ctrl+G/Shift+G 그룹, Ctrl+Alt+C/V 스타일 복사·붙이기, Shift+H/V 뒤집기, Ctrl+]/[ 순서, Ctrl+Shift+L 잠금, Ctrl+S 프로젝트 저장, Ctrl+E 내보내기, Ctrl+' 격자. 실행 취소는 100개, 700ms 안의 연속 변경은 하나로 묶습니다. 작업은 IndexedDB(`stream-schedule-editor` › `docs` › `current`)에만 0.5초 뒤 자동 저장하고 서버로 보내지 않습니다. 내보내기 창은 PNG·JPG·WEBP(캔버스로 다시 그려 바꿈), 1·2·3배, 투명 배경(`.fx-page.is-transparent`, JPG 제외), 이미지 복사를 고르며 이용권 계정이라 횟수 제한이 없습니다. 저장할 때는 `.fx-page`만 `renderPng`로 찍고 `.is-exporting` 동안 빈 자리 안내를 숨깁니다. 클래스 접두어는 `fx-`(편집기)·`pm-`(이용권 창, `components/premium.css`)입니다 — 템플릿 Editorial이 `ed-`를 쓰기 때문입니다. 개발 서버에서만 `window.__fxExport({ scale, transparent, type })`로 저장 결과를 받을 수 있습니다. 1100px보다 좁으면 도구 막대를 가로로 두고 패널을 위아래로 쌓습니다.
- 편집기 사용법·기본 배경: 처음 쓰는 사람은 시작 구성을 고른 뒤 메이커와 같은 `components/Tour.jsx`(steps·storeKey를 넘겨 재사용, `tourStore.js`의 `EDITOR_TOUR_KEY` = `stream-schedule:editor-tour-done`)로 11단계 안내(도구·넣기·레이어·캔버스·속성·크기·일정 내용·파일·내보내기, 대상은 `data-tour="ed-*"`)를 보고, 상단 「사용법」 버튼으로 다시 볼 수 있습니다. 안내가 떠 있는 동안 편집기 단축키는 멈춥니다. 「빈 캔버스」 기본 배경은 흰색(`emptyDoc`의 `solid('#ffffff')`)이고, 예전 기본(어두운 보라 그라데이션 `#14121f → #2a1f55`)인 채 아무것도 올리지 않은 작업은 `normalizeDoc`이 불러올 때 흰색으로 바꿉니다.
- 프리미엄 편집기 동작 규칙(고칠 때 지킬 것):
  - 단축키: `tools.js`의 `keyOf(e)`가 한글 입력 상태나 Shift로 기호가 바뀐 때에는 `e.code`로 읽습니다. `ownsKey(el, e)`는 글을 적는 칸만 키를 가져가게 해, 슬라이더·체크박스·버튼을 만진 뒤에도 Ctrl+Z·Delete가 캔버스에 듣습니다.
  - 끌기: 실제로 바뀐 때에만 실행 취소에 남깁니다(`markOnce`). Shift+끌기는 한 방향 이동, Shift+클릭은 더하기·빼기, 크기 조절은 안내선·격자에 붙고(Ctrl로 끔) Alt는 가운데 기준입니다. 여러 개를 고르면 함께 회전할 수 있고, 선은 양 끝 점을 따로 끕니다. 범위 선택·스냅은 회전까지 넣은 `aabb(el)`로 셉니다.
  - 펜·점 편집: 펜으로 그리는 중 Ctrl+Z는 마지막 점을 지웁니다. 점 편집에서 선 가운데의 작은 점(`.fx-node-add`)을 누르면 `insertPoint`가 모양을 그대로 두고 점을 더합니다.
  - 화면: Ctrl+휠은 커서 자리를 기준으로 확대합니다(passive가 아닌 휠 리스너). 휠 버튼을 누르고 끌면 화면이 움직입니다. 알림은 떠 있는 토스트라 캔버스를 밀지 않습니다.
  - 일정: 메이커와 같은 `useScheduleState`를 써서 일정이 바로 이어지고, 위 막대 「일정 내용」 서랍(`InfoDrawer`)에서 메이커의 일정·정보 탭을 그대로 고칩니다. 주간 일정 요소의 「칸에 맞게 글자 줄이기」(`autoFit`, `fitScale`)는 내용이 칸을 넘치면 글자를 줄입니다. 템플릿 요소는 `showChar`로 메이커의 자캐를 함께 보일 수 있습니다.
  - 그림·글: 빈 자리나 그림을 두 번 누르면 파일을 고르고, 빈 자리에 그림을 끌어 놓으면 채워집니다. 밖에서 복사한 글을 붙여 넣으면 글자 요소가 됩니다. 비어 있는 글자 요소는 편집이 끝날 때 지우고, 「상자를 글에 맞추기」로 상자 크기를 맞춥니다.
  - 크기 바꾸기: `resizeDoc`은 원·도형·그림·패스·회전한 요소의 비율을 지키고 캔버스 안으로 당깁니다. 고치지 않고 크기만 오가면 처음 배치에서 다시 계산해(`sizeTrip`) 원래 크기로 돌아오면 배치가 그대로입니다.
  - 저장·내보내기: 위 막대에 자동 저장 상태를 보이고, 아직 저장하지 않은 변경은 화면을 떠날 때 바로 저장합니다. 내보내기 창에서 「고른 요소만」 잘라 저장할 수 있습니다. 불러온 프로젝트 파일은 `normalizeElement`가 숫자·색·겹친 id까지 검사합니다.
- 프리미엄 이용권: 이용권이 있으면 메이커 저장이 무제한이고 편집기가 열립니다(체험 없음). 이용권은 Discord 사용자 ID 단위로 치유미 데이터 시트의 「일정표이용권」 탭에 두고(6장 참고), `account.js`의 `useAccountState()`가 `/api/auth/me?include=schedule`로 로그인·이용권(`schedulePass`)·무료 저장 상태(`scheduleQuota`)를 받습니다. 운영자 Discord ID(`api/_lib/schedulePass.js`의 `SCHEDULE_PASS_OWNER_IDS`)는 시트와 상관없이 늘 영구 이용권(`owner: true`, 화면에는 「운영자 · 무제한」)으로 확인됩니다. 로그인은 치유미와 같은 Turnstile + Discord 로그인이고 `next=`로 메이커·편집기에 돌아옵니다. 다만 `next`가 `/utility/stream-schedule`이면 봇 없이 만든 「방송 일정표 메이커」 Discord 앱(`DISCORD_SCHEDULE_CLIENT_ID`·`_SECRET`)으로 이름·아바타(`identify`)만 받아, 동의 화면에 치유미 이름과 서버 목록 권한이 나오지 않습니다(`api/_lib/discordAuth.js`의 `LOGIN_APPS`·`loginAppFor`, state 앞 `s.`/`c.`로 콜백에서 같은 앱을 고름). 이 앱의 OAuth2 Redirects에도 `https://www.fehe.dev/api/auth/discord/callback`, `https://fehe.dev/api/auth/discord/callback`, `http://localhost:3000/api/auth/discord/callback`을 넣어 둡니다. 서버 목록 권한이 없는 토큰은 세션에 넣지 않으므로, 일정표로 로그인한 사람이 치유미 대시보드에 가면 「다시 로그인해주세요」로 치유미 앱 로그인을 한 번 더 받습니다. 이용권 창(`components/Premium.jsx`의 `PremiumModal`/`PremiumPanel`, `reason` = limit·editor·info)은 Patreon 후원(아래)을 메인으로 크게 보이고, 「Patreon을 쓸 수 없다면」 아래에 `help@fehe.dev` 메일 칸(제목·본문에 Discord ID가 미리 채워짐) 하나만 둡니다(Discord 서포트 서버 문의 칸은 없앰, 서포트 서버 링크는 Patreon 역할 안내에만). 결제는 사이트에서 받지 않습니다. 문의를 받으면 관리자가 `/DiscordBot/Chiyumi/admin/premium/stream-schedule` 또는 메이커 운영자 화면에서 줍니다.
- Patreon 후원 이용권(방법: Discord 역할): Patreon의 Discord 연동이 후원 등급에 맞춰 서포트 서버(FeheDevTeam 서포터, `1517171143193268346`)에서 후원자 역할을 주고 후원이 끝나면 뺍니다. `getSchedulePass`는 운영자 → 시트 이용권(살아 있으면 만료일과 함께) → `api/_lib/schedulePatron.js`의 `isSchedulePatron`(치유미 봇 토큰으로 `GET /guilds/{서버}/members/{사용자}`, 역할 ID는 `SCHEDULE_PATRON_ROLE_IDS` 쉼표 구분, 60초 캐시, 서버에 없으면 false) 순서로 보고, 후원자면 `{ active: true, patron: true }`(만료일 없음, 화면 「Patreon 후원」)를 줍니다. 역할 ID가 비어 있으면 꺼져 있습니다. 지금 역할은 「💲ㅣ방송 일정표 메이커 프리미엄」(`1584946614693404877`)이고 Patreon 등급 「방송 일정표 프리미엄」($3/월, https://www.patreon.com/fehe)에 연결합니다. 서버 역할 목록에서 Patreon 봇 역할이 이 역할보다 위에 있어야 Patreon이 역할을 줄 수 있습니다. Patreon API·웹훅·결제 정보는 쓰지 않고, 후원자는 운영자 화면 목록(시트)에 나오지 않습니다. 이용권 창의 Patreon 칸과 안내 순서는 `account.js`의 `PATREON_URL`이 있을 때만 보입니다.
- 운영자 화면·선물(`pages/AdminPage.jsx` + `admin.css`, 접두어 `sa-`): `/api/auth/me`의 `isAdmin`인 계정에게만 헤더 프로필 메뉴에 「운영자 · 이용권 선물·관리」가 보이고, 아니면 「운영자만 볼 수 있어요」만 보입니다(서버도 `requireAdmin`으로 다시 막음). 위에 이용 중·영구·곧 끝남(7일)·선물 알림 대기·쓸 수 있는 코드 수, 「이용권 선물하기」(Discord ID·1·3·6·12개월/영구/만료일 직접·선물 알림 켜기·선물 메시지 120자·메모), 「선물 코드 만들기」(기간·쓸 수 있는 횟수 1~500·코드 만료일·메모, 만든 코드 복사), 이용권 목록(이용 중·곧 끝남·선물 알림 대기·만료·전체 필터, 검색, +1개월·영구로·해지), 코드 목록(복사·중지)이 있습니다. 선물 알림을 켜고 주면 받은 사람이 다음에 메이커에 들어올 때 `GiftNotice`(`components/Premium.jsx`) 창이 한 번 뜨고, 「고마워요, 잘 쓸게요」를 누르면 `POST /api/auth/me?action=schedule-gift-seen`으로 본 것으로 적습니다. 선물 코드는 `XXXX-XXXX-XXXX`(헷갈리는 0·O·1·I·L 뺀 글자, `crypto.randomInt`) 형식이고, 이용권 창의 「선물 코드」 칸(`RedeemBox`, 로그인 계정·운영자 제외)에서 넣으면 `POST /api/auth/me?action=schedule-redeem`이 확인합니다(대소문자·띄어쓰기 무시, 같은 사람이 같은 코드를 두 번 못 씀, 다 쓴 코드·만료·중지 코드는 410, 영구 이용권 계정에 기간제 코드는 409, 인스턴스당 10분에 10번까지). 개발 서버에서는 `redeemCode`·`ackGift`가 흉내만 냅니다.
- 시간 범위·휴방 사유: 일정 하나는 `time`(시작)과 `end`(끝, 선택)를 따로 갖고, 일정 탭(`components/SchedulePanel.jsx`의 `TimeInput`)은 「시작 ~ 끝」 두 칸입니다. 「20:00 ~ 23:00」처럼 범위를 통째로 붙여 넣으면 `splitTimeRange()`가 두 칸에 나누고, 「2000」「9:5」처럼 적고 칸을 나가면 `tidyTime()`이 「20:00」「09:05」로 고릅니다(「오후 9시」 같은 글은 그대로). 휴방인 날은 사유 칸(`offReason`, 12자, 선택)이 열립니다. 템플릿은 공통 부품 `Time`(끝 시간이 있으면 `st-range`, 칸이 좁으면 「~ 23:00」이 다음 줄로)과 `OffWhy`(`st-offwhy`, 휴방 표시 아래 줄의 작은 글씨 — 휴방 칸을 가로로 늘어놓는 템플릿(방송·이스포츠·라이벌·스포츠·티켓·패치, 네온·픽셀·플래너의 rows 모드)은 `base.css`에서 줄을 바꿔 사유가 한 줄을 통째로 씀, 의뢰 게시판은 「오늘은 길드 휴무」 자리)를 씁니다(`templates/parts.jsx`, 스타일은 `base.css`). 프리미엄 편집기의 주간 일정 요소도 같은 값을 보입니다.
- 글자 수 제한: `scheduleData.js`의 `LIMITS`(제목 16, 이름 10, 아이디 20, 공지 60, 시작·끝 시간 각 6, 일정 제목 20, 태그 4, 휴방 문구 4, 휴방 사유 12, 시간대 5, 채널 이름 20자)를 입력칸 `maxLength`·글자 수 표시와 `normalizeState`(불러온 파일·예전 저장분 자르기)가 함께 씁니다. 제한을 바꾸면 `?qa=sheet&data=max`로 네 크기를 모두 다시 확인합니다. `buildView`의 `dense`(0·1·2, 일정이 많은 정도)와 `data-title-long`(제목 10자 초과)이 루트 속성으로 붙어 템플릿이 글자를 줄입니다.
- 글자색: 꾸미기 탭에서 `titleColor`(제목·이름, 공통 클래스 `st-headline`·`st-name`에 `--title-ink`로 덮어씀)와 `textColor`(`--ink`를 바꾸고 `--muted`는 그 색 68%)를 따로 고릅니다. 비워 두면 템플릿 색을 씁니다.
- 데이터: `scheduleData.js`(크기 4종·태그·플랫폼·날짜 계산·`buildView`)와 `useScheduleState.js`(저장하기 전에 화면을 옮기거나 닫으면 남은 변경을 바로 저장하고, 다음 화면에 모듈 변수 `unsaved`로 넘김). 날짜는 `YYYY-MM-DD` 문자열을 UTC로 계산하고 기본 주는 한국 시간 기준 이번 주 월요일입니다. 월/일 시작을 바꾸면 요일별 일정이 그대로 따라갑니다.
- 템플릿: `templates/registry.js`에 레이아웃(= 카테고리, 같은 디자인 틀) 21종, 색 묶음까지 64종(사계절은 4가지, 나머지는 3가지). 템플릿 탭은 분위기(계절·자연·스포츠·게임 UI·레트로·강렬·깔끔·귀여움) 칩 → 카테고리 목록 → 카테고리 안의 색 고르기 순서이고(`CATEGORIES`, `templatesOf`), 순서는 `ORDER`(계절·자연 테마 → 스포츠 → 게임 테마: 사계절·숲과 이슬·바다 → 축구·야구·농구 → 라이벌 듀얼·이스포츠 매치·택티컬 HUD·아이템 인벤토리·의뢰 게시판·아케이드 하이스코어·픽셀·패치 노트 …)를 따릅니다. 저장된 템플릿 id가 없어진 것이면 기본 템플릿으로 바뀝니다. 레이아웃마다 `Xxx.jsx`와 `xxx.css` 한 쌍이고, 색은 CSS 변수 묶음입니다. 템플릿은 늘 실제 크기(가로 1920×1080, 정사각 1080×1080, 세로 1080×1350, 스토리 1080×1920)로 그리고 미리보기·썸네일은 바깥에서 `transform`으로 줄입니다. 글자 크기는 루트 `--fs`(크기별 22·19·22·29px)에 맞춘 `em` 값이라 크기를 바꿔도 비율이 유지됩니다. 템플릿 루트 규칙은 `.st.st-레이아웃`으로 써야 `base.css`의 `.st` 바탕색을 이깁니다. 공통 부품 `Events`·`Time`·`OffWhy`·`Platforms`(`templates/parts.jsx`)가 `접두어-events/-ev/-time/-what/-title/-tag`, `-platforms/-pf/-pf-name/-pf-text` 클래스를 쓰므로 템플릿 자체 클래스와 이름이 겹치지 않게 합니다(제목은 `-headline`).
- 계절·자연 테마(`templates/Nature.jsx` + `nature.css`, 레이아웃 `season`·`forest`·`sea`): 세 레이아웃이 같은 `Nature` 일정 컴포넌트(`.nt-*`, 넓은 화면에서 자캐 없이면 요일 칸 7개, 나머지는 줄)를 쓰고, 분위기는 화면 전체에 깔리는 배경 그림(`tpl.backdrop`: `SeasonBackdrop`·`ForestBackdrop`·`SeaBackdrop`)과 색 묶음이 냅니다. 사계절은 봄(벚나무 가지·떨어지는 꽃잎)·여름(수국과 잎의 이슬)·가을(단풍·은행잎 가지)·겨울(초승달·눈·쌓인 눈), 숲은 아침 이슬(이슬 맺힌 큰 잎)·이끼 숲·안개 숲(겹친 전나무와 안개), 바다는 한낮(물결 빛무늬·모래·거품, 일정은 종이 카드)·노을(해·수평선·물빛 반짝임)·밤바다(달·별)입니다. 배경 그림은 `ScheduleImage`가 바깥 틀에 한 번만 그리고(`side`·`col`을 받아 장식이 캐릭터 칸 바깥 위 모서리를 감싸고, 자캐 없이면 오른쪽 위), 떨어지는 잎·꽃잎은 `clearOfTitle()`로 제목 줄을 피합니다. 날짜 칸 위에는 `Perch`가 날마다 다르게 작은 꽃잎·잎·눈을 얹고 빛 반대쪽으로 작은 그림자를 떨어뜨립니다(카드 위 이슬 방울은 스티커처럼 떠 보여 없앴고 이슬은 잎 위에만 맺힙니다). 평면 그림을 「얹어 놓은」 느낌이 나지 않게 사진처럼 깊이와 한 방향 빛을 둡니다: 배경 그림 안의 `Ambient`가 빛이 들어오는 바깥 위 귀퉁이 쪽을 밝게(`--light`, `.bd-light`) 반대쪽 아래를 살짝 그늘지게(`--shade`, `.bd-deep`) 하고 초점이 나간 먼 덩어리(`--far`, `.bd-far`, CSS blur)를 캐릭터 뒤에 깝니다. 맨 위 막(`tpl.front` = `NatureFront`, `.st-front` z-index 4)은 캐릭터와 일정 칸 위로 잎·꽃잎·단풍 그늘(`.fx-dapple`)과 캐릭터 칸 안의 햇빛 조각(`.fx-flecks`), 같은 빛(`.fx-wash`)을 흐리게 덮고, 캐릭터 발치 귀퉁이(자캐 없이면 그림 귀퉁이)에 렌즈 가까이 있어 초점이 나간 잎·꽃잎·수국·단풍·눈송이(`NearItem`, 자기 크기만 한 div에 blur)를 둡니다. 안개 숲은 먼 전나무 줄일수록 흐리고 캐릭터 발치에 앞 안개(`.fx-fog`)가 낍니다. 카드 그림자는 빛 반대쪽(`--lx`: `ScheduleImage`가 바깥 틀에 왼쪽·위 빛이면 1, 오른쪽·자캐 없이면 −1로 넣음)으로 장면 색을 띠고 떨어집니다. 세기는 `nature.css`의 팔레트별 `--wash-a`·`--deep-a`·`--far-a`·`--dapple-a`·`--fleck-a`·`--front-a`로 맞춥니다. 입자 무늬(그레인)는 PNG가 압축되지 않아 파일이 서너 배(2배 저장 13MB)로 커져서 넣지 않습니다. 헤드리스 Chrome의 GPU 모드에서는 흐림 층이 많은 화면의 `Page.captureScreenshot`이 멈출 수 있어 점검 스크린샷은 `--disable-gpu`로 찍습니다(실제 브라우저·PNG 저장과는 상관없음). 색은 모두 CSS 변수(`--petal0`·`--leaf0`·`--water0` 등)라 색 묶음만 바꿔 새 계절을 만들 수 있습니다. 이슬은 가장자리 어둡게·아래쪽에 빛이 모이게·왼쪽 위 하이라이트·오른쪽 아래 그림자 순서로 겹친 도형입니다. SVG `url(#id)` 그라데이션은 저장본에서 검게 나오므로 쓰지 않고, 그라데이션은 CSS 배경을 가진 `div`(`bd-water`·`bd-sky`·`bd-sea`·`bd-fog`)로 그립니다.
- 스포츠 테마(`templates/Sports.jsx` + `sports.css`, 레이아웃 `soccer`·`baseball`·`basketball`, 분위기 `sports`): 세 레이아웃이 같은 `SportLayout`(`.sp-*`, 줄 배치 — `modes: { wide: 'rows' }`)을 쓰고 종목마다 글자(`LABELS`: MATCH DAY·GAME DAY·KICK OFF/PLAY BALL/TIP OFF 등)와 바탕이 다릅니다. 축구는 잔디 줄무늬(`--grass1/2`)와 경기장 선, 야구는 하늘과 전광판(LED 숫자·Galmuri 시간), 농구는 나무 바닥(`--wood1~3`)과 3점 선·센터 서클·샷클록 시간(Orbitron)입니다. 경기장 선은 `SportBack`이 캐릭터 반대쪽에 그리고 그 위에 게임 테마와 같은 깊이 층을 얹습니다. 색 묶음은 축구 pitch·night·derby, 야구 classic·led·day(밝은 톤), 농구 hardwood(밝은 톤)·street·finals입니다.
- 게임·스포츠 테마의 깊이(`templates/Depth.jsx` + `depth.css`): 자연 테마처럼 한 방향 빛과 앞뒤 초점 흐림을 줍니다. `DepthBack`(`tpl.backdrop`)은 빛이 들어오는 귀퉁이 밝기(`.dp-light`), 반대쪽 그늘(`.dp-deep`), 캐릭터 뒤 역광 테두리(`.dp-rim`), 먼 층(`.dp-beams` 무대 빛줄기·`.dp-far` 흐린 빛망울/네모/먼지)을 깔고, `DepthFront`(`tpl.front`)는 같은 빛(`.dp-wash`)·번짐(`.dp-glare`)과 캐릭터 발치 귀퉁이의 초점 나간 가까운 입자(`NearItem`: 먼지·불씨·반짝이·빛망울·픽셀 네모)를 덮습니다. 레이아웃마다 먼 층·가까운 입자·역광 여부는 `Depth.jsx`의 `DEPTH` 표로 정하고, 색은 `--dp-a`·`--dp-b`·`--dp-light`·`--dp-shade`, 세기는 `--dp-*-a`로 `depth.css`에서 템플릿별로 맞춥니다. 카드·화면 그림자도 `--lx` 빛 반대쪽으로 떨어뜨립니다. 대상은 패치 노트·아케이드·의뢰 게시판·인벤토리·HUD·이스포츠·네온·픽셀·방송 편성표와 스포츠 세 가지, 라이벌 듀얼입니다.
- 라이벌 듀얼(`templates/Rivals.jsx` + `rivals.css`, 레이아웃 `rivals`, 색 묶음 arena·frost·night): 로블록스 FPS 「RIVALS」 방송용입니다. 게임의 로고·그림·캡처는 쓰지 않고 분위기(이음매마다 + 표시가 있는 타일 블록, 파란 하늘, 흰 테두리를 두른 빨간 상대)만 코드로 새로 그립니다. 공식 템플릿처럼 보이는 문구도 넣지 않습니다. `RivalsBack`의 `buildArena()`가 블록 목록(`BLOCKS`, 타일 한 칸 = 1)을 원근 투영해 면마다 path 몇 개로 묶고(이음매와 + 표시도 두께가 있는 면), `cameraOf()`가 크기·자캐 쪽마다 소실점과 초점 거리를 정합니다(자캐 칸이 좁으면 원근도 줄어 양옆 상대가 칸 안에 들어옴). 상대 위치는 `FOES`, 자세는 `POSES`입니다. 가로형에서 「자캐 없이」면 요일을 4×2로 놓고 비는 여덟째 칸으로 경기장과 상대가 보입니다. 정사각·세로·스토리에서 「자캐 없이」면 상대는 그리지 않습니다. 제목과 머리 위 이름은 `-webkit-text-stroke` + `paint-order`로 `--line` 테두리를 두르고, 그 위에 같은 깊이 층(`DepthBack`·`DepthFront`)을 얹습니다.
- 템플릿 디자인 원칙: 그림은 큰 자캐 하나만 씁니다(동그란 프로필 사진 칸 없음). 실제 방송 그래픽처럼 보이게 데이터에서 나온 글자만 씁니다. 가짜 점수·버전 번호·통계 상자(예전 아케이드 1UP/HI-SCORE·INSERT COIN, 패치 노트 VER·방송일 수, 픽셀 LV·HP 막대, 인벤토리 등급 이름·설명 문구, HUD 레이더·READY/작전 번호), 장식용 별·하트·반짝이·「ON AIR!」 스티커·컬러 바, 이모지, 여러 겹 빛 번짐(text-shadow/box-shadow 글로)과 그라데이션 글자·배경은 넣지 않습니다. 장르 느낌은 글꼴·격자·테두리·종이/나무 질감처럼 구조로 냅니다(네온만 제목에 빛 한 겹). 아케이드 위 줄은 실제 값(WEEK·DATE·TIME)입니다.
- 새 템플릿: 레이아웃 컴포넌트와 CSS를 만들고 `registry.js`에 색 묶음(`vars`, `TAGS_*`)·쓰는 글꼴(`fonts`)·분위기(`moods`)와 함께 등록합니다. 개발 서버에서만 `?qa=<템플릿 id>&size=wide|square|portrait|story`(실제 크기 한 장, `&data=long`은 긴 글, `&data=max`는 글자 수 제한 끝까지 + 하루 일정 3개 + 끝 시간·휴방 사유, `&range=0`은 끝 시간 없이), `?qa=sheet&size=...&one=1&k=0.3`(한 화면에 모아 보기), `?qa=og`(공유 미리보기 그림 구성: 단색 바탕 + 이름·설명 + 실제 템플릿 두 장, 1200×630으로 찍어 `public/og-stream-schedule.png`로 저장), `window.__qaExport()`(저장 결과 PNG)로 확인할 수 있고, 이 화면(`components/QaView.jsx`)은 배포 번들에 들어가지 않습니다.
- 글꼴: `fonts.js`가 Google Fonts·Pretendard(jsDelivr 동적 서브셋)·직접 둔 갈무리(`public/fonts/galmuri/`, OFL)를 필요할 때 `<link>`로 붙입니다. 저장할 때는 그림에 실제로 나오는 글자가 든 unicode-range 조각만 data URL로 넣습니다(압축 CSS 끝에 `;`가 없어 직접 붙여 줌). 새 글꼴은 OFL 등 상업 이용이 되는 것만 쓰고 푸터와 FAQ의 글꼴 목록도 함께 고칩니다.
- 저장(`exportImage.js`, html-to-image 1.11.13 고정): html-to-image는 계산된 스타일을 하나씩 옮기며 글자 크기를 「정수로 내림 − 0.1px」로 바꾸고, 너비·간격은 소수 셋째 자리에서 반올림된 값으로 옮겨 미리보기와 줄바꿈이 달라집니다. 그래서 저장하는 동안만 `getComputedStyle`을 감싸 `cssText`를 그대로 넘기고, 길이 값은 Chrome 배치 단위(1/64px)로 되돌리고, 화면에서 한 줄이던 글·칩 줄은 `nowrap`으로 묶습니다(`pre-wrap`이던 글은 띄어쓰기가 합쳐지지 않게 `pre`). Safari는 글꼴을 첫 그리기에서 놓쳐 두 번 그립니다. `linear-gradient(색 0 0) 위치 / 크기`처럼 크기를 정한 단색 배경 여러 겹으로 선·모서리를 그리면 저장본에서 칸 전체가 칠해질 수 있어, 그런 장식은 테두리 조각 요소로 그립니다(택티컬 HUD의 `hd-corners`). html-to-image는 `<svg>`를 `cloneNode(true)`로 통째로 복사해 안쪽 도형에는 계산된 스타일을 옮기지 않으므로, 클래스·CSS 변수로 칠한 SVG 도형이 저장본에서 검게 나옵니다. 그래서 `inlineSvgPaint()`가 저장하는 동안만 SVG 안 도형의 칠·선·불투명도 계산값을 `style`에 적었다가 끝나면 되돌립니다. 라이브러리를 올리면 저장 결과를 꼭 다시 비교합니다.

Java 문서 데이터와 상세 SEO 항목은 `src/wiki/Minecraft/javaWikiData.js`와 `src/seoData.js`에서 연결됩니다.

## 4. 스타일 구조

FDT 메인은 CSS Modules를 주로 사용하고 공통 토큰은 `src/styles/variables.css`, 전역 리셋과 공통 동작은 `src/index.css`에 둡니다.

메인 디자인(2026-12-30 새단장): 똑같은 카드를 격자로 늘어놓지 않고, 페이지마다 장면을 하나씩 만들어 이어 붙입니다. 로고의 별자리와 육각형이 공통 소재이고, 섹션과 섹션은 구름으로 이어집니다.
- 색: FDT 로고(`src/assets/images/logo/fdt-logo-square.png`)에서 뽑은 값을 씁니다. 밤하늘 `--color-bg`(#08111f), 진한 남색 #0e2a50·#14407a, 로열 블루 #2a66b5, 주 색 `--color-primary`(#3478d0), 하늘색 #75d5ee, 주황 `--color-orange`(#f08838). 어두운 바탕 위의 링크 글자는 `--color-accent`를 씁니다.
- 글꼴: 본문은 Pretendard Variable(`--font-sans`), 큰 제목은 Bagel Fat One(`--font-display`, `.fdt-display`)입니다. 둘 다 `index.html`에서 불러옵니다. 둥근 글꼴은 32px보다 작으면 읽기 어려워서 작은 글자에는 쓰지 않습니다.
- 공용 모양은 `src/styles/site.css`에 있습니다: 아래로 두께가 보이는 스티커 버튼 `.fdt-btn`(`--white`·`--blue`·`--discord`), 구름 줄 `.fdt-clouds`, 별 `.fdt-star`. 구름 높이는 `--fdt-cloud`이고, 이보다 낮추면 구름 윗부분이 잘립니다. 색 무대로 끝나는 페이지는 `.fdt-under-footer`를 붙여 푸터 구름이 겹치게 합니다. 푸터의 큰 「FeheDevTeam」 글자는 투명한 영역이 위쪽 메뉴를 덮으므로 `pointer-events: none`을 유지합니다.
- 장식 부품: `components/Decor`(밤하늘 `NightSky`, `Clouds`, `Star`), `components/ProjectArt`(프로젝트마다 하나씩 그린 그림. 수능 노트의 D-day는 실제 날짜로 계산), `components/ServerWindow`(디스코드 서버 예시 그림), `components/NightSign`(문의 시간인 평일 19~24시(한국 시간)에만 켜지는 네온 간판). `NightSky`는 `App.jsx`의 `MainLayout`에만 있어 서브앱에는 나오지 않습니다.
- 그림: `src/assets/images/site/`. 페헤·유키하는 프로젝트에 있던 그림에서 잘라 냈고, 치유미 두 장(`chiyumi-hello.webp` 홈 첫 화면·프로젝트, `chiyumi-teatime.webp` 홈 봇 소개·문의)은 2026-12-30에 제미나이로 새로 그린 전신 그림입니다(원본과 프롬프트는 G드라이브 「사이트 그림」 폴더). 새 포즈가 필요하면 이 그림을 기준으로 그려 그림체를 맞춥니다. 치유미 머리 위에는 새싹이 없습니다(드라이브의 v2와 제미나이 원본에는 잘못 그려진 새싹이 있으니 v3를 씁니다). 일정표 네 장은 실제 템플릿 화면입니다. `fdt-moon.webp`은 원본 배너(`FDT_Banner_icon_original.png`)에서 둥근 로고만 잘라 낸 것으로, 홈 첫 화면에 보름달처럼 걸립니다. 로고를 바꾸면 이 파일도 다시 만들고, 치유미가 로고 글자를 가리지 않게 둡니다. 문의 창구의 치유미는 책상 뒤라 허리 위만 보이게 잘라 보여 줍니다.
- 등장 애니메이션 `fdtRevealUp`은 `transform`이 아니라 `translate` 속성을 움직입니다. 그래서 `RevealItem`에도 hover `transform`이 그대로 먹습니다. 「동작 줄이기」 설정은 `index.css`에서 한꺼번에 처리합니다.

`--color-status-ok` · `--color-status-warning` · `--color-status-critical`은 상태 표시 전용입니다. 계열(series) 색으로 재사용하지 않고, 색만으로 뜻을 전달하지 않도록 항상 글자 라벨과 함께 씁니다. 어두운 표면 기준 대비 3:1 이상, 정상 시야 인접 구분 ΔE 18.2를 확인한 값입니다.

Fehe, Chiyumi, 네트워크 테스트, 수능 카운트다운, 방송 일정표 메이커, Minecraft 위키는 서로 다른 디자인 시스템입니다. 각 서브앱의 `index.css`와 `styles/variables.css`가 `.fehe-app`, `.chiyumi-app`, `.nettest-app`, `.suneung-app`, `.schedule-app`, `.mcwiki-app` 루트 아래에서 `@scope`로 리셋과 토큰을 제한합니다. 서브앱 스타일을 수정할 때 이 경계를 벗어나는 전역 선택자를 추가하지 않아야 다른 영역과 충돌하지 않습니다.

반응형 변경에는 기존 미디어 쿼리와 `prefers-reduced-motion` 처리를 유지하고, 재사용 값은 해당 영역의 변수 파일에 먼저 추가합니다.

`backdrop-filter`는 표준 속성만 적고 `-webkit-backdrop-filter`를 손으로 같이 적지 않습니다. 빌드의 CSS 압축이 같은 규칙에서 뒤에 오는 접두사판만 남기고 표준판을 지워 버려, 크롬에서 흐림이 사라지고 반투명 카드 뒤로 Fehe 배경의 산맥·능선이 그대로 비쳤습니다. 표준 속성만 적으면 빌드가 Safari용 `-webkit-` 접두사를 알아서 붙여 둘 다 남깁니다(빌드 후 `dist/assets/*.css`에서 확인 가능).

Fehe의 배경 화면은 `src/member/fehe/components/BgDeco/`가 그리는 밤의 설산입니다. 하늘 그라데이션 · 달무리 · 산맥 SVG(원경/중경/근경 3겹) · 능선 안개 · 눈보라 `canvas` · 비네트 순서로 쌓이며, 화면 전체를 덮는 고정 레이어(`z-index: 0`)라 본문은 `z-index: 1` 이상에 둡니다. 눈보라는 입자 수가 많아 DOM 대신 canvas로 그리고, 주기가 다른 사인파를 겹쳐 돌풍처럼 세기를 바꿉니다. 세로로 긴 화면에서는 `slice`가 산맥을 크게 잘라내므로 `max-aspect-ratio: 8 / 5`에서 산맥 SVG를 아래에 붙이고 높이를 폭에 맞춥니다.

`/member/fehe`에 들어오면 `src/member/fehe/components/IntroSplash/`가 인트로를 띄웁니다. 눈보라가 몰아치다(`storm`) 걷히면서 뒤로 밤의 설산이 흐릿하고 가까운 데서 제자리로 맑게 드러나고(`reveal`), 영화 첫 장면처럼 왼쪽 아래에 작은 제목(「페헤의 공간」 / 자간이 모이며 맑아지는 「FEHE」 / 「개발자 · 커뮤니티 빌더」)과 「들어가기」 버튼이 뜹니다. 자동으로 닫히지 않고 버튼을 누르면 `clear`로 바뀌어 인트로만 서서히 사라진 뒤 언마운트됩니다. 인트로의 설산은 배경(`BgDeco`)에서 꺼낸 `Scenery` 컴포넌트를 그대로 써서 페이지 배경과 같은 그림이므로, 사라지는 동안 산은 제자리에 있고 페이지가 그 위로 떠오르듯 이어집니다. 그래서 사라질 때는 크기를 바꾸지 않고 투명도만 바꾸며, 같은 산맥 SVG가 두 번 그려지므로 그라데이션 id는 `idPrefix`로 구분합니다. 제목이 놓이는 왼쪽 아래만 `.intro-shade`로 어둡게 눌러 산 위에서도 글자가 읽히게 합니다.

인트로를 띄우는 조건은 `shouldPlayIntro`가 정합니다. 첫 방문·링크·주소 입력, 그리고 메인 사이트 등 다른 페이지에서 클라이언트 라우팅으로 넘어온 경우에는 띄웁니다. 클라이언트 이동인지는 지금 위치 key가 **문서를 처음 불러올 때의 key**(`src/initialLocation.js`의 `INITIAL_LOCATION_KEY`, `main.jsx`에서 라우터보다 먼저 기록)와 다른지로 판단합니다. key가 `'default'`인지로 판단하면 안 됩니다 — React Router는 key를 `history.state`에 저장하고 새로고침해도 남겨 두므로, 링크로 들어온 페이지에서 F5를 누르면 클라이언트 이동으로 오인해 인트로가 다시 뜹니다. 문서를 새로고침한 경우에는 **강력 새로고침(Ctrl+F5, Ctrl+Shift+R)일 때만** 띄우고 일반 새로고침(F5)에서는 띄우지 않습니다. 브라우저 JS로는 둘을 구분할 수 없어서, 서버가 문서 요청 헤더(강력 새로고침은 `Pragma: no-cache`/`Cache-Control: no-cache`, 일반 새로고침은 `Cache-Control: max-age=0`)를 보고 `<meta name="fdt-reload" content="hard">`를 붙여 주고 인트로가 그 표시를 읽습니다. 판별은 `api/_lib/reloadHint.js` 한 곳에 있고 `api/render.js`, `server/index.js`(운영·개발 모드 모두)가 함께 씁니다. 표시가 붙은 응답이 캐시돼 일반 새로고침 때 재사용되지 않도록 페헤 문서에는 `Cache-Control: private, no-cache`를 붙입니다. 모바일 브라우저처럼 강력 새로고침이 없는 환경에서는 새로고침 시 인트로가 나오지 않으며, 개발자 도구의 「Disable cache」를 켜 두면 모든 새로고침이 강력 새로고침으로 취급됩니다. `prefers-reduced-motion: reduce`에서는 아예 렌더링하지 않아 곧바로 페이지가 보입니다.

접근성: 인트로는 `role="dialog"`·`aria-modal`인 대화상자이고 이름은 「페헤의 공간」, 설명은 화면에 보이지 않는 안내 문장(`#intro-hint`)입니다. 장식용 큰 글자 「FEHE」는 스크린리더가 알파벳을 하나씩 읽지 않도록 `aria-hidden`으로 감춥니다. 떠 있는 동안 뒤의 페이지 형제 요소는 모두 `inert`로 막고(지연 로딩으로 나중에 붙는 요소도 `MutationObserver`로 막음), 열리면 포커스가 대화상자로, 들어가기 버튼이 나타나면 버튼으로 옮겨집니다. 버튼은 보이는 시점에만 렌더링해 투명한 버튼이 미리 포커스·클릭되지 않게 합니다. Enter·Space는 버튼이 직접 처리하고, 버튼이 나오기 전에도 ESC로 건너뛸 수 있습니다. 닫히면 `inert`와 스크롤 잠금을 풀고 포커스를 페이지 첫 제목(`tabindex="-1"`, 테두리 없음)으로 옮깁니다.

## 5. API와 인증

### 엔드포인트

| 엔드포인트 | 메서드 | 역할 |
| --- | --- | --- |
| `/api/auth/discord/login` | GET | Turnstile 검증 후 Discord OAuth 시작. `next=/경로`(같은 사이트 경로만, `safeNextPath`)를 주면 로그인 뒤 그곳으로 돌아옴 |
| `/api/auth/discord/callback` | GET | OAuth 콜백, 세션 쿠키 발급 |
| `/api/auth/me` | GET, POST | GET: 현재 사용자와 관리자 여부. `?include=schedule-pass`면 방송 일정표 이용권(`schedulePass`), `?include=schedule`면 이용권과 무료 저장 상태(`scheduleQuota`: `unlimited`·`canSave`·`lastAt`·`nextAt`)도 함께. POST `?action=schedule-save`: 방송 일정표 저장 한 번 쓰기(로그인 필요·같은 Origin만, 200 성공 / 429 이번 7일 이미 씀 / 503 시트 오류). POST `?action=schedule-redeem`(body `{code}`): 선물 코드로 이용권 받기(같은 Origin만, 200 / 400 형식 / 404 없는 코드 / 409 이미 씀·영구에 기간제 / 410 다 씀·만료·중지 / 429 너무 자주). POST `?action=schedule-gift-seen`: 선물 알림 본 것으로 적기. GET `?include=schedule-pass|schedule`의 `schedulePass.gift`(`{message}`)는 아직 안 본 선물이 있을 때만 옴 |
| `/api/auth/logout` | GET | 세션 쿠키 제거 후 `?next=`(사이트 안 경로만) 또는 Chiyumi 홈으로 이동 |
| `/api/admin/stats` | GET | 서버·멤버·제한·코인 통계 |
| `/api/admin/admins` | GET, POST, DELETE | 웹 관리자 조회·추가·삭제 |
| `/api/admin/restrictions` | GET, POST, DELETE | 사용자 이용 제한 조회·추가·해제 |
| `/api/admin/coins` | GET, POST | 코인 잔액 조회·조정. `?resource=premium`은 치유미 유료 이용권, `?resource=schedule-pass`는 방송 일정표 편집기 이용권(GET `{today, passes, codes}`, POST `grant`(선물이면 `gift: true`·`giftMessage`)·`revoke`·`code-create`(`type: "permanent"` 또는 `months` 1~36, `uses` 1~500, `expires`, `memo` → 응답 `created`)·`code-disable`) |
| `/api/admin/sheet` | GET | 허용 목록의 Google Sheet 읽기 |
| `/api/guild` | GET, POST | `resource` 값에 따른 길드 관리 API |
| `/api/network-test` | GET | `type=ip`, `ping`, `download` 진단 응답 |
| `/api/supabase-keepalive` | GET | Vercel Cron이 하루 한 번 불러 Supabase 일시정지를 막음(읽기 전용). 별도 함수가 아니라 `/api/network-test?type=supabase-keepalive`로 rewrite됨 |
| `/api/render` | GET | Vercel의 SPA HTML·SEO 렌더 진입점 |

**함수 개수 제한**: Vercel Hobby 플랜은 배포 하나에 서버리스 함수를 12개까지만 허용하고, `api/` 아래에서 `_lib/`을 뺀 `.js` 파일 하나가 함수 하나입니다. 현재 정확히 12개(`render`, `network-test`, `guild`, `auth/*` 4개, `admin/*` 5개)라서 새 파일을 추가하면 배포가 실패합니다(2026-11-06에 `api/supabase-keepalive.js`를 추가했다가 실제로 실패). 새 API는 로직을 `api/_lib/`에 두고 기존 함수에서 분기하거나, `vercel.json` rewrite로 기존 함수에 연결합니다.

`/api/guild`는 Vercel 함수 수를 늘리지 않도록 여러 기능을 한 핸들러에 모읍니다. `resource`는 `guilds`, `meta`, `overview`, `config`, `warnings`, `streamalert`, `profile`, `premium`, `ban`, `kick`, `maishift-login`, `maishift-callback` 중 하나이며(마지막 둘은 서버가 아니라 봇이 준 서명 링크 기준으로 동작하는 maishift 연결), 일부 쓰기 동작은 JSON 본문의 `section`, `field` 또는 `action`으로 다시 나뉩니다.

새 서버리스 핸들러를 추가하면 Vercel의 `api/` 파일만 만들고 끝내지 말고, 로컬 개발과 `npm start`에서도 같은 동작을 하도록 `server/index.js`에 import와 Express 라우트를 추가해야 합니다.

### 인증·권한 흐름

1. 로그인 버튼이 Cloudflare Turnstile 토큰을 `/api/auth/discord/login`에 전달합니다. 확인 창(`DiscordLoginButton`)은 `createPortal`로 버튼이 속한 `.chiyumi-app` 루트에 띄웁니다. 헤더처럼 `backdrop-filter`가 걸린 조상 안에 두면 `position: fixed`가 그 조상 기준이 되어 창이 화면 위쪽에 붙기 때문입니다.
2. 서버가 Discord OAuth의 `identify guilds` 범위로 인증하고 사용자 정보와 access token을 JWT에 담습니다.
3. JWT는 `fdt_session`이라는 HTTP-only, SameSite=Lax 쿠키로 최대 7일 보관되며 프로덕션에서는 Secure가 적용됩니다. 로그인 시작 때 `next`가 있으면 5분짜리 `fdt_login_next` 쿠키에 담았다가 콜백이 그 경로(`?login=…` 붙임)로 보내고 지웁니다. 없으면 치유미 홈(`/DiscordBot/Chiyumi`)으로 갑니다.
4. 관리자 API는 세션 사용자 ID가 `ADMIN_DISCORD_IDS` 또는 SFTP의 웹 관리자 목록에 있는지 확인합니다.
5. 길드 API는 로그인 사용자가 Discord에서 필요한 권한을 가졌고 Chiyumi 봇이 해당 길드에 참가했는지 확인합니다. 일반 설정은 `MANAGE_GUILD`, 차단·추방은 각각 해당 Discord 권한이 필요합니다.

rate limit과 일부 Discord·통계·Sheet 캐시는 프로세스 메모리 기반입니다. 서버리스 인스턴스 전체가 공유하는 영속 제한이나 캐시로 간주하면 안 됩니다.

## 6. 데이터와 외부 서비스

Chiyumi 관리 데이터는 별도 봇 서버의 JSON 파일을 SFTP로 읽고 씁니다.

| 원격 파일 | 용도 |
| --- | --- |
| `data/webAdmins.json` | 추가 웹 관리자 |
| `data/restrictions.json` | 이용 제한 |
| `data/credits.json` | 코인 잔액 |
| `data/guildConfig.json` | 길드별 기능 설정 (봇 전용 `aiChannelIds`: `/유미채널설정`으로 지정한 AI 대화 허용 채널 ID 배열, `levelUpEnabled`: `/레벨업알림설정`의 알림 켜짐 여부(없으면 `levelUpChannelId`·`levelUpMessage`가 있을 때 켜짐으로 봄). 웹은 둘 다 읽지 않지만 `patchGuild`가 기존 키를 보존하므로 덮어쓰지 않음. 입퇴장 이미지 카드: `welcomeOptions.joinCard`·`leaveCard`(켜면 그 알림을 글·임베드 없이 카드 이미지 한 장으로 보냄 — 입퇴장 문구와 켜 둔 정보 표시도 카드 안에 그림, 기본 false), `welcomeCard` `{theme: cream|pink|night|mint|sakura|snow|party|starry|constellation|balloon, joinTitle, joinSub, leaveTitle, leaveSub}`(앞 네 개는 무료 기본 테마, 뒤 여섯 개는 유료 움직이는 GIF 템플릿 — 봇이 `welcome-card.gif`로 보냄, 프로필에 고양이 귀·도는 반짝이·통통 스티커·제목 위 빛이 붙음. 움직이는 배경은 구글 공유 드라이브 「Chiyumi Bot › 입퇴장 카드 GIF 템플릿」(안내.txt · 미리보기/ · v2 데이터/)에 미리 만들어 두고 봇이 받아 쓴다 — 봇 `welcomeGifPack.js`·`scripts/welcome-gif-packs.js`, 문구 60자, {이름} {서버} {인원}, 없는 키는 기본값 — 제목 기본 「환영해요!」·「안녕히 가세요」, 작은 문구 joinSub·leaveSub 기본은 빈 값이라 안 그림. 카드 모양: 왼쪽 큰 프로필, 오른쪽 제목·이름·「N번째 멤버!」/「함께한 지 N일」 스티커, 아래 말풍선(입퇴장 문구)·아이콘 정보 칩) — 웹 `POST /api/guild?resource=config` `section: welcome, field: card`가 `sanitizeWelcomeCard`로 정리해 저장, 봇 /입퇴장 「카드 꾸미기」와 같은 값) |
| `data/warnings.json` | 길드별 사용자 경고 |
| `data/streamAlerts.json` | 방송 알림 (봇 전용 키 `offlineChecks`: 방송 종료 확인 횟수, `uploadWaits`: 공개 대기·읽기 실패 영상 ID별 재확인 횟수. 웹 `updateAlert`는 `Object.assign`이라 보존됨. 유튜브는 라이브·업로드 모두 UC 채널 ID로 저장. 라이브 알림의 `card` = `{ enabled, category, tags, image, color("#RRGGBB"), button }` — 없거나 빠진 값은 켜짐·플랫폼 기본색·「바로가기」, 웹은 `sanitizeCard`로 기본값과 다른 값만 저장). 보낸 알림 기록은 봇 전용 `data/streamAlertSent.json`에 따로 두며 웹은 건드리지 않음 |
| `data/levels.json`, `data/voiceTime.json`, `data/claims.json` | 활동·출석 통계 |
| `data/presence.json` | 길드 온라인 인원 이력 |

이 파일은 Chiyumi 봇과 웹이 공유합니다. 필드명이나 중첩 구조를 바꿀 때는 봇 저장소의 읽기·쓰기 코드와 호환성을 함께 확인해야 합니다. 현재 웹 측 쓰기는 JSON 전체를 읽고 수정해 다시 올리는 방식이므로, 동시 쓰기나 스키마 마이그레이션에는 특히 주의합니다.

그 밖의 연동은 다음과 같습니다.

- Google AdSense: 게시자 ID `ca-pub-3540218323238951`(공개 값). `index.html`의 `google-adsense-account` 메타와 `adsbygoogle.js` 스크립트가 모든 페이지에 들어가고, `public/ads.txt`가 같은 ID를 선언합니다. 2026-11-18 사이트 연결을 위해 넣었고 심사 승인 전에는 광고가 나오지 않습니다. 광고 단위(배너 자리)는 승인 후 추가합니다. AdSense 정책상 `/privacy`의 광고 쿠키 안내를 유지하고, 사이트가 처리하는 정보가 바뀌면 그 페이지와 최종 수정일을 함께 고칩니다. `vercel.json`에는 스크립트를 막는 CSP가 없습니다(CSP를 추가하면 `pagead2.googlesyndication.com` 등 Google 광고 도메인을 허용해야 함).
- Riot Developer Portal: 심사 담당자가 볼 공개 시연 페이지는 `/DiscordBot/Chiyumi/valorant`. 발로란트 Production 키는 승인 후 30일 안에 RSO(Riot 계정 로그인 동의)를 붙여야 키가 유지되므로, 승인되면 fehe.dev 계정 연결 화면과 봇의 연결된 계정만 조회하는 흐름을 바로 만든다.
- Riot Developer Portal 사이트 확인: Production 키를 신청하면 Riot이 Product URL 아래 `riot.txt`(확인 코드 한 줄, 줄바꿈 없음)를 요구한다. 롤 앱(911851, Product URL `/DiscordBot/Chiyumi`)은 `public/DiscordBot/Chiyumi/riot.txt`, 발로란트 앱(911927, Product URL `/DiscordBot/Chiyumi/valorant`)은 `public/DiscordBot/Chiyumi/valorant/riot.txt`이고 둘 다 그룹 FeheDeveloperTeam이다. 정적 파일이라 `/api/render` rewrite보다 먼저 전송된다. 심사가 끝날 때까지 지우지 않는다. 페이지 경로와 같은 이름의 폴더가 `dist`에 생기므로, `server/index.js`의 `express.static`은 `redirect: false`로 두어 `/DiscordBot/Chiyumi/valorant`가 끝에 `/`를 붙인 주소로 301 되지 않게 한다.
- maishift(maimai.shiftpsh.com): 봇 `/전적검색` → 아케이드 게임 → 마이마이 DX가 이 maimai DX 기록 사이트의 공식 API로 연결한 계정의 공개 프로필·레이팅 대상곡을 읽는다. 연결(본인 확인)은 사이트가 맡는다(`api/_lib/maishiftLink.js`, 함수 수 제한 때문에 `/api/guild`에 붙임): 봇이 디스코드 유저 ID·이름을 `MAISHIFT_LINK_SECRET`(봇·사이트 같은 값)으로 서명한 15분짜리 링크 `?resource=maishift-login&t=…`를 주면, 사이트가 서명을 확인하고 PKCE·state를 10분 쿠키(`fdt_maishift_oauth`, 같은 비밀로 서명)에 담아 maishift 동의 화면(`/oauth/authorize`, `client_id`=`MAISHIFT_CLIENT_ID`, 범위 `profile`)으로 보낸다. 돌아온 `?resource=maishift-callback`(maishift 앱 설정에 등록한 리디렉션 URI와 글자까지 같아야 함, `MAISHIFT_REDIRECT_URI`)에서 코드를 `/api/oauth/token`(헤더 `X-API-Key`=`MAISHIFT_API_KEY`)으로 바꾸고 `/api/v1/me`로 핸들·플레이어 ID를 확인한 뒤 토큰은 `/api/oauth/revoke`로 바로 폐기한다(토큰 저장 안 함). 결과는 같은 시트의 「maishift연결」 탭(`디스코드ID | 디스코드 이름 | maishift 핸들 | 연결 일시 | maishift 플레이어ID`)에 적고 짧은 안내 HTML을 보여 준다. 봇은 이 탭을 1분마다(「연결했어요」 버튼이면 바로) 읽고, 「연결 해제」로 줄을 지운다. maishift OAuth는 앱을 만든 사람의 maishift 프로필이 공개여야 동작한다. 치유미는 SEGA 사이트에 접속하지 않는다. 치유미 소개·약관 7항·개인정보(수집 항목·제3자 전달·삭제)·오류 코드(STATS-009 연결한 계정 기록 없음, STATS-010 비공개 프로필, STATS-011 멤버 미연결)를 봇과 맞춘다(영어판 포함). maishift 개발자 약관상 비상업 이용·출처와 비공식 표시·연결 해제 시 데이터 삭제가 조건이다
- ChuniSupport(chunisupport.net): 봇 `/전적검색` → 아케이드 게임 → 츄니즘이 이 CHUNITHM 기록 사이트의 공개 API(`api.chunisupport.net/v1`, 봇 `.env`의 `CHUNISUPPORT_API_TOKEN`)로 레이팅 대상곡(베스트 30·신곡 20)과 플레이어 정보를 읽는다. 사이트 쪽 코드는 없다. ChuniSupport에는 본인 확인 수단이 없어 봇의 유저명 입력 창에서 연결하고, 봇이 같은 시트의 「ChuniSupport연결」 탭(`디스코드ID | 디스코드 이름 | ChuniSupport 유저명 | 연결 일시`)에 적는다(「연결 해제」로 줄 삭제). 약관상 무료·비영리 용도만 허용되므로 유료 기능에 묶지 않는다. 치유미 소개·약관 7항·개인정보(한/영)·오류 코드(STATS-011 멤버 미연결, STATS-012 유저 없음·비공개)를 봇과 맞춘다
- Discord REST API: 사용자·길드·채널·역할 조회와 관리 동작
- Google Sheets API: 서비스 계정으로 관리자용 Sheet 읽기(`googleSheets.js`, 읽기 전용). 유료 기능(봇 프로필·입퇴장 카드 테마)은 같은 시트를 DB로 쓰며 `premiumSheets.js`가 쓰기 권한으로 따로 접근한다.
  - 「유료이용권」 탭: `서버ID | 서버이름 | 상품 | 시작일 | 만료일 | 메모`. 개발자 관리자 화면 `/admin/premium`에서 주면 서버·상품마다 한 줄로 정리해 적고(같은 서버·상품의 다른 줄은 지움, 메모에 지급·연장·해지한 관리자 이름과 날짜를 덧붙여 400자까지 보관), 시트에서 직접 적어도 된다. 만료일 칸에 `영구`라고 적으면 기간 없는 이용권이다. 상품은 `봇프로필`(빈 칸도 봇프로필)과 `입퇴장카드`(입퇴장 카드의 벚꽃 핑크·밤하늘·민트 테마)이고 상품마다 따로 센다. 만료일 당일(KST)까지 유효, 같은 서버·상품 행이 여럿이면 영구 > 가장 늦은 만료일 순으로 쓴다. 날짜는 `2026-12-24`·`2026. 12. 24` 모두 읽는다. 탭을 처음 만들 때 A열(서버ID)을 텍스트 서식으로 두므로 18~19자리 ID가 지수 표기로 깨지지 않는다.
  - 「일정표이용권」 탭(`api/_lib/schedulePass.js`): `디스코드ID | 디스코드 이름 | 시작일 | 만료일 | 메모 | 선물 메시지 | 선물 확인`(예전 5칸 탭은 처음 쓸 때 머리줄 두 칸을 덧붙임, 선물 확인이 비어 있고 이용 중이면 선물 알림을 띄움). 방송 일정표 프리미엄 편집기 이용권으로 서버가 아니라 사용자 단위입니다. 관리자 화면 `/admin/premium/stream-schedule`에서 주면 사용자마다 한 줄로 정리해 적고(이름은 Discord에서 조회, 메모에 관리자 이름·날짜를 덧붙임), 탭이 없으면 처음 쓸 때 만듭니다. 만료일 `영구`·날짜 읽기·만료일 당일(KST)까지 유효 규칙은 「유료이용권」 탭과 같습니다(`premiumSheets.js`의 함수를 같이 씀).
  - 「일정표선물코드」 탭(`api/_lib/schedulePass.js`): `코드 | 기간 | 남은 횟수 | 코드 만료일 | 만든 날 | 만든 사람 | 사용한 사람 | 메모`. 기간은 `N개월` 또는 `영구`, 중지하면 남은 횟수를 0으로 바꿉니다. 사용한 사람 칸에 Discord ID를 쉼표로 쌓아 같은 사람의 두 번 사용을 막습니다. 두 탭 모두 봇은 읽지 않습니다.
  - 「일정표저장」 탭(`api/_lib/scheduleQuota.js`): `디스코드ID | 디스코드 이름 | 마지막 저장 일시 | 저장 횟수 | 최근 저장 일시`. 방송 일정표 메이커의 저장 횟수 기록입니다(체험 7일에 1번, 로그인 7일에 5번). 「최근 저장 일시」는 최근 7일 안의 저장 시각을 쉼표로 이은 것이고(E열이 비어 있는 예전 줄은 「마지막 저장 일시」만 봄), 로그인하지 않은 체험은 A열에 `guest:무작위ID`, 이름에 「(로그인 안 한 체험)」을 적으며 새 체험 기록은 7일 넘게 저장하지 않은 체험 줄을 덮어씁니다. 시각은 KST `YYYY-MM-DD HH:mm:ss` 글자로 적고, 이용권이 있는 계정은 기록하지 않습니다. 사용자마다 한 줄이며 탭이 없으면 처음 쓸 때 만듭니다.
  - 입퇴장카드 이용권: 웹 `GET /api/guild?resource=premium`이 `{ welcomeCard }` 이용권 상태를 내려 주고(입퇴장 카드 꾸미기 화면의 테마 잠금·이용권 표시, 입퇴장 화면 배너), `welcome.card` 저장은 기본 테마 4가지(크림·벚꽃 핑크·밤하늘·민트, `api/guild.js` `FREE_CARD_THEMES`)가 아닌 테마(GIF 템플릿)면 이용권을 확인해 없으면 403(WELCOME-003). 봇은 카드를 그릴 때 이용권(서버별 5분 기억, 시트 오류 땐 막지 않음)이 없으면 저장된 GIF 템플릿 대신 크림으로 그리고, /입퇴장 「카드 꾸미기」에서도 같은 규칙으로 막는다. 저장된 테마는 남겨 다시 이용하면 돌아온다.
  - 「봇프로필」 탭: `서버ID | 서버이름 | 별명 | 소개글 | 프로필 사진 | 배너 | 상태 | 마지막 변경자ID | 마지막 변경 일시`. 설정 화면이 적용할 때마다 적고(상태 `적용중`·`기본으로 되돌림`), 봇이 30분마다 이용권이 끝난 `적용중` 서버를 기본 프로필로 되돌린 뒤 `만료로 해제`로 바꾼다. 이미지는 저장하지 않고 설정 여부만 적는다.
  - 실제 적용은 `api/_lib/botProfile.js`가 디스코드 `PATCH /guilds/{id}/members/@me`(nick·avatar·banner·bio, null이면 기본값)로 한다. 이미지는 브라우저에서 프로필 사진 512×512 PNG, 배너 960×384 JPEG로 잘라 줄이고, 움직이는 GIF는 3MB까지 그대로 보낸다(서버도 3MB·PNG/JPEG/GIF만 허용, 로컬 `express.json` 한도 4.5mb). 이름은 32자, 소개글은 190자까지이고 discord·디스코드·clyde·@everyone·@here가 든 이름은 막는다. 탭 이름·컬럼 순서를 바꾸면 봇 `src/utils/premium.js`도 함께 고친다.
- Cloudflare Turnstile: Discord 로그인 전 사람 확인
- Supabase: Fehe 오늘 방문자 수와 상태 화면의 연결 확인
- YouTube Data API와 iframe API: Fehe YouTube·음악 기능. 채널 링크는 `@페헤_Dev`(URL에는 `@%ED%8E%98%ED%97%A4_Dev`로 인코딩, 예전 `@fehe1234`는 없어짐)이고 API가 쓰는 채널 ID `UCY0LBUJ0a7JCBkkQ_ux0kew`는 그대로입니다(Header·HomePage·YoutubePage의 링크를 함께 고침)
- ipify: Fehe 상태 화면의 외부 연결 확인

Fehe의 YouTube API 키는 현재 `YoutubePage.jsx`, `StatusPage.jsx`의 클라이언트 코드에 들어 있습니다. 환경 변수로 옮길 경우 Vite의 `VITE_` 변수는 최종 번들에 노출된다는 점을 전제로 키 제한과 외부 서비스 설정까지 함께 변경해야 합니다. (Fehe는 예전에 Firebase를 썼지만 2026-10에 모두 걷어냈습니다. 쓰이지 않던 새 버전 알림 배너도 함께 지웠습니다.)

Fehe 오늘 방문자 수(`src/member/fehe/components/VisitorCount/`)는 Supabase의 `fehe_daily_visitors` 테이블에 한국 날짜 기준으로 셉니다. 호출은 `src/member/fehe/supabase.js`가 라이브러리 없이 REST의 RPC로 하며, 브라우저용 공개 키(`VITE_SUPABASE_ANON_KEY`)만 씁니다. 브라우저는 테이블에 직접 접근할 수 없고(RLS, 정책 없음) 아래 두 `security definer` 함수만 부를 수 있습니다.

- `fehe_count_visit()`: 오늘 방문을 1 올리고 올린 뒤의 숫자를 돌려줌
- `fehe_visitors_today()`: 오늘 숫자만 읽음(상태 화면 확인용도 이것을 써서 확인 때문에 숫자가 오르지 않음)

날짜는 브라우저가 보내지 않고 DB가 `Asia/Seoul` 기준으로 정하므로 다른 날짜의 숫자를 바꿀 수 없고, 한 번 호출에 정확히 1만 오릅니다. 같은 브라우저는 `localStorage`의 `fehe-visit-day`로 하루 한 번만 세고, 보고 있는 동안 1분마다 다시 읽습니다. 환경 변수가 없거나 호출이 실패하면 아무것도 표시하지 않습니다. 테이블과 함수는 저장소의 `supabase/fehe_visitors.sql`을 Supabase SQL Editor에서 실행해 만듭니다(다시 실행해도 안전). 이 Supabase 프로젝트는 페헤 자기소개 전용이며, 다른 서비스(치유미 등)와 연결하지 않습니다.

일시정지 방지: Supabase 무료 플랜은 7일 동안 활동이 없으면 프로젝트를 일시정지합니다. 방문이 뜸해도 멈추지 않도록 `vercel.json`의 `crons`가 매일 18:00 UTC(한국 새벽 3시)에 `/api/supabase-keepalive`를 부르고, `vercel.json` rewrite가 이 요청을 `api/network-test.js`의 `type=supabase-keepalive` 분기로 보내고, 그 분기의 `api/_lib/supabaseKeepalive.js`가 `fehe_visitors_today()`를 한 번 호출해 실제 DB 쿼리를 일으킵니다. 읽기 전용이라 방문자 숫자는 오르지 않습니다. 같은 공개 키 환경 변수를 서버에서 읽으며, `CRON_SECRET`을 설정하면 Vercel Cron이 보내는 `Authorization: Bearer` 값이 맞을 때만 응답합니다(설정하지 않아도 동작). Vercel Hobby 플랜의 Cron은 하루 한 번까지이고 실행 시각은 그 시간대 안에서 조금 밀릴 수 있어도 7일 기준에는 충분합니다. 실행 기록은 Vercel 대시보드의 Settings → Cron Jobs와 함수 로그에서 봅니다. 이미 일시정지된 프로젝트는 이 호출로 깨어나지 않으니 Supabase 대시보드에서 직접 재개합니다. 로컬에서는 `server/index.js`에도 같은 경로가 연결돼 있어 `curl localhost:3000/api/supabase-keepalive`로 확인할 수 있습니다.

방문자 수가 보이지 않을 때: 브라우저 개발자 도구의 네트워크 탭에서 `rpc/fehe_count_visit` 응답을 봅니다. `404`에 `PGRST202`(함수 없음)나 `PGRST205`(테이블 없음)가 오면, 배포 환경 변수 `VITE_SUPABASE_URL`이 가리키는 프로젝트에 SQL이 실행되지 않은 것입니다. 그 프로젝트의 SQL Editor에서 `supabase/fehe_visitors.sql`을 실행하면 코드 변경이나 재배포 없이 바로 돌아옵니다. Supabase 프로젝트를 새로 만들거나 바꿨다면 SQL도 새 프로젝트에서 다시 실행해야 합니다. `401`이면 공개 키가 틀렸거나 프로젝트가 일시정지된 경우이고, 키를 바꾼 뒤에는 Vite 변수가 번들에 들어가므로 다시 배포해야 합니다. (2026-11-06 확인: 운영 번들이 가리키는 프로젝트에 테이블과 함수가 없어 `PGRST202`/`PGRST205`가 났고, 같은 날 SQL을 실행해 복구했습니다.)

## 7. 환경 변수 기준

아래 목록은 현재 소스 코드가 실제로 참조하는 이름을 기준으로 합니다. 값은 문서나 커밋에 기록하지 않습니다. 로컬 템플릿은 저장소 루트의 `.env.example`을 사용합니다.

| 변수 | 필수 범위 | 설명 |
| --- | --- | --- |
| `DISCORD_CLIENT_ID` | Discord 로그인 | OAuth 애플리케이션 ID |
| `DISCORD_CLIENT_SECRET` | Discord 로그인 | OAuth 클라이언트 비밀 값 |
| `DISCORD_SCHEDULE_CLIENT_ID` | 방송 일정표 로그인 | 「방송 일정표 메이커」 OAuth 애플리케이션 ID(봇 없음, `identify`만) |
| `SCHEDULE_PATRON_ROLE_IDS` | 방송 일정표 Patreon 이용권 | 서포트 서버의 Patreon 후원자 역할 ID(쉼표로 여러 개). 비우면 Patreon 이용권 확인을 하지 않습니다 |
| `DISCORD_SCHEDULE_CLIENT_SECRET` | 방송 일정표 로그인 | 위 앱의 클라이언트 비밀 값. ID·비밀 값이 둘 다 있어야 일정표 로그인이 이 앱으로 가고, 없으면 치유미 앱으로 대신합니다 |
| `DISCORD_TOKEN` | Chiyumi 관리 | 봇 REST API 토큰 |
| `SESSION_SECRET` | 로그인 세션 | JWT 서명 키 |
| `ADMIN_DISCORD_IDS` | 관리자 기능 | 쉼표로 구분한 초기 관리자 ID; 비어 있을 수 있음 |
| `VITE_TURNSTILE_SITE_KEY` | 로그인 UI | 브라우저에 포함되는 Turnstile 사이트 키 |
| `TURNSTILE_SECRET_KEY` | 로그인 API | 서버 검증용 Turnstile 비밀 키 |
| `VITE_SUPABASE_URL` | Fehe 방문자 수 | 브라우저에 포함되는 Supabase 프로젝트 URL; 없으면 방문자 수를 숨김 |
| `VITE_SUPABASE_ANON_KEY` | Fehe 방문자 수 | 브라우저용 공개 키(anon/publishable). 비밀 키(service_role)를 넣지 않음 |
| `SFTP_HOST` | Chiyumi 데이터 | SFTP 호스트 |
| `SFTP_PORT` | Chiyumi 데이터 | 포트; 없으면 22 |
| `SFTP_USER` | Chiyumi 데이터 | SFTP 사용자 |
| `SFTP_PASSWORD` | Chiyumi 데이터 | SFTP 비밀번호 |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | 관리자 Sheet | 서비스 계정 이메일 |
| `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY` | 관리자 Sheet | 줄바꿈을 `\\n`으로 저장할 수 있는 개인 키 |
| `GOOGLE_SHEET_ID` | 관리자 Sheet | 읽을 스프레드시트 ID |
| `MAISHIFT_API_KEY` | 치유미 마이마이 DX 연결 | maishift 앱 「치유미」의 API 키(토큰 교환·`/me`·폐기에 `X-API-Key`) |
| `MAISHIFT_CLIENT_ID` | 치유미 마이마이 DX 연결 | maishift 앱의 클라이언트 ID(동의 화면 주소) |
| `MAISHIFT_REDIRECT_URI` | 치유미 마이마이 DX 연결 | maishift 앱에 등록한 리디렉션 URI와 같은 값(`https://www.fehe.dev/api/guild?resource=maishift-callback`) |
| `MAISHIFT_LINK_SECRET` | 치유미 마이마이 DX 연결 | 봇이 주는 연결 링크·쿠키 서명 키. 봇 `.env`와 같은 값 |
| `CRON_SECRET` | Supabase 일시정지 방지(선택) | 설정하면 `/api/supabase-keepalive`가 Vercel Cron의 Bearer 값일 때만 응답 |
| `PORT` | Express | 포트; 없으면 3000 |

`NODE_ENV`는 npm 스크립트가 관리합니다. 로컬 `.env`에 다른 이름이 있더라도 실제 사용 여부는 소스의 `process.env`와 `import.meta.env` 참조를 기준으로 확인합니다.

## 8. 빌드, 배포, SEO

`vercel.json`의 주요 동작은 다음과 같습니다.

- 프레임워크: Vite
- 빌드 결과: `dist/`
- 함수 리전: `icn1`
- `api/render.js`에 `dist/**` 포함
- 기본 보안 헤더 설정
- 실제 API 파일을 제외한 모든 경로를 `/api/render`로 rewrite

`api/render.js`는 빌드된 `index.html`을 프로세스 메모리에 캐시하고 `api/_lib/seoRender.js`를 통해 경로에 맞는 `<title>`, description, Open Graph, Twitter 메타를 치환합니다. `/member/fehe` 문서에는 추가로 `api/_lib/reloadHint.js`가 강력 새로고침 표시와 `Cache-Control: private, no-cache`를 붙입니다(Fehe 인트로 참고). 브라우저 렌더 후에는 `src/components/Seo/Seo.jsx`가 같은 `src/seoData.js`를 사용해 canonical URL과 `og:url`을 포함한 페이지 메타를 갱신합니다.

공개·색인 가능한 경로를 추가하거나 이름을 바꾸면 다음을 함께 검토합니다.

1. 해당 앱의 `<Route>`
2. 헤더·푸터 등 탐색 링크
3. `src/seoData.js`
4. `public/sitemap.xml`
5. 필요 시 `public/robots.txt`와 OG 이미지

검색 노출은 메타 태그보다 실제 화면에 적힌 문장과 제목이 좌우합니다. 그래서 「유튜브 디스코드 서버 구축」·「디스코드 봇 코드 개발」 같은 주력 키워드는 메타에만 두지 않고 홈 제목(`SEO_DATA['/'].title`), 홈 히어로 문구(`src/components/Hero/Hero.jsx`), 홈 이야기 섹션(`src/components/HomeStory/HomeStory.jsx`), 하는 일 페이지(`src/pages/Services/Services.jsx`의 `SERVICES`)에 함께 실어 둡니다. 검색어로는 「유튜브」와 「유튜버」가 따로 쓰이므로, 서비스 이름은 「유튜브 디스코드 서버 구축」으로 두고 대상은 「유튜버·크리에이터」로 적어 두 표현이 모두 문장 안에 자연스럽게 들어가게 합니다. 이 문장을 바꾸면 `src/seoData.js`의 제목·설명, `index.html`의 정적 title·description·og·twitter·keywords·구조화 데이터(`knowsAbout`·`makesOffer`)도 서로 어긋나지 않게 같이 고칩니다 — `index.html`의 정적 기본값은 홈 기준이라 `SEO_DATA['/']`와 같은 문장을 씁니다.

검색 결과에 표시되는 **사이트 이름**은 `index.html`의 `WebSite` 구조화 데이터(`name: FeheDeveloperTeam`, `alternateName: 페헤개발팀·페헤 개발팀·FDT`)로 지정합니다. 이게 없으면 구글이 제목에서 이름을 추측하는데, 홈 제목이 서비스 문구로 시작해서 「유튜브」 같은 엉뚱한 이름이 잡힐 수 있습니다. 한글 팀 이름 검색과 연결되도록 「페헤개발팀」은 별칭뿐 아니라 팀 소개 문장, 푸터 소개 문장, 팀 소개 페이지 설명에도 적어 둡니다. 사이트 이름을 바꿀 때는 `WebSite`·`Organization` 구조화 데이터와 `og:site_name`을 함께 맞춥니다.

`SEO_DATA`에 없는 경로(관리자 화면, 하위 페이지, 404 등)는 서버 렌더링 때 홈 값이 아니라 `FALLBACK_SEO`(제목은 사이트 이름 「FeheDeveloperTeam」)를 씁니다. 홈 제목이 서비스 문구라서, 이런 경로를 공유했을 때 미리보기에 홈 문구가 뜨지 않게 하기 위해서입니다.

## 9. 변경 위치 빠른 찾기

- FDT 공통 레이아웃: `src/App.jsx`, `src/components/Header`, `src/components/Footer`
- 서비스 상태 페이지: `src/pages/Status/` (점검 대상·주기는 `statusMonitor.js`의 `TARGETS`·`POLL_INTERVAL_MS`, 응답 시간 그래프는 `LatencyChart.jsx`)
- 서브앱 진입 시 탭 아이콘 교체: `src/hooks/useFavicon.js` (치유미·Minecraft 위키에 이어 `/member/fehe`도 페헤 프로필 사진을 씁니다)
- FDT 헤더·푸터 공통 메뉴와 연락처: `src/navLinks.js` (`NAV_LINKS`·`CONTACT_EMAIL`·`DISCORD_INVITE`를 헤더, 푸터, 문의 페이지가 함께 참조하므로 한 곳만 고치면 된다)
- FDT 메인 인라인 아이콘: `src/components/icons/icons.jsx`
- FDT 홈 이야기 섹션: `src/components/HomeStory/` (서버 구축 → 봇 개발 → 점선 길을 따라 놓인 웹 서비스 → 팀과 운영 시간 순서. 문구는 치유미의 실제 명령어, 이 사이트에 실제로 있는 웹 서비스, 실제 운영 시간처럼 확인 가능한 사실만 쓴다)
- FDT 팀 소개 멤버 데이터: `src/pages/About/About.jsx`의 `MEMBERS` (이름·직책·역할·이메일·프로필 사진·개인 페이지 링크)
- 팀원 프로필 사진: `src/assets/images/team/` (`<이름>_original.png`은 원본, `<이름>.png`은 아바타용 400×400 정사각 크롭본. 멤버 개인 페이지에서 쓰고, `/about`은 `src/assets/images/site/`의 큰 그림을 쓴다)
- FDT SEO 기준 데이터: `src/seoData.js`
- 홈 히어로 문구: `src/components/Hero/Hero.jsx` · 그 아래 이야기 섹션 문구: `src/components/HomeStory/HomeStory.jsx`
- 하는 일 페이지(`/services`): `src/pages/Services/Services.jsx` (`SERVICES`는 별자리 선으로 이어진 목록이며 선 위치가 맞도록 넓은 화면의 줄 높이가 고정돼 있다. `PROCESS`는 위로 올라가는 길, `STACK`은 육각형 묶음. 기술 옆 짧은 설명은 기술 자체의 성격만 적는다)
- 프로젝트 페이지(`/projects`): `src/pages/Projects/Projects.jsx` (탭 아래에 프로젝트마다 화면 전체 폭의 무대를 하나씩 둔다. 그림은 `components/ProjectArt/`)
- 검색 키워드·구조화 데이터: `index.html`의 `keywords` 메타와 `application/ld+json`
- Chiyumi 프런트 API 래퍼: `src/DiscordBot/Chiyumi/pages/adminApi.js`, `guildApi.js`
- Discord 인증·세션: `api/_lib/discordAuth.js`
- 관리자 권한: `api/_lib/adminAuth.js`, `api/_lib/admins.js`
- 길드 권한: `api/_lib/guildAuth.js`
- SFTP 접근 공통부: `api/_lib/sftpClient.js`
- 네트워크 진단 계산: `src/utility/NetworkTest/networkDiagnostics.js`
- 수능 시행일·성적 통지일·시간표: `src/utility/Suneung/suneungDates.js`의 `CONFIRMED` (화면 부품은 `components/`의 `CountdownHero`·`Timetable`·`UpcomingList`·`ExamFinder`. 디자인은 시험지·수험표의 종이색과 OMR 붉은 잉크, 어두운 모드(기기 설정 또는 화면 설정)에서는 어두운 톤, 강조색은 화면 설정에서 바꿀 수 있음)
- 방송 일정표 템플릿·자캐 자리: `src/utility/StreamSchedule/templates/registry.js`, `templates/ScheduleImage.jsx`의 `CHAR_FRAMES`·`composeFrame`·`Watermark`, 미리보기 손잡이 `components/CharGrab.jsx`, 계절·자연 테마 `templates/Nature.jsx`(`Ambient`·`NatureFront`), 스포츠 `templates/Sports.jsx`, 게임·스포츠 깊이 `templates/Depth.jsx` / 로그인·저장 횟수: `account.js`, `components/Stage.jsx`, `api/_lib/scheduleQuota.js` / 프리미엄 편집기: `pages/EditorPage.jsx`(잠금), `editor/EditorWorkspace.jsx`, `editor/`(`Canvas`·`Inspector`·`Panels`·`ElementView`·`editorDoc`·`paint`·`shapes`·`tools`) / 이용권·선물: `api/_lib/schedulePass.js`, `components/Premium.jsx`(`RedeemBox`·`GiftNotice`), 운영자 화면 `pages/AdminPage.jsx`
- Minecraft Java 문서: `src/wiki/Minecraft/javaWikiData.js`
- Fehe 음악 재생 목록: `src/member/fehe/components/MusicPlayer/MusicPlayer.jsx`의 `TRACKS` (YouTube IFrame Player로 영상을 그대로 재생하므로 항목에는 영상 ID와 표시용 제목·아티스트만 둔다. **등록한 최신 순으로 정렬하므로 새 곡은 배열 맨 위에 넣고**, 목록 첫 곡이 처음 재생된다. 곡이 끝나면 다음 곡으로 넘어가고 마지막 곡 뒤에는 처음으로 돌아간다. 재생바 아래 가운데의 반복 버튼을 켜면 지금 곡만 반복한다. 칸을 넘치는 제목은 `ScrollingText`가 실제 넘치는 길이를 재서 천천히 왕복하며 끝까지 보여 주고, 마우스를 올리면 멈추며, 움직임 줄이기 설정에서는 말줄임표와 툴팁으로 대신한다. 볼륨 슬라이더는 상시 노출하지 않고, 상단 볼륨 버튼을 누르면 그 버튼 바로 위에 세로 슬라이더가 뜬다(`absolute`라 카드 높이를 밀지 않고 위로 열려 진행바를 가리지 않는다. 바깥 클릭이나 ESC로 닫힌다). 720px 이하에서는 카드가 화면을 크게 가려서 원형 버튼으로 접어 두고 눌러야 펼쳐진다 — 카드는 `hidden` 속성 대신 조건부 렌더링으로 감춘다. `.music-card`의 `display: flex`가 UA 스타일시트의 `[hidden]`을 이기기 때문이다. YouTube 플레이어 컨테이너는 카드 밖에 있어 접어도 재생이 끊기지 않는다)
- Fehe 배경 화면(설산·눈보라): `src/member/fehe/components/BgDeco/` (산맥 실루엣은 `RIDGES`의 SVG path, 눈을 뺀 풍경은 `Scenery`로 꺼내 인트로와 함께 씀)
- Fehe 첫 진입 인트로: `src/member/fehe/components/IntroSplash/` (제목 카드는 JSX의 `.intro-card`, 띄울지 여부는 `shouldPlayIntro`, 풍경이 드러나는 시각은 `REVEAL_AT`, 버튼이 나오는 시각은 `ENTER_AT`) · 강력 새로고침 판별: `api/_lib/reloadHint.js` · 처음 불러온 위치 기록: `src/initialLocation.js`
- 유키하 자기소개 외부 주소: `src/externalLinks.js`의 `YUKIHA_PROFILE_URL` + `vercel.json`의 `redirects`, 나츠미 클라우드 링크는 같은 파일의 `NATSUMI_CLOUD_URL` (팀 소개 카드 링크 목록은 `src/pages/About/About.jsx`의 `links`) (예전 페이지 파일 `src/member/yukiha/`는 라우트에서 끊긴 채 보관)
- Fehe 자기소개·경력·기술 데이터: `src/member/fehe/pages/HomePage/HomePage.jsx` (경력 항목의 `note`는 본문 아래 코드 주석(`// …`)처럼 작게 붙는 안내로, 전문대학교 항목은 학교·학과 이름을 졸업 후 공개한다는 안내에 쓰고 본문에는 「컴퓨터 계열 학과」로만 적는다. `duties`는 「라벨 + 설명」 한 줄씩, `works`는 분야별로 묶은 작업 목록이다. 각 작업은 `title`과 선택 항목 `org`(작업한 곳·대상)로 표시한다(지금은 `works`를 쓰는 항목이 없음 — 예전 「(주)라함 국가근로장학생」 카드는 2026-12-29에 뺐다). 넓은 화면에서는 분야가 왼쪽 열, 540px 이하에서는 작업 위로 올라간다. `SKILLS`(기술 스택)는 종류별 10분야(언어·프레임워크·라이브러리·DB·클라우드·서버 / OS·AI·도구·하드웨어·IDE / 에디터)로 나누고, React처럼 라이브러리는 「라이브러리」, Next.js·Spring Boot처럼 프레임워크는 「프레임워크」에 둔다. 배지에는 괄호 설명 없이 이름만 짧게 적는다(예: Ubuntu는 `Ubuntu 26.04` 하나). 분야마다 `cls`로 `HomePage.css`의 `.skill-badge.<cls>` 색을 고르며, 새 분야를 만들면 색 클래스도 함께 추가한다. `youtube`(`href`, `label`)는 카드 아래에 빨간 YouTube 바로가기 버튼을 붙이며, 2026. 11. 10부터 운영하는 AI 동물 쇼츠 채널 「물음표 동물원」(`@mureumpyo_zoo`) 항목에 쓴다)
- 배포 설정: `vercel.json`
- 페헤 3D 캐릭터 작업 파일: 저장소 밖 `E:\Cording\React\fdt-homepage-보관\3d-work\`로 옮겼다(2026-12-16, 예전 Vercel CLI 연결 정보 `.vercel/`도 같은 곳). 저장소 폴더는 GitHub과 같은 내용만 두고(`.claude/`, `.env`, `node_modules/`는 예외), 결과물은 Google Drive에서 관리한다. `.gitignore`의 `/3d-work/`·`.vercel` 줄은 다시 생겨도 올라가지 않게 남겨 둔다.

## 10. 문서 유지 체크리스트

- 의존성·Node 버전·npm 스크립트가 바뀌면 `README.md`의 시작 방법과 명령어를 갱신합니다.
- 라우트·API resource가 바뀌면 이 문서의 표와 SEO 체크리스트를 갱신합니다.
- 메뉴 구성이나 연락처(이메일·Discord 초대)가 바뀌면 `src/navLinks.js`만 고칩니다. 헤더·푸터·문의 페이지가 이 값을 함께 씁니다.
- 새 환경 변수를 추가하면 값 없이 이름과 역할만 문서화합니다.
- SFTP 파일이나 스키마가 바뀌면 공유 데이터 표와 봇 저장소 호환성을 갱신합니다.
- 로고 파일을 교체하면 `src/assets/images/logo/README.md`와 실제 import를 함께 확인합니다.
- 팀원 프로필 사진을 추가·교체하면 원본과 크롭본을 `src/assets/images/team/`에 함께 두고 `src/pages/About/About.jsx`의 import를 확인합니다.

## 11. 작업 완료 절차

모든 작업은 다음 순서를 완료해야 끝난 것으로 봅니다.

1. 변경된 코드와 실제 동작에 맞게 `README.md`, 이 가이드 및 관련 영역 문서를 최신화합니다.
2. 변경 범위에 맞는 검사와 기본 `npm run lint`, `npm run build`를 통과시킵니다.
3. 비밀 값과 생성물 등 의도하지 않은 파일이 포함되지 않았는지 Git diff를 검토합니다.
4. 변경 사항을 커밋하고 현재 브랜치에 설정된 GitHub upstream으로 push합니다.

GitHub push에 실패하면 작업이 원격에 반영됐다고 안내하지 말고, 실패 원인과 필요한 후속 조치를 명시합니다.
