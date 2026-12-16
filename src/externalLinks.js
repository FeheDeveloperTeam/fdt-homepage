// 사이트 밖으로 나가는 멤버 관련 주소(자기소개·프로젝트).
// 유키하 자기소개는 유키하가 직접 만든 외부 사이트로 옮겼다. 예전 /member/yukiha 페이지 파일(src/member/yukiha/)은
// 남겨 두되 라우트에서 끊고, /member/yukiha로 들어오면 이 주소로 보낸다(vercel.json redirects·server/index.js도 같은 주소).
export const YUKIHA_PROFILE_URL = 'https://yukiha.hatsuki7777.chatgpt.site/'

// 유키하가 만든 게임 팬 허브 「나츠미 클라우드」. 팀 소개 유키하 카드에서 자기소개 링크 아래에 건다.
export const NATSUMI_CLOUD_URL = 'https://natsumi-cloud-1071d1c7.base44.app/'
