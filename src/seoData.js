import { JAVA_WIKI } from './wiki/Minecraft/javaWikiData.js'
import { suneungSeo } from './utility/Suneung/suneungSeo.js'

const SITE_NAME = 'FeheDeveloperTeam'
export const SITE_URL = 'https://www.fehe.dev'

export const SEO_DATA = {
  // 검색 결과 제목은 노출에 가장 큰 영향을 주므로 홈에는 주력 서비스 문구를 둔다.
  // 문구를 바꾸면 index.html의 정적 title·description·og·twitter 값도 함께 맞춘다.
  '/': {
    title: '유튜브 디스코드 서버 구축 · 디스코드 봇 개발',
    description: '유튜브 디스코드 서버 구축부터 디스코드 봇 코드 개발까지 도와드립니다. 유튜버·크리에이터 팬 커뮤니티에 필요한 인증·티켓·로그·미니게임 봇과 관리 대시보드를 기획부터 운영까지 직접 만드는 개발팀 FDT입니다.',
  },
  '/about': {
    title: '팀 소개',
    description: '디스코드 봇과 웹 서비스를 직접 기획하고 만드는 페헤개발팀 FeheDeveloperTeam(FDT)의 팀원을 소개합니다.',
  },
  '/services': {
    title: '하는 일 & 기술 스택',
    description: '유튜브 디스코드 서버 구축, 디스코드 봇 코드 개발, 봇 대시보드와 웹사이트 제작까지 FDT가 하는 일과 기술 스택을 소개합니다.',
  },
  '/projects': {
    title: '프로젝트',
    description: 'FDT가 직접 운영하는 디스코드 봇 치유미(Chiyumi)를 소개합니다.',
  },
  '/projects/discord-bot': {
    title: '디스코드 봇 프로젝트',
    description: 'FDT가 직접 운영하는 디스코드 봇 치유미(Chiyumi)를 소개합니다.',
  },
  '/projects/general': {
    title: '일반 프로젝트',
    description: 'FDT가 직접 만든 네트워크 테스트, 수능 D-Day 타이머 등 웹 유틸리티를 소개합니다.',
  },
  '/projects/wiki': {
    title: '위키',
    description: 'FDT가 직접 만든 위키를 소개합니다.',
  },
  '/contact': {
    title: '문의',
    description: 'FeheDeveloperTeam(FDT)에 문의하거나 커뮤니티에 참여해보세요. Discord와 이메일로 연락하실 수 있습니다.',
  },
  '/member/fehe': {
    title: '페헤',
    description: 'FeheDeveloperTeam(FDT) 팀장 페헤의 자기소개 페이지입니다.',
    image: `${SITE_URL}/og-fehe-banner.png`,
    imageWidth: 1200,
    imageHeight: 630,
    imageAlt: '페헤 소개 배너',
  },
  '/privacy': {
    title: '개인정보 처리방침',
    description: 'FeheDeveloperTeam(페헤개발팀) 웹사이트 www.fehe.dev의 개인정보 처리방침입니다. 접속 기록, 방문 통계, 쿠키와 Google AdSense 광고에 대해 안내합니다.',
  },
  '/status': {
    title: '서비스 상태',
    description: 'fehe.dev 웹 페이지·정적 파일·API 서버의 응답 시간을 실시간으로 확인할 수 있습니다.',
  },
  '/member/yukiha': {
    title: '유키하',
    description: '게임과 애니를 좋아하고, AI 캐릭터와 재미있는 서비스를 만드는 개발자 유키하. NATSUMI 프로젝트, 기술 스택과 개발 분야를 소개합니다.',
  },
  '/DiscordBot/Chiyumi': {
    title: '치유미 봇 초대',
    description: '서버 관리부터 AI 채팅·기억 기능, 날씨·자연재해 조회, 경제·게임까지 — 다양한 기능을 갖춘 디스코드 봇 치유미를 초대하고 명령어를 살펴보세요.',
    image: `${SITE_URL}/og-chiyumi-banner.png`,
    imageWidth: 1744,
    imageHeight: 608,
    imageAlt: '치유미 소개 배너',
  },
  '/DiscordBot/Chiyumi/terms': {
    title: '이용약관',
    description: '치유미 봇의 이용약관입니다.',
  },
  '/DiscordBot/Chiyumi/privacy': {
    title: '개인정보 처리방침',
    description: '치유미 봇의 개인정보 처리방침입니다.',
  },
  '/DiscordBot/Chiyumi/terms/en': {
    title: 'Terms of Service',
    description: 'Terms of Service for the Chiyumi Discord bot (English translation).',
  },
  '/DiscordBot/Chiyumi/privacy/en': {
    title: 'Privacy Policy',
    description: 'Privacy Policy for the Chiyumi Discord bot (English translation).',
  },
  '/DiscordBot/Chiyumi/errors': {
    title: '오류 코드 안내',
    description: '치유미 봇 사용 중 표시되는 오류 코드의 의미를 안내합니다.',
  },
  '/DiscordBot/Chiyumi/valorant': {
    title: 'VALORANT 전적검색 시연',
    description: '치유미 봇의 발로란트 전적검색이 Riot 계정 연결(RSO)과 함께 어떻게 동작하는지 화면으로 보여 줍니다(Riot API 심사용).',
  },
  '/utility/network-test': {
    title: '네트워크 테스트',
    description: 'IP 주소, 지연 시간, 다운로드 속도를 측정해 내 인터넷 연결 상태를 진단합니다.',
  },
  // 수능 타이머는 연도가 들어간 검색어(「2027 수능 디데이」 등)가 많아, 읽는 순간의 가장 가까운 수능으로
  // 제목·설명을 만든다(getter라 서버 렌더도 요청 때마다 새 연도를 쓴다). 문장은 suneungSeo.js에서 고친다.
  '/utility/suneung': {
    get title() {
      return suneungSeo().title
    },
    get description() {
      return suneungSeo().description
    },
    image: `${SITE_URL}/og-suneung.png`,
    imageWidth: 1200,
    imageHeight: 630,
    imageAlt: '수능 D-Day 타이머 로고와 소개',
  },
  // 방송 일정표 메이커. 「방송 일정표」「방송 스케줄표」「스트리머 시간표 템플릿」 검색어를 제목·설명에 넣는다.
  '/utility/stream-schedule': {
    title: '방송 일정표 메이커 · 무료 방송 스케줄표 템플릿',
    description: '스트리머를 위한 무료 방송 일정표 만들기. 사계절·이슬 숲·바다 같은 자연 테마, 축구·야구·농구 스포츠 테마와 로블록스 라이벌·이스포츠·택티컬 HUD·인벤토리·퀘스트·아케이드 등 21가지 카테고리, 64가지 주간 방송 스케줄표 템플릿에 일정을 적고 가로·정사각·세로·스토리 크기 PNG로 저장하세요.',
    image: `${SITE_URL}/og-stream-schedule.png`,
    imageWidth: 1200,
    imageHeight: 630,
    imageAlt: '방송 일정표 메이커 — 스트리머용 주간 방송 일정표 템플릿',
  },
  '/utility/stream-schedule/editor': {
    title: '방송 일정표 프리미엄 편집기 · 자유 배치 디자인 툴',
    description: '포토샵·일러스트처럼 펜·붓·도형·그라데이션·효과·보정·혼합 모드·마스크로 방송 일정표를 처음부터 만드는 프리미엄 편집기. 자캐·주간 일정 블록·레이어·그룹을 지원하고 PNG·JPG·WEBP로 저장 무제한입니다(이용권 필요).',
    image: `${SITE_URL}/og-stream-schedule.png`,
    imageWidth: 1200,
    imageHeight: 630,
    imageAlt: '방송 일정표 프리미엄 편집기',
  },
  '/wiki/minecraft': {
    title: '마인크래프트 위키',
    description: '마인크래프트 자바 에디션의 모드팩, 서버 소프트웨어, 명령어, 게임모드를 정리합니다.',
  },
  '/wiki/minecraft/java': {
    title: '자바 에디션',
    description: '마인크래프트 자바 에디션의 모드팩, 서버 소프트웨어, 버전, 아이템, 명령어, 게임모드, 서버 관리 문서를 정리합니다.',
  },
  '/wiki/minecraft/bedrock': {
    title: '베드락 에디션',
    description: '마인크래프트 베드락 에디션 위키는 아직 준비 중입니다.',
  },
}

// 위키 페이지는 전용 배너 이미지 하나를 공유한다 (문서마다 다른 사진을 만들
// 여력은 없어서, 잔디블록 아이콘 기반 브랜드 이미지를 위키 전체에 재사용).
const WIKI_IMAGE = {
  image: `${SITE_URL}/og-wiki-minecraft.png`,
  imageWidth: 1200,
  imageHeight: 630,
  imageAlt: '마인크래프트 위키 배너',
}

for (const path of ['/wiki/minecraft', '/wiki/minecraft/java', '/wiki/minecraft/bedrock']) {
  Object.assign(SEO_DATA[path], WIKI_IMAGE)
}

// 위키 문서 하나하나에 SEO 항목을 직접 손으로 안 적어도 되게, javaWikiData.js를
// 그대로 훑어서 만들어준다 (문서 추가/수정이 자동으로 미리보기에도 반영됨).
function describeJavaEntry(entry) {
  const raw = entry.sections ? entry.sections[0]?.paragraphs?.[0] : entry.body?.[0]
  const plain = (raw || '내용 준비중입니다.').replace(/`([^`]+)`/g, '$1')
  return plain.length > 90 ? `${plain.slice(0, 90)}…` : plain
}

for (const group of JAVA_WIKI) {
  for (const entry of group.entries) {
    SEO_DATA[`/wiki/minecraft/java/${entry.slug}`] = {
      title: entry.label,
      description: describeJavaEntry(entry),
      ...WIKI_IMAGE,
    }
  }
}

// SEO_DATA에 없는 경로(관리자 화면, 하위 페이지, 404 등)가 서버 렌더링 때 쓰는 기본값.
// 홈 제목은 서비스 문구라서, 그 경로들을 공유했을 때 홈 문구가 미리보기에 뜨지 않도록 사이트 이름만 쓴다.
export const FALLBACK_SEO = {
  title: SITE_NAME,
  description: SEO_DATA['/'].description,
}

export function getFullTitle(title) {
  return title === SITE_NAME ? title : `${title} | ${SITE_NAME}`
}
