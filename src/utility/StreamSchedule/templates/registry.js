import Clean from './Clean'
import Neon from './Neon'
import Planner from './Planner'
import Pixel from './Pixel'
import Editorial from './Editorial'
import Bubble from './Bubble'
import Timeline from './Timeline'
import Pop from './Pop'
import Aurora from './Aurora'
import Ticket from './Ticket'
import Nyang from './Nyang'
import Space from './Space'
import Hanji from './Hanji'
import Broadcast from './Broadcast'

// 템플릿 = 레이아웃(그리는 방식) × 팔레트(색 조합). 갤러리에는 조합 하나하나가 템플릿으로 보인다.
// 새 템플릿을 넣을 때: 레이아웃 컴포넌트와 CSS를 만들고 LAYOUTS에 팔레트와 함께 추가한다.

export const MOODS = [
  { id: 'all', label: '전체' },
  { id: 'clean', label: '깔끔' },
  { id: 'cute', label: '귀여움' },
  { id: 'mood', label: '감성' },
  { id: 'game', label: '게임' },
  { id: 'bold', label: '강렬' },
  { id: 'dark', label: '어두운 색' },
]

// 방송 분류 색 묶음. 밝은 바탕·어두운 바탕·파스텔·먹색
const TAGS_VIVID = {
  '--tag-talk': '#2f7ae5', '--tag-game': '#7048e8', '--tag-music': '#e64980', '--tag-collab': '#f76707',
  '--tag-content': '#0ca678', '--tag-special': '#e03131', '--tag-art': '#e8a10a', '--tag-watch': '#1098ad',
}
const TAGS_NEON = {
  '--tag-talk': '#5cc8ff', '--tag-game': '#b197fc', '--tag-music': '#ff7ac6', '--tag-collab': '#ffb057',
  '--tag-content': '#5effb5', '--tag-special': '#ff6b6b', '--tag-art': '#ffe066', '--tag-watch': '#66f0e4',
}
const TAGS_PASTEL = {
  '--tag-talk': '#5b9cf5', '--tag-game': '#9a7cf2', '--tag-music': '#f2779f', '--tag-collab': '#f59b4f',
  '--tag-content': '#3fbf95', '--tag-special': '#ef6262', '--tag-art': '#e2ac2c', '--tag-watch': '#3cb3c2',
}

const LAYOUTS = [
  {
    layout: 'clean',
    name: '클린 카드',
    desc: '둥근 카드 일곱 장, 어디에 올려도 무난한 기본형',
    mood: ['clean'],
    fonts: ['pretendard'],
    component: Clean,
    palettes: [
      {
        id: 'sky', name: '스카이', swatch: ['#eef3fb', '#2f6bff', '#111a2e'],
        vars: {
          '--bg': '#eef3fb', '--surface': '#ffffff', '--ink': '#111a2e', '--muted': '#5d6b85', '--line': '#e2e8f3',
          '--line-strong': '#c5d1e4', '--accent': '#2f6bff', '--on-accent': '#ffffff', '--shadow': 'rgba(30, 60, 120, 0.35)',
          '--sun': '#e5484d', '--sat': '#2f6bff', ...TAGS_VIVID,
        },
      },
      {
        id: 'peach', name: '피치', swatch: ['#fbf0e8', '#f0573a', '#33190f'],
        vars: {
          '--bg': '#fbf0e8', '--surface': '#fffaf6', '--ink': '#33190f', '--muted': '#8b6556', '--line': '#f1e0d4',
          '--line-strong': '#e2c6b4', '--accent': '#f0573a', '--on-accent': '#ffffff', '--shadow': 'rgba(120, 60, 30, 0.3)',
          '--sun': '#e0413a', '--sat': '#3b6fd8', ...TAGS_VIVID,
        },
      },
      {
        id: 'midnight', name: '미드나잇', dark: true, swatch: ['#0c1222', '#f3c35b', '#f1f4ff'],
        vars: {
          '--bg': '#0c1222', '--surface': '#151d33', '--ink': '#f1f4ff', '--muted': '#95a2c3', '--line': '#222c47',
          '--line-strong': '#34405f', '--accent': '#f3c35b', '--on-accent': '#1a1405', '--shadow': 'rgba(0, 0, 0, 0.6)',
          '--sun': '#ff7b7b', '--sat': '#8fb3ff', ...TAGS_NEON,
        },
      },
    ],
  },
  {
    layout: 'neon',
    name: '네온 사인',
    desc: '빛나는 선과 원근 격자, 게임·심야 방송에 어울리는 사이버 무드',
    mood: ['game', 'bold'],
    fonts: ['orbit', 'pretendard'],
    component: Neon,
    palettes: [
      {
        id: 'cyber', name: '사이버', dark: true, swatch: ['#07040f', '#ff3fd8', '#31e7ff'],
        vars: { '--bg': '#07040f', '--ink': '#f5f0ff', '--muted': '#a99fc8', '--accent': '#ff3fd8', '--accent2': '#31e7ff', '--live': '#ff3355', ...TAGS_NEON },
      },
      {
        id: 'acid', name: '애시드', dark: true, swatch: ['#040a07', '#b6ff3b', '#3bffcf'],
        vars: { '--bg': '#040a07', '--ink': '#ecfff0', '--muted': '#93b8a0', '--accent': '#b6ff3b', '--accent2': '#3bffcf', '--live': '#ff4d4d', ...TAGS_NEON },
      },
      {
        id: 'sunset', name: '선셋', dark: true, swatch: ['#0b0618', '#ff9b3d', '#a07bff'],
        vars: { '--bg': '#0b0618', '--ink': '#fff3e8', '--muted': '#bba8cc', '--accent': '#ff9b3d', '--accent2': '#a07bff', '--live': '#ff4d6d', ...TAGS_NEON },
      },
    ],
  },
  {
    layout: 'planner',
    name: '다이어리',
    desc: '모눈 노트에 붙인 포스트잇과 손글씨, 아기자기한 감성',
    mood: ['cute', 'mood'],
    fonts: ['gaegu', 'nanumPen'],
    component: Planner,
    palettes: [
      {
        id: 'lavender', name: '라벤더', swatch: ['#fbf8f3', '#8b5cf6', '#fff3b0'],
        vars: { '--bg': '#fbf8f3', '--grid': '#ece5f4', '--hole': '#e4dcef', '--ink': '#3b3049', '--accent': '#8b5cf6', '--heart': '#ff7aa8', '--marker': '#e6d7ff', '--tape': '#cbb6ff', '--n1': '#fff1a8', '--n2': '#e9dcff', '--n3': '#d4f3e2', '--n4': '#ffe0ec', ...TAGS_PASTEL },
      },
      {
        id: 'mint', name: '민트', swatch: ['#f6fbf7', '#1f9d78', '#d4f3e2'],
        vars: { '--bg': '#f6fbf7', '--grid': '#dcefe4', '--hole': '#d3e8dc', '--ink': '#24403a', '--accent': '#1f9d78', '--heart': '#ff8a7a', '--marker': '#bff0dc', '--tape': '#8fdcc3', '--n1': '#d4f3e2', '--n2': '#fff3b8', '--n3': '#d9ecff', '--n4': '#ffe3d6', ...TAGS_PASTEL },
      },
      {
        id: 'lemon', name: '레몬', swatch: ['#fffdf2', '#e07b00', '#ffe07a'],
        vars: { '--bg': '#fffdf2', '--grid': '#f4ecc9', '--hole': '#efe5bd', '--ink': '#43361c', '--accent': '#e07b00', '--heart': '#ff6f61', '--marker': '#ffe58a', '--tape': '#ffd166', '--n1': '#fff0a0', '--n2': '#ffe1c2', '--n3': '#e2f5c8', '--n4': '#fde0e6', ...TAGS_PASTEL },
      },
    ],
  },
  {
    layout: 'pixel',
    name: '픽셀 RPG',
    desc: '도트 글꼴과 게임 창 테두리, 방송한 날만큼 차는 HP 막대',
    mood: ['game'],
    fonts: ['galmuri'],
    component: Pixel,
    palettes: [
      {
        id: 'gameboy', name: '게임보이', swatch: ['#9bbc0f', '#306230', '#0f380f'],
        vars: { '--bg': '#9bbc0f', '--dither': 'rgba(15, 56, 15, 0.07)', '--panel': '#c4d96a', '--panel-off': '#a9c447', '--frame': '#0f380f', '--hi': '#d8e88c', '--lo': '#8bac0f', '--drop': 'rgba(15, 56, 15, 0.35)', '--ink': '#0f380f', '--muted': '#306230', '--accent': '#306230', '--accent2': '#c4d96a', '--on-accent': '#e0f0a0', '--hp': '#306230',
          '--tag-talk': '#0f380f', '--tag-game': '#0f380f', '--tag-music': '#0f380f', '--tag-collab': '#0f380f', '--tag-content': '#0f380f', '--tag-special': '#0f380f', '--tag-art': '#0f380f', '--tag-watch': '#0f380f' },
      },
      {
        id: 'dungeon', name: '던전', dark: true, swatch: ['#17111f', '#ffcd4a', '#e24f4f'],
        vars: { '--bg': '#17111f', '--dither': 'rgba(255, 255, 255, 0.025)', '--panel': '#2b2142', '--panel-off': '#211a33', '--frame': '#f4e9d8', '--hi': '#3d3060', '--lo': '#1e1730', '--drop': 'rgba(0, 0, 0, 0.5)', '--ink': '#f4e9d8', '--muted': '#b6a8cc', '--accent': '#ffcd4a', '--accent2': '#ffcd4a', '--on-accent': '#2b2142', '--hp': '#ff5f5f', ...TAGS_NEON },
      },
      {
        id: 'candy', name: '캔디', swatch: ['#ffd6e8', '#ff4f9a', '#3b1f4a'],
        vars: { '--bg': '#ffd6e8', '--dither': 'rgba(255, 255, 255, 0.35)', '--panel': '#fffafc', '--panel-off': '#fbe6ef', '--frame': '#3b1f4a', '--hi': '#ffffff', '--lo': '#f3d6e4', '--drop': 'rgba(59, 31, 74, 0.25)', '--ink': '#3b1f4a', '--muted': '#7f5f8c', '--accent': '#ff3f8e', '--accent2': '#ffd6e8', '--on-accent': '#ffffff', '--hp': '#ff3f8e', ...TAGS_VIVID },
      },
    ],
  },
  {
    layout: 'editorial',
    name: '매거진',
    desc: '명조 큰 제목과 가는 괘선, 잡지 편성표 같은 단정함',
    mood: ['clean', 'mood'],
    fonts: ['nanumMyeongjo', 'gowunBatang', 'pretendard'],
    component: Editorial,
    palettes: [
      { id: 'mono', name: '모노', swatch: ['#f2efe8', '#d23c2a', '#141414'], vars: { '--bg': '#f2efe8', '--ink': '#141414', '--muted': '#5c5850', '--accent': '#d23c2a' } },
      { id: 'kraft', name: '크라프트', swatch: ['#e6d6bc', '#9c3b1b', '#2b1d10'], vars: { '--bg': '#e6d6bc', '--ink': '#2b1d10', '--muted': '#66503a', '--accent': '#9c3b1b' } },
      { id: 'burgundy', name: '버건디', dark: true, swatch: ['#2b0d13', '#e9b45f', '#f6e8da'], vars: { '--bg': '#2b0d13', '--ink': '#f6e8da', '--muted': '#cbb19d', '--accent': '#e9b45f' } },
    ],
  },
  {
    layout: 'bubble',
    name: '말랑 파스텔',
    desc: '몽글몽글한 도형과 스티커 제목, 요일마다 다른 색',
    mood: ['cute'],
    fonts: ['jua', 'pretendard'],
    component: Bubble,
    palettes: [
      { id: 'strawberry', name: '딸기우유', swatch: ['#ffe3ec', '#ff6f9c', '#ffd9b3'], vars: { '--bg': '#ffe3ec', '--bg2': '#fff1e4', '--ink': '#5a2a3a', '--muted': '#94667a', '--accent': '#ff6f9c', '--deep': '#d9467a', '--blob1': '#ffc4d8', '--blob2': '#ffd9b8', '--blob3': '#ffeaa6', ...TAGS_PASTEL } },
      { id: 'soda', name: '소다', swatch: ['#dff3ff', '#3fa2ff', '#d7d2ff'], vars: { '--bg': '#dff3ff', '--bg2': '#eeebff', '--ink': '#1d3557', '--muted': '#58708f', '--accent': '#3fa2ff', '--deep': '#2273d1', '--blob1': '#bfe5ff', '--blob2': '#d8d2ff', '--blob3': '#c6f2e6', ...TAGS_PASTEL } },
      { id: 'grape', name: '포도', swatch: ['#efe3ff', '#9b6bff', '#ffd1ec'], vars: { '--bg': '#efe3ff', '--bg2': '#ffe9f6', '--ink': '#3b2a5a', '--muted': '#7a6799', '--accent': '#9b6bff', '--deep': '#7444e0', '--blob1': '#dccaff', '--blob2': '#ffd0ec', '--blob3': '#cde2ff', ...TAGS_PASTEL } },
    ],
  },
  {
    layout: 'timeline',
    name: '타임라인',
    desc: '한 줄로 이어진 선과 큰 숫자, 군더더기 없는 스위스 스타일',
    mood: ['clean'],
    fonts: ['pretendard'],
    component: Timeline,
    palettes: [
      { id: 'paper', name: '페이퍼', swatch: ['#f5f4f0', '#ff5b2e', '#101010'], vars: { '--bg': '#f5f4f0', '--ink': '#101010', '--muted': '#62625e', '--accent': '#f04a1d', ...TAGS_VIVID } },
      { id: 'carbon', name: '카본', dark: true, swatch: ['#0e0e10', '#c6ff3d', '#f3f3f3'], vars: { '--bg': '#0e0e10', '--ink': '#f3f3f3', '--muted': '#9c9ca2', '--accent': '#c6ff3d', ...TAGS_NEON } },
      { id: 'ocean', name: '오션', swatch: ['#eef4f6', '#0a8f9a', '#0b2533'], vars: { '--bg': '#eef4f6', '--ink': '#0b2533', '--muted': '#4c6875', '--accent': '#0a8590', ...TAGS_VIVID } },
    ],
  },
  {
    layout: 'pop',
    name: '팝 브루탈',
    desc: '두꺼운 테두리와 밀린 그림자, 망점과 별 스티커로 시선 집중',
    mood: ['bold'],
    fonts: ['blackHanSans', 'pretendard'],
    component: Pop,
    palettes: [
      { id: 'lemon', name: '레몬', swatch: ['#ffe14d', '#ff4d8d', '#121212'], vars: { '--bg': '#ffe14d', '--card': '#ffffff', '--ink': '#121212', '--accent': '#ff4d8d', '--on-accent': '#ffffff', '--c1': '#ff8fb5', '--c2': '#7fb2ff', '--c3': '#6fe0bd', ...TAGS_VIVID } },
      { id: 'tomato', name: '토마토', swatch: ['#ff6b3d', '#1e3dff', '#1a1a1a'], vars: { '--bg': '#ff6b3d', '--card': '#fff6e6', '--ink': '#1a1a1a', '--accent': '#1e3dff', '--on-accent': '#ffffff', '--c1': '#ffd23f', '--c2': '#9fd8ff', '--c3': '#ffb8d0', ...TAGS_VIVID } },
      { id: 'cobalt', name: '코발트', swatch: ['#4b6bff', '#ffe14d', '#0f0f1a'], vars: { '--bg': '#4b6bff', '--card': '#ffffff', '--ink': '#0f0f1a', '--accent': '#ffe14d', '--on-accent': '#0f0f1a', '--c1': '#ffe14d', '--c2': '#ff9bc0', '--c3': '#8ff0c8', ...TAGS_VIVID } },
    ],
  },
  {
    layout: 'aurora',
    name: '오로라 글래스',
    desc: '번지는 빛 위의 반투명 유리 카드, 얇은 큰 숫자',
    mood: ['mood'],
    fonts: ['pretendard'],
    component: Aurora,
    palettes: [
      { id: 'aurora', name: '오로라', dark: true, swatch: ['#070b1a', '#6c5cff', '#00d4ff'], vars: { '--bg': '#070b1a', '--b1': '#6c5cff', '--b2': '#00d4ff', '--b3': '#ff5fa2', '--ink': '#f3f5ff', '--muted': '#aeb4da', '--accent': '#8fe3ff', '--glass': 'rgba(255, 255, 255, 0.06)', '--glass-hi': 'rgba(255, 255, 255, 0.12)', '--glass-line': 'rgba(255, 255, 255, 0.18)', ...TAGS_NEON } },
      { id: 'sunset', name: '선셋', dark: true, swatch: ['#140b18', '#ff7a59', '#ffcf5c'], vars: { '--bg': '#140b18', '--b1': '#ff7a59', '--b2': '#ffcf5c', '--b3': '#b04cff', '--ink': '#fff4ec', '--muted': '#d2b6bd', '--accent': '#ffcf5c', '--glass': 'rgba(255, 255, 255, 0.06)', '--glass-hi': 'rgba(255, 255, 255, 0.12)', '--glass-line': 'rgba(255, 255, 255, 0.2)', ...TAGS_NEON } },
      { id: 'dawn', name: '새벽빛', swatch: ['#f4f1ff', '#a8b8ff', '#ffc2e2'], vars: { '--bg': '#f4f1ff', '--b1': '#a9b9ff', '--b2': '#7cc8ff', '--b3': '#ffb3da', '--ink': '#1d1b33', '--muted': '#5c5a7a', '--accent': '#5b5bd6', '--glass': 'rgba(255, 255, 255, 0.5)', '--glass-hi': 'rgba(255, 255, 255, 0.78)', '--glass-line': 'rgba(255, 255, 255, 0.95)', ...TAGS_VIVID } },
    ],
  },
  {
    layout: 'ticket',
    name: '티켓',
    desc: '하루 한 장씩 뜯어 쓰는 입장권, 절취선과 바코드',
    mood: ['bold', 'mood'],
    fonts: ['doHyeon', 'pretendard'],
    component: Ticket,
    modes: { wide: 'rows' },
    palettes: [
      { id: 'cinema', name: '시네마', dark: true, swatch: ['#1c1414', '#c8372d', '#f3e5cc'], vars: { '--bg': '#1c1414', '--paper': '#f3e5cc', '--ink': '#2a1a12', '--muted': '#7a6250', '--accent': '#c8372d', '--headink': '#f3e5cc', '--headmuted': '#c9b79c', ...TAGS_VIVID } },
      { id: 'concert', name: '콘서트', dark: true, swatch: ['#0d0d14', '#7b4dff', '#ffffff'], vars: { '--bg': '#0d0d14', '--paper': '#ffffff', '--ink': '#15151f', '--muted': '#676779', '--accent': '#6a3dff', '--headink': '#ffffff', '--headmuted': '#a9a9c0', ...TAGS_VIVID } },
      { id: 'travel', name: '트래블', swatch: ['#d7e7f5', '#e0533c', '#16324f'], vars: { '--bg': '#d7e7f5', '--paper': '#fffdf8', '--ink': '#16324f', '--muted': '#5a7390', '--accent': '#d9472f', '--headink': '#16324f', '--headmuted': '#4f6a87', ...TAGS_VIVID } },
    ],
  },
  {
    layout: 'nyang',
    name: '냥냥',
    desc: '고양이 귀 카드와 발자국, 생선 모양 시간 배지',
    mood: ['cute'],
    fonts: ['jua', 'pretendard'],
    component: Nyang,
    palettes: [
      { id: 'cheese', name: '치즈', swatch: ['#fff3df', '#f29b38', '#5b3a1e'], vars: { '--bg': '#fff3df', '--card': '#fffaf2', '--ink': '#5b3a1e', '--muted': '#93704e', '--accent': '#ea8a22', '--on-accent': '#ffffff', '--ear': '#f6b26b', '--ear-in': '#ffc7c2', '--paw': '#f3c58f', ...TAGS_PASTEL } },
      { id: 'mackerel', name: '고등어', swatch: ['#eef1f6', '#5a6f8c', '#28323f'], vars: { '--bg': '#eef1f6', '--card': '#ffffff', '--ink': '#28323f', '--muted': '#5f6e83', '--accent': '#5a6f8c', '--on-accent': '#ffffff', '--ear': '#8ea0b8', '--ear-in': '#f4c6cf', '--paw': '#c8d1de', ...TAGS_PASTEL } },
      { id: 'tuxedo', name: '턱시도', dark: true, swatch: ['#1c1c22', '#ffb3c6', '#f5f5f7'], vars: { '--bg': '#1c1c22', '--card': '#2a2a33', '--ink': '#f5f5f7', '--muted': '#b4b4c0', '--accent': '#ffb3c6', '--on-accent': '#2a1b22', '--ear': '#3d3d49', '--ear-in': '#ffb3c6', '--paw': '#34343f', ...TAGS_NEON } },
    ],
  },
  {
    layout: 'space',
    name: '별빛 우주',
    desc: '밤하늘과 고리 행성, 요일을 잇는 별자리 선',
    mood: ['mood'],
    fonts: ['gugi', 'pretendard'],
    component: Space,
    palettes: [
      { id: 'galaxy', name: '은하수', dark: true, swatch: ['#060a1f', '#ffd56b', '#7b5cff'], vars: { '--sky1': '#060a1f', '--sky2': '#1d1147', '--neb': '#5b3bd1', '--neb2': '#1f6fd6', '--p1': '#ffb3e6', '--p2': '#7b5cff', '--ink': '#eef0ff', '--muted': '#a7acd8', '--accent': '#ffd56b', '--bg': '#0b0e2a', ...TAGS_NEON } },
      { id: 'dusk', name: '노을', dark: true, swatch: ['#0b1631', '#ffb38a', '#6b3a6e'], vars: { '--sky1': '#0b1631', '--sky2': '#4a2a5e', '--neb': '#ff7b5c', '--neb2': '#7a4dd6', '--p1': '#ffe0a8', '--p2': '#ff7a59', '--ink': '#fff3ea', '--muted': '#d0b6c6', '--accent': '#ffb38a', '--bg': '#1a1a3a', ...TAGS_NEON } },
      { id: 'nebula', name: '민트 성운', dark: true, swatch: ['#031417', '#7dffd4', '#4a7dff'], vars: { '--sky1': '#031417', '--sky2': '#0b3440', '--neb': '#1fc9a8', '--neb2': '#4a7dff', '--p1': '#b5fff0', '--p2': '#2a9bd6', '--ink': '#eafffa', '--muted': '#96c3bd', '--accent': '#7dffd4', '--bg': '#06202a', ...TAGS_NEON } },
    ],
  },
  {
    layout: 'hanji',
    name: '한지',
    desc: '미색 종이와 이중 테두리, 한자 요일과 이름을 새긴 낙관',
    mood: ['mood'],
    fonts: ['songMyung', 'gowunBatang'],
    component: Hanji,
    palettes: [
      { id: 'ink', name: '먹', swatch: ['#f2ebdd', '#b8322a', '#1d1a16'], vars: { '--bg': '#f2ebdd', '--ink': '#1d1a16', '--muted': '#665d50', '--accent': '#b8322a', '--seal-ink': '#f6eee0' } },
      { id: 'celadon', name: '청자', swatch: ['#e9efe6', '#2e6b5a', '#18322b'], vars: { '--bg': '#e9efe6', '--ink': '#18322b', '--muted': '#4f665d', '--accent': '#2e6b5a', '--seal-ink': '#eef3ea' } },
      { id: 'night', name: '달밤', dark: true, swatch: ['#14161a', '#d4a24c', '#eae3d2'], vars: { '--bg': '#14161a', '--ink': '#eae3d2', '--muted': '#a69f8e', '--accent': '#d4a24c', '--seal-ink': '#14161a' } },
    ],
  },
  {
    layout: 'broadcast',
    name: '온에어 편성표',
    desc: '방송국 편성표처럼 요일·시간·프로그램 칸과 자막 띠',
    mood: ['bold', 'clean'],
    fonts: ['pretendard', 'doHyeon'],
    component: Broadcast,
    modes: { wide: 'rows' },
    palettes: [
      { id: 'onair', name: '온에어', dark: true, swatch: ['#0b0b0d', '#ff2d3d', '#ffffff'], vars: { '--bg': '#0b0b0d', '--panel': '#151518', '--ink': '#ffffff', '--muted': '#9d9da6', '--accent': '#ff2d3d', ...TAGS_NEON } },
      { id: 'retro', name: '레트로 TV', swatch: ['#efe3c8', '#e2552d', '#2b2118'], vars: { '--bg': '#efe3c8', '--panel': '#f8efdb', '--ink': '#2b2118', '--muted': '#6a5a46', '--accent': '#d4481f', ...TAGS_VIVID } },
      { id: 'news', name: '뉴스룸', dark: true, swatch: ['#0a1a33', '#ffcc00', '#ffffff'], vars: { '--bg': '#0a1a33', '--panel': '#10264a', '--ink': '#ffffff', '--muted': '#a9b8d3', '--accent': '#ffcc00', ...TAGS_NEON } },
    ],
  },
]

export const TEMPLATES = LAYOUTS.flatMap((l) =>
  l.palettes.map((p) => ({
    id: `${l.layout}-${p.id}`,
    layout: l.layout,
    palette: p.id,
    name: l.name,
    paletteName: p.name,
    desc: l.desc,
    mood: p.dark ? [...l.mood, 'dark'] : l.mood,
    dark: Boolean(p.dark),
    fonts: l.fonts,
    modes: l.modes,
    component: l.component,
    swatch: p.swatch,
    vars: p.vars,
  })),
)

export const LAYOUT_COUNT = LAYOUTS.length

export function getTemplate(id) {
  return TEMPLATES.find((t) => t.id === id) || TEMPLATES[0]
}

export function siblingsOf(id) {
  const tpl = getTemplate(id)
  return TEMPLATES.filter((t) => t.layout === tpl.layout)
}
