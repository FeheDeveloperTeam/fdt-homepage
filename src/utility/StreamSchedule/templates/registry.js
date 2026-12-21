import Neon from './Neon'
import Planner from './Planner'
import Pixel from './Pixel'
import Editorial from './Editorial'
import Timeline from './Timeline'
import Pop from './Pop'
import Ticket from './Ticket'
import Broadcast from './Broadcast'
import Esports from './Esports'
import Hud from './Hud'
import Inventory from './Inventory'
import Quest from './Quest'
import Arcade from './Arcade'
import Patch from './Patch'
import Nature, { ForestBackdrop, NatureFront, SeaBackdrop, SeasonBackdrop } from './Nature'
import { DepthBack, DepthFront } from './Depth'
import { Baseball, Basketball, Soccer, SportBack } from './Sports'
import Rivals, { RivalsBack } from './Rivals'

// 카테고리 = 디자인 틀(레이아웃 컴포넌트 하나), 템플릿 = 카테고리 × 색 조합(팔레트).
// 갤러리는 카테고리를 먼저 보여 주고, 고른 카테고리 안에서 색 조합을 고른다.
// 새 카테고리를 넣을 때: 레이아웃 컴포넌트와 CSS를 만들고 LAYOUTS에 팔레트와 함께 넣은 뒤 ORDER에 자리를 정한다.

export const MOODS = [
  { id: 'all', label: '전체' },
  { id: 'nature', label: '계절·자연' },
  { id: 'sports', label: '스포츠' },
  { id: 'game', label: '게임 UI' },
  { id: 'retro', label: '레트로' },
  { id: 'bold', label: '강렬' },
  { id: 'clean', label: '깔끔' },
  { id: 'cute', label: '귀여움' },
]

// 방송 분류 색 묶음. 밝은 바탕·어두운 바탕·파스텔·먹색
const TAGS_VIVID = {
  '--tag-talk': '#2f7ae5', '--tag-game': '#7048e8', '--tag-music': '#e64980', '--tag-collab': '#f76707',
  '--tag-content': '#0ca678', '--tag-special': '#e03131', '--tag-art': '#e8a10a', '--tag-watch': '#1098ad',
  '--tag-rank': '#364fc7', '--tag-scrim': '#2b8a3e', '--tag-tourney': '#c2255c', '--tag-newgame': '#5c940d',
}
const TAGS_NEON = {
  '--tag-talk': '#5cc8ff', '--tag-game': '#b197fc', '--tag-music': '#ff7ac6', '--tag-collab': '#ffb057',
  '--tag-content': '#5effb5', '--tag-special': '#ff6b6b', '--tag-art': '#ffe066', '--tag-watch': '#66f0e4',
  '--tag-rank': '#748ffc', '--tag-scrim': '#8ce99a', '--tag-tourney': '#ff8fab', '--tag-newgame': '#c0eb75',
}
const TAGS_PASTEL = {
  '--tag-talk': '#5b9cf5', '--tag-game': '#9a7cf2', '--tag-music': '#f2779f', '--tag-collab': '#f59b4f',
  '--tag-content': '#3fbf95', '--tag-special': '#ef6262', '--tag-art': '#e2ac2c', '--tag-watch': '#3cb3c2',
  '--tag-rank': '#6f86e8', '--tag-scrim': '#5fbf6f', '--tag-tourney': '#e8638f', '--tag-newgame': '#8fbf3a',
}

const NATURE = [
  {
    layout: 'season',
    name: '사계절',
    desc: '봄 벚꽃 가지, 여름 수국, 가을 단풍, 겨울 첫눈. 카드 위에 계절이 내려앉은 엽서',
    mood: ['nature', 'clean'],
    fonts: ['gowunBatang', 'pretendard'],
    mark: { font: "'Gowun Batang', serif", weight: 700 },
    component: Nature,
    backdrop: SeasonBackdrop,
    front: NatureFront,
    palettes: [
      { id: 'spring', name: '봄 · 벚꽃', swatch: ['#f8efec', '#f6c3d1', '#c8506f'], vars: { '--light': '#fff3df', '--shade': '#6e3f4e', '--far': '#f1bfce', '--bg': '#f8efec', '--card': '#fffaf8', '--ink': '#4a2f36', '--muted': '#8d6f76', '--accent': '#c24a6a', '--mark-ink': '#c24a6a', '--petal0': '#e98aa6', '--petal1': '#f8cdd9', '--petal2': '#fde9ef', '--branch': '#5a3b33', '--heart': '#c94a6c', '--stamen': '#b84466', '--fall': '#f2b4c5', ...TAGS_PASTEL } },
      { id: 'summer', name: '여름 · 수국', swatch: ['#e9f0f4', '#8fa9e8', '#3b6cb3'], vars: { '--light': '#fffbea', '--shade': '#24405e', '--far': '#b3c4ee', '--bg': '#e9f0f4', '--card': '#fbfdfe', '--ink': '#1e3446', '--muted': '#5d7487', '--accent': '#3b6cb3', '--mark-ink': '#3b6cb3', '--leaf': '#4f7d4b', '--vein': '#3d6339', '--f0': '#88a6e6', '--f1': '#a891da', '--f2': '#8cc4dc', '--eye': '#f1f0fb', '--drop-c0': 'rgba(255, 255, 255, 0.88)', '--drop-c1': 'rgba(255, 255, 255, 0.2)', '--drop-c2': 'rgba(30, 60, 90, 0.3)', '--drop-hi': '#ffffff', '--drop-shadow': 'rgba(30, 50, 80, 0.2)', ...TAGS_PASTEL } },
      { id: 'autumn', name: '가을 · 단풍', swatch: ['#f4ecdd', '#e0802c', '#bf4b1f'], vars: { '--light': '#ffe2ad', '--shade': '#5e2c12', '--far': '#efae62', '--bg': '#f4ecdd', '--card': '#fffbf3', '--ink': '#3b2919', '--muted': '#85684d', '--accent': '#b9461c', '--mark-ink': '#b9461c', '--branch': '#4e3423', '--m0': '#cf4a22', '--m1': '#e0802c', '--m2': '#a8321c', '--ginkgo': '#e3b23c', '--mvein': 'rgba(90, 25, 0, 0.35)', ...TAGS_PASTEL } },
      { id: 'winter', name: '겨울 · 첫눈', dark: true, swatch: ['#1d2a3d', '#f7fafd', '#9cc2e8'], vars: { '--light': '#dfe9f7', '--shade': '#050b14', '--far': '#8aa3c4', '--bg': '#1d2a3d', '--card': '#273850', '--ink': '#eef3f9', '--muted': '#a8b8cb', '--accent': '#9cc2e8', '--mark-ink': '#f4f7fb', '--snow': '#ffffff', '--ground': '#e9eff6', '--ground-back': '#b9c8d9', '--moon': '#f4ecd2', '--cap': '#f4f8fc', ...TAGS_PASTEL } },
    ],
  },
  {
    layout: 'forest',
    name: '숲과 이슬',
    desc: '이슬 맺힌 잎사귀와 안개 낀 전나무 숲, 잎 사이로 든 햇빛과 그늘이 일정표 위에 내려앉는 숲',
    mood: ['nature', 'clean'],
    fonts: ['nanumMyeongjo', 'pretendard'],
    mark: { font: "'Nanum Myeongjo', serif", weight: 800 },
    component: Nature,
    backdrop: ForestBackdrop,
    front: NatureFront,
    palettes: [
      { id: 'morning', name: '아침 이슬', swatch: ['#eaf0e1', '#6fa652', '#2f6a33'], vars: { '--light': '#fff4c4', '--shade': '#1f3f18', '--far': '#b2cf8e', '--bg': '#eaf0e1', '--card': '#fbfdf7', '--ink': '#22331f', '--muted': '#627360', '--accent': '#3a7436', '--mark-ink': '#2f6a33', '--leaf0': '#4f8c3e', '--leaf1': '#8dbb5f', '--leaf2': '#3d7a38', '--leaf3': '#77a955', '--midrib': 'rgba(236, 248, 214, 0.75)', '--veinlet': 'rgba(236, 248, 214, 0.38)', '--drop-c0': 'rgba(255, 255, 255, 0.88)', '--drop-c1': 'rgba(255, 255, 255, 0.2)', '--drop-c2': 'rgba(30, 70, 30, 0.45)', '--drop-hi': '#ffffff', '--drop-shadow': 'rgba(30, 60, 20, 0.3)', ...TAGS_PASTEL } },
      { id: 'moss', name: '이끼 숲', dark: true, swatch: ['#13211a', '#3f7346', '#b9d98a'], vars: { '--light': '#dcefa0', '--shade': '#000000', '--far': '#2c5636', '--bg': '#13211a', '--card': '#1c2e24', '--ink': '#e7f0e4', '--muted': '#9cb19f', '--accent': '#b9d98a', '--mark-ink': '#cfe6a8', '--leaf0': '#2a5233', '--leaf1': '#437a49', '--leaf2': '#21452a', '--leaf3': '#376a3f', '--midrib': 'rgba(200, 235, 170, 0.4)', '--veinlet': 'rgba(200, 235, 170, 0.18)', '--drop-c0': 'rgba(225, 255, 215, 0.42)', '--drop-c1': 'rgba(255, 255, 255, 0.06)', '--drop-c2': 'rgba(0, 0, 0, 0.42)', '--drop-hi': '#ffffff', '--drop-shadow': 'rgba(0, 0, 0, 0.38)', ...TAGS_PASTEL } },
      { id: 'fog', name: '안개 숲', swatch: ['#dfe5df', '#7f9387', '#4c6b5a'], vars: { '--light': '#ffffff', '--shade': '#2b3d33', '--far': '#b8c4bb', '--bg': '#dfe5df', '--card': '#fafbf9', '--ink': '#26312b', '--muted': '#66746b', '--accent': '#46685a', '--mark-ink': '#3c5a4d', '--pine0': '#c6cfc8', '--pine1': '#a6b4aa', '--pine2': '#7f9387', '--fog0': 'rgba(223, 229, 223, 0)', '--fog1': 'rgba(223, 229, 223, 0.92)', '--drop-c0': 'rgba(255, 255, 255, 0.88)', '--drop-c1': 'rgba(255, 255, 255, 0.2)', '--drop-c2': 'rgba(40, 60, 50, 0.3)', '--drop-hi': '#ffffff', '--drop-shadow': 'rgba(30, 60, 20, 0.3)', ...TAGS_PASTEL } },
    ],
  },
  {
    layout: 'sea',
    name: '바다',
    desc: '물속 빛 그물이 일렁이는 한낮, 해가 지는 수평선, 달빛 길이 난 밤바다',
    mood: ['nature', 'cute'],
    fonts: ['jua', 'pretendard'],
    mark: { font: "'Jua', sans-serif", weight: 400 },
    component: Nature,
    backdrop: SeaBackdrop,
    front: NatureFront,
    palettes: [
      { id: 'noon', name: '한낮 바다', swatch: ['#8fdcd6', '#2a97b1', '#f0dfb6'], vars: { '--light': '#fffbe2', '--shade': '#073f52', '--far': '#bfeee8', '--bg': '#5cbfc6', '--card': '#fbfefe', '--ink': '#12384a', '--muted': '#557a89', '--accent': '#0d7f99', '--mark-ink': '#ffffff', '--wave': 'rgba(13, 127, 153, 0.45)', '--water0': '#8fdcd6', '--water1': '#2a95b0', '--caustic': '#ffffff', '--sand': '#f0dfb6', '--wet': '#d6bf8e', '--foam': '#ffffff', ...TAGS_PASTEL } },
      { id: 'sunset', name: '노을 바다', swatch: ['#f6d2a2', '#3f6e80', '#d06a3c'], vars: { '--light': '#ffd7a0', '--shade': '#3a1a28', '--far': '#f6c9a0', '--bg': '#f0a27c', '--card': '#fff8ef', '--ink': '#2e2a30', '--muted': '#7a6a66', '--accent': '#c55f32', '--mark-ink': '#fff6e8', '--wave': 'rgba(197, 95, 50, 0.4)', '--sky0': '#f7d7a8', '--sky1': '#f0a07a', '--sea0': '#3f6e80', '--sea1': '#1c3a4e', '--sun': '#fff1d6', '--glint': '#ffd29a', '--ripple': 'rgba(255, 255, 255, 0.16)', '--horizon': 'rgba(255, 236, 210, 0.55)', ...TAGS_PASTEL } },
      { id: 'night', name: '밤바다', dark: true, swatch: ['#0c1729', '#f2ead2', '#e9d9a6'], vars: { '--light': '#f2ead2', '--shade': '#000000', '--far': '#1d3150', '--bg': '#0c1729', '--card': '#101f36', '--ink': '#eef1f6', '--muted': '#98a7bd', '--accent': '#e6d49c', '--mark-ink': '#f2ead2', '--wave': 'rgba(230, 212, 156, 0.4)', '--sky0': '#0b1628', '--sky1': '#1b2e4a', '--sea0': '#12233b', '--sea1': '#070f1c', '--sun': '#f2ead2', '--crater': '#d8cba5', '--glint': '#efe6c8', '--star': '#ffffff', '--ripple': 'rgba(255, 255, 255, 0.08)', '--horizon': 'rgba(242, 234, 210, 0.25)', ...TAGS_PASTEL } },
    ],
  },
]

const SPORTS = [
  {
    layout: 'soccer',
    name: '축구 매치데이',
    desc: '잔디 줄무늬와 경기장 선 위의 매치데이 포스터, 킥오프 시각은 작은 전광판',
    mood: ['sports', 'bold'],
    fonts: ['blackHanSans', 'bebasNeue', 'pretendard'],
    mark: { font: "'Black Han Sans', sans-serif", weight: 400 },
    component: Soccer,
    backdrop: SportBack,
    front: DepthFront,
    modes: { wide: 'rows' },
    palettes: [
      { id: 'pitch', name: '한낮 경기장', dark: true, swatch: ['#2f8f3a', '#ffffff', '#ffd23f'], vars: { '--bg': '#2a8134', '--grass1': '#2f8f3a', '--grass2': '#2a8134', '--line-c': 'rgba(255, 255, 255, 0.3)', '--head': '#ffffff', '--head-muted': 'rgba(255, 255, 255, 0.8)', '--card': 'rgba(255, 255, 255, 0.95)', '--card-off': 'rgba(255, 255, 255, 0.55)', '--ink': '#13261a', '--muted': '#5c6b60', '--date-bg': '#13261a', '--date-ink': '#ffffff', '--time-bg': '#13261a', '--time-ink': '#ffd23f', '--accent': '#ffd23f', '--accent2': '#ffd23f', '--on-accent': '#13261a', '--mark-ink': '#ffffff', ...TAGS_VIVID } },
      { id: 'night', name: '나이트 경기', dark: true, swatch: ['#0f3520', '#c6ff3d', '#eef7ef'], vars: { '--bg': '#0f3520', '--grass1': '#123d24', '--grass2': '#0f3520', '--line-c': 'rgba(200, 255, 210, 0.16)', '--head': '#f2fff4', '--head-muted': 'rgba(220, 240, 225, 0.72)', '--card': 'rgba(8, 22, 14, 0.82)', '--card-off': 'rgba(8, 22, 14, 0.45)', '--ink': '#eef7ef', '--muted': '#8fa695', '--date-bg': '#c6ff3d', '--date-ink': '#0b1a10', '--time-bg': 'rgba(198, 255, 61, 0.12)', '--time-ink': '#c6ff3d', '--accent': '#c6ff3d', '--accent2': '#c6ff3d', '--on-accent': '#0b1a10', '--mark-ink': '#c6ff3d', ...TAGS_NEON } },
      { id: 'derby', name: '더비 매치', dark: true, swatch: ['#b3122c', '#ffffff', '#1d1d24'], vars: { '--bg': '#a20f27', '--grass1': '#b3122c', '--grass2': '#a50f28', '--line-c': 'rgba(255, 255, 255, 0.22)', '--head': '#ffffff', '--head-muted': 'rgba(255, 235, 238, 0.82)', '--card': '#fffaf8', '--card-off': 'rgba(255, 250, 248, 0.55)', '--ink': '#2a0d12', '--muted': '#7a5a60', '--date-bg': '#1d1d24', '--date-ink': '#ffffff', '--time-bg': '#1d1d24', '--time-ink': '#ffffff', '--accent': '#ffffff', '--accent2': '#ffd9de', '--on-accent': '#b3122c', '--mark-ink': '#ffffff', ...TAGS_VIVID } },
    ],
  },
  {
    layout: 'baseball',
    name: '야구 전광판',
    desc: '구장 전광판 한 장에 타순처럼 1~7번, 노란 전광 글자로 경기 시각',
    mood: ['sports', 'retro'],
    fonts: ['doHyeon', 'galmuri', 'pretendard'],
    mark: { font: "'Do Hyeon', sans-serif", weight: 400 },
    component: Baseball,
    backdrop: SportBack,
    front: DepthFront,
    modes: { wide: 'rows' },
    palettes: [
      { id: 'classic', name: '구장 전광판', dark: true, swatch: ['#0c2a1f', '#ffd23f', '#c9c2a8'], vars: { '--bg': '#0e1c16', '--sky1': '#1b3428', '--sky2': 'rgba(255, 240, 200, 0.12)', '--board': '#0c2a1f', '--frame': '#c9c2a8', '--grid': 'rgba(255, 255, 255, 0.1)', '--head': '#f5f1e3', '--head-muted': '#b6c2b6', '--card': 'transparent', '--card-off': 'transparent', '--ink': '#f5f3e8', '--muted': '#7f9488', '--led': '#ffd23f', '--date-bg': 'transparent', '--date-ink': '#f5f3e8', '--time-bg': 'transparent', '--time-ink': '#ffd23f', '--accent': '#ffd23f', '--accent2': '#ffd23f', '--on-accent': '#0c2a1f', '--mark-ink': '#f5f1e3', ...TAGS_NEON } },
      { id: 'led', name: 'LED 전광판', dark: true, swatch: ['#08090c', '#ff9b21', '#ff3b3b'], vars: { '--bg': '#050507', '--sky1': '#0d0f16', '--sky2': 'rgba(255, 160, 60, 0.1)', '--board': '#08090c', '--frame': '#2a2d36', '--grid': 'rgba(255, 170, 60, 0.14)', '--head': '#ffffff', '--head-muted': '#a5a9b6', '--card': 'transparent', '--card-off': 'transparent', '--ink': '#ffffff', '--muted': '#6c707c', '--led': '#ff9b21', '--date-bg': 'transparent', '--date-ink': '#ffffff', '--time-bg': 'transparent', '--time-ink': '#ff9b21', '--accent': '#ff3b3b', '--accent2': '#ff9b21', '--on-accent': '#ffffff', '--mark-ink': '#ff9b21', ...TAGS_NEON } },
      { id: 'day', name: '데이 게임', swatch: ['#bcd8ee', '#1f3b6b', '#c8102e'], vars: { '--bg': '#d9e7f2', '--sky1': '#bcd8ee', '--sky2': 'rgba(255, 255, 255, 0.6)', '--board': '#1f3b6b', '--frame': '#f4efe2', '--grid': 'rgba(255, 255, 255, 0.14)', '--head': '#14284a', '--head-muted': '#4b6283', '--card': 'transparent', '--card-off': 'transparent', '--ink': '#ffffff', '--muted': '#9fb0cc', '--led': '#ffcf4a', '--date-bg': 'transparent', '--date-ink': '#ffffff', '--time-bg': 'transparent', '--time-ink': '#ffcf4a', '--accent': '#c8102e', '--accent2': '#c8102e', '--on-accent': '#ffffff', '--mark-ink': '#1f3b6b', ...TAGS_VIVID } },
    ],
  },
  {
    layout: 'basketball',
    name: '농구 코트',
    desc: '나무 바닥 코트와 3점 라인, 경기 시각은 빨간 샷클락 숫자',
    mood: ['sports', 'bold'],
    fonts: ['blackHanSans', 'orbitron', 'pretendard'],
    mark: { font: "'Black Han Sans', sans-serif", weight: 400 },
    component: Basketball,
    backdrop: SportBack,
    front: DepthFront,
    modes: { wide: 'rows' },
    palettes: [
      { id: 'hardwood', name: '하드우드', swatch: ['#d39a5c', '#e8551a', '#18100a'], vars: { '--bg': '#c98d50', '--wood1': '#d39a5c', '--wood2': '#ca8f52', '--wood3': '#bd844a', '--line-c': 'rgba(255, 255, 255, 0.75)', '--paint': 'rgba(200, 60, 30, 0.28)', '--head': '#2b1608', '--head-muted': '#5e3a1c', '--card': 'rgba(24, 16, 10, 0.88)', '--card-off': 'rgba(24, 16, 10, 0.5)', '--ink': '#fff4e8', '--muted': '#b79b84', '--date-bg': '#e8551a', '--date-ink': '#ffffff', '--time-bg': '#0c0907', '--time-ink': '#ff3b2f', '--accent': '#e8551a', '--accent2': '#8f2a0a', '--on-accent': '#ffffff', '--mark-ink': '#2b1608', ...TAGS_VIVID } },
      { id: 'street', name: '스트리트 코트', dark: true, swatch: ['#2a4b80', '#ffb000', '#ffffff'], vars: { '--bg': '#2a4b80', '--wood1': '#2c4f86', '--wood2': '#2a4b80', '--wood3': '#29497e', '--line-c': 'rgba(255, 255, 255, 0.55)', '--paint': 'rgba(255, 176, 0, 0.22)', '--head': '#ffffff', '--head-muted': 'rgba(230, 238, 255, 0.8)', '--card': 'rgba(10, 16, 32, 0.84)', '--card-off': 'rgba(10, 16, 32, 0.45)', '--ink': '#f1f5ff', '--muted': '#8e9bb8', '--date-bg': '#ffb000', '--date-ink': '#111827', '--time-bg': '#05070d', '--time-ink': '#ffb000', '--accent': '#ffb000', '--accent2': '#ffb000', '--on-accent': '#111827', '--mark-ink': '#ffb000', ...TAGS_NEON } },
      { id: 'finals', name: '파이널', dark: true, swatch: ['#120f0c', '#f1c24b', '#ff3b2f'], vars: { '--bg': '#120f0c', '--wood1': '#17130f', '--wood2': '#14110d', '--wood3': '#100d0a', '--line-c': 'rgba(241, 194, 75, 0.45)', '--paint': 'rgba(241, 194, 75, 0.08)', '--head': '#fff7e6', '--head-muted': '#bba98a', '--card': 'rgba(255, 255, 255, 0.06)', '--card-off': 'rgba(255, 255, 255, 0.03)', '--ink': '#fff7e6', '--muted': '#9c8f78', '--date-bg': '#f1c24b', '--date-ink': '#1a1408', '--time-bg': '#000000', '--time-ink': '#ff3b2f', '--accent': '#f1c24b', '--accent2': '#f1c24b', '--on-accent': '#1a1408', '--mark-ink': '#f1c24b', ...TAGS_NEON } },
    ],
  },
]

const LAYOUTS = [
  {
    layout: 'patch',
    mark: { font: "'Pretendard Variable', Pretendard, sans-serif", weight: 900 },
    name: '패치 노트',
    desc: '게임 런처 업데이트 소식처럼, 휴방은 「서버 점검」으로',
    mood: ['game', 'clean'],
    fonts: ['chakraPetch', 'pretendard'],
    component: Patch,
    backdrop: DepthBack,
    front: DepthFront,
    modes: { wide: 'rows' },
    palettes: [
      { id: 'launcher', name: '런처', dark: true, swatch: ['#0d1015', '#14c9a8', '#ffd166'], vars: { '--bg': '#0d1015', '--panel': '#151a22', '--line': '#252c38', '--ink': '#eef2f8', '--muted': '#8f99aa', '--accent': '#14b89a', '--accent-deep': '#0a5f63', '--accent2': '#ffd166', '--on-accent': '#ffffff', ...TAGS_NEON } },
      { id: 'daylight', name: '데이라이트', swatch: ['#f3f4f8', '#6a4cff', '#151826'], vars: { '--bg': '#f1f2f7', '--panel': '#ffffff', '--line': '#e1e3ec', '--ink': '#151826', '--muted': '#5d6275', '--accent': '#6a4cff', '--accent-deep': '#3b23b8', '--accent2': '#d9480f', '--on-accent': '#ffffff', ...TAGS_VIVID } },
      { id: 'crimson', name: '크림슨', dark: true, swatch: ['#110a0d', '#ff4f6d', '#ffb347'], vars: { '--bg': '#110a0d', '--panel': '#1b1216', '--line': '#2f2127', '--ink': '#f8eef1', '--muted': '#b09aa1', '--accent': '#e8395a', '--accent-deep': '#7d1733', '--accent2': '#ffb347', '--on-accent': '#ffffff', ...TAGS_NEON } },
    ],
  },
  {
    layout: 'arcade',
    mark: { font: "Galmuri11, monospace", weight: 400 },
    name: '아케이드 하이스코어',
    desc: '브라운관 속 점수판, 줄마다 다른 색과 직접 찍은 도트 그림',
    mood: ['retro', 'game'],
    fonts: ['galmuri'],
    component: Arcade,
    backdrop: DepthBack,
    front: DepthFront,
    modes: { wide: 'rows' },
    palettes: [
      { id: 'rainbow', name: '오락실', dark: true, swatch: ['#05040a', '#ff3b5c', '#ffe04d'], vars: { '--bg': '#2a2530', '--screen': '#05040a', '--screen2': '#151029', '--ink': '#f5f5ff', '--muted': '#a29ebf', '--accent': '#ff3b5c', '--accent2': '#ffe04d', '--c1': '#ff5470', '--c2': '#ff9f1a', '--c3': '#ffe04d', '--c4': '#4dff88', '--c5': '#4de1ff', '--c6': '#8c9bff', '--c7': '#ff66f2' } },
      { id: 'amber', name: '앰버 모니터', dark: true, swatch: ['#0d0700', '#ffb000', '#ffd36b'], vars: { '--bg': '#2b2218', '--screen': '#0d0700', '--screen2': '#211304', '--ink': '#ffd58a', '--muted': '#b9842e', '--accent': '#ff9d00', '--accent2': '#ffd36b', '--c1': '#ffb000', '--c2': '#ffc845', '--c3': '#ffb000', '--c4': '#ffc845', '--c5': '#ffb000', '--c6': '#ffc845', '--c7': '#ffb000' } },
      { id: 'phosphor', name: '그린 터미널', dark: true, swatch: ['#010a04', '#33ff66', '#c6ff7a'], vars: { '--bg': '#1d2621', '--screen': '#010a04', '--screen2': '#062410', '--ink': '#c4ffd4', '--muted': '#46b56b', '--accent': '#33ff66', '--accent2': '#c6ff7a', '--c1': '#33ff66', '--c2': '#86ffa6', '--c3': '#33ff66', '--c4': '#86ffa6', '--c5': '#33ff66', '--c6': '#86ffa6', '--c7': '#33ff66' } },
    ],
  },
  {
    layout: 'quest',
    mark: { font: "'Nanum Myeongjo', serif", weight: 800 },
    name: '의뢰 게시판',
    desc: '나무 판자에 압정으로 꽂은 양피지 의뢰서, 판타지 RPG 길드',
    mood: ['game'],
    fonts: ['nanumMyeongjo', 'gowunBatang'],
    component: Quest,
    backdrop: DepthBack,
    front: DepthFront,
    palettes: [
      { id: 'oak', name: '참나무', dark: true, swatch: ['#6b4423', '#f3e3bf', '#b3261e'], vars: { '--bg': '#5a3519', '--wood1': '#7a4b26', '--wood2': '#4a2b12', '--sign1': '#5a3417', '--sign2': '#3a200c', '--sign-ink': '#f6e7c8', '--paper': '#f5e6c4', '--paper2': '#e2c993', '--ink': '#3a2412', '--muted': '#7a5a3a', '--accent': '#b3261e', '--stamp': '#b3261e', '--glow': 'rgba(255, 200, 120, 0.2)', ...TAGS_VIVID } },
      { id: 'dungeon', name: '던전', dark: true, swatch: ['#2a2e35', '#e9dcbc', '#d9661e'], vars: { '--bg': '#22252b', '--wood1': '#3b4049', '--wood2': '#1c1f24', '--sign1': '#2c3038', '--sign2': '#15171b', '--sign-ink': '#f0d9a8', '--paper': '#ebdfc0', '--paper2': '#cdb88a', '--ink': '#2b2116', '--muted': '#6d5a40', '--accent': '#d9661e', '--stamp': '#a3261e', '--glow': 'rgba(255, 140, 40, 0.3)', ...TAGS_VIVID } },
      { id: 'frost', name: '설원', swatch: ['#a7b4c2', '#f7f4ec', '#2f6db5'], vars: { '--bg': '#8d9aab', '--wood1': '#aab7c5', '--wood2': '#7a889a', '--sign1': '#5f6f82', '--sign2': '#435167', '--sign-ink': '#f2f6fb', '--paper': '#f8f5ee', '--paper2': '#e3dccb', '--ink': '#1f2d3d', '--muted': '#5d6b7c', '--accent': '#2f6db5', '--stamp': '#2f6db5', '--glow': 'rgba(255, 255, 255, 0.3)', ...TAGS_VIVID } },
    ],
  },
  {
    layout: 'inventory',
    mark: { font: "'Nanum Myeongjo', serif", weight: 800 },
    name: '아이템 인벤토리',
    desc: '요일마다 아이템 툴팁 한 장, 방송 분류에 따라 일반~전설 등급 색',
    mood: ['game'],
    fonts: ['nanumMyeongjo', 'pretendard'],
    component: Inventory,
    backdrop: DepthBack,
    front: DepthFront,
    palettes: [
      { id: 'classic', name: '클래식', dark: true, swatch: ['#121014', '#d6b06a', '#ffa033'], vars: { '--bg': '#0f0d10', '--card': '#1b181d', '--ink': '#f1ece4', '--muted': '#a69d93', '--frame': '#d6b06a', '--accent': '#d6b06a', '--r-common': '#c4c4c4', '--r-uncommon': '#62d46c', '--r-rare': '#4ea1ff', '--r-epic': '#b779ff', '--r-legendary': '#ffa033' } },
      { id: 'arcane', name: '아케인', dark: true, swatch: ['#0e0a1c', '#a98bff', '#4ea1ff'], vars: { '--bg': '#0b0817', '--card': '#16112a', '--ink': '#efeaff', '--muted': '#a49cc4', '--frame': '#a98bff', '--accent': '#a98bff', '--r-common': '#c4c4c4', '--r-uncommon': '#62d46c', '--r-rare': '#4ea1ff', '--r-epic': '#b779ff', '--r-legendary': '#ffa033' } },
      { id: 'crystal', name: '크리스탈', swatch: ['#eef1f7', '#5b6b8c', '#e8590c'], vars: { '--bg': '#e9edf4', '--card': '#ffffff', '--ink': '#1b2233', '--muted': '#5f6a80', '--frame': '#5b6b8c', '--accent': '#5b6b8c', '--r-common': '#7d8590', '--r-uncommon': '#2f9e44', '--r-rare': '#1c7ed6', '--r-epic': '#8b3fe0', '--r-legendary': '#e8590c' } },
    ],
  },
  {
    layout: 'hud',
    mark: { font: "'Pretendard Variable', Pretendard, sans-serif", weight: 900 },
    name: '택티컬 HUD',
    desc: '작전 브리핑 화면처럼 격자·레이더·작전 번호가 붙은 일정',
    mood: ['game'],
    fonts: ['chakraPetch', 'pretendard'],
    component: Hud,
    backdrop: DepthBack,
    front: DepthFront,
    modes: { wide: 'rows' },
    palettes: [
      { id: 'tactical', name: '택티컬', dark: true, swatch: ['#0b0e09', '#ff8a1f', '#9be15d'], vars: { '--bg': '#0b0e09', '--panel': 'rgba(200, 230, 160, 0.05)', '--line': 'rgba(200, 230, 160, 0.17)', '--ink': '#e6eedb', '--muted': '#9aa78b', '--accent': '#ff8a1f', '--ok': '#9be15d', ...TAGS_NEON } },
      { id: 'arctic', name: '아크틱', dark: true, swatch: ['#050d14', '#38d6ff', '#5effc8'], vars: { '--bg': '#050d14', '--panel': 'rgba(140, 220, 255, 0.05)', '--line': 'rgba(140, 220, 255, 0.18)', '--ink': '#e2f4ff', '--muted': '#8aa9bd', '--accent': '#38d6ff', '--ok': '#5effc8', ...TAGS_NEON } },
      { id: 'redalert', name: '레드 얼럿', dark: true, swatch: ['#0f0606', '#ff3b30', '#ffcc4d'], vars: { '--bg': '#0f0606', '--panel': 'rgba(255, 120, 110, 0.05)', '--line': 'rgba(255, 120, 110, 0.18)', '--ink': '#ffeae7', '--muted': '#bb9592', '--accent': '#ff3b30', '--ok': '#ffcc4d', ...TAGS_NEON } },
    ],
  },
  {
    layout: 'esports',
    mark: { font: "'Black Han Sans', sans-serif", weight: 400 },
    name: '이스포츠 매치',
    desc: '리그 중계 그래픽처럼 기울어진 띠와 굵은 기울임 글자',
    mood: ['game', 'bold'],
    fonts: ['blackHanSans', 'pretendard'],
    component: Esports,
    backdrop: DepthBack,
    front: DepthFront,
    palettes: [
      { id: 'champion', name: '챔피언스', dark: true, swatch: ['#070b1f', '#f5c542', '#3d6bff'], vars: { '--bg': '#070b1f', '--bg2': '#121a46', '--panel': 'rgba(255, 255, 255, 0.08)', '--panel2': 'rgba(255, 255, 255, 0.02)', '--ink': '#f4f6ff', '--muted': '#a3aad0', '--accent': '#f5c542', '--accent2': '#3d6bff', '--on-accent': '#13100a', ...TAGS_NEON } },
      { id: 'blaze', name: '블레이즈', dark: true, swatch: ['#0c0607', '#ff5a1f', '#ffb020'], vars: { '--bg': '#0c0607', '--bg2': '#2a0c0a', '--panel': 'rgba(255, 255, 255, 0.08)', '--panel2': 'rgba(255, 255, 255, 0.02)', '--ink': '#fff3ee', '--muted': '#c9a7a0', '--accent': '#ff5a1f', '--accent2': '#ffb020', '--on-accent': '#160603', ...TAGS_NEON } },
      { id: 'volt', name: '볼트', swatch: ['#e9edf5', '#2b59ff', '#0b1020'], vars: { '--bg': '#e4e9f3', '--bg2': '#ffffff', '--panel': '#ffffff', '--panel2': '#f1f4fa', '--ink': '#0b1020', '--muted': '#566079', '--accent': '#2b59ff', '--accent2': '#00c2ff', '--on-accent': '#ffffff', ...TAGS_VIVID } },
    ],
  },
  {
    layout: 'neon',
    mark: { font: "Orbit, sans-serif", weight: 400 },
    name: '네온 사인',
    desc: '빛나는 선과 원근 격자, 게임·심야 방송에 어울리는 사이버 무드',
    mood: ['bold', 'retro'],
    fonts: ['orbit', 'pretendard'],
    component: Neon,
    backdrop: DepthBack,
    front: DepthFront,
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
    mark: { font: "'Nanum Pen Script', cursive", weight: 400 },
    name: '다이어리',
    desc: '모눈 노트에 붙인 포스트잇과 손글씨, 아기자기한 감성',
    mood: ['cute'],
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
    mark: { font: "Galmuri11, monospace", weight: 400 },
    name: '픽셀 RPG',
    desc: '도트 글꼴과 게임 창 테두리, 방송한 날만큼 차는 HP 막대',
    mood: ['game', 'retro'],
    fonts: ['galmuri'],
    component: Pixel,
    backdrop: DepthBack,
    front: DepthFront,
    palettes: [
      {
        id: 'gameboy', name: '게임보이', swatch: ['#9bbc0f', '#306230', '#0f380f'],
        vars: { '--bg': '#9bbc0f', '--dither': 'rgba(15, 56, 15, 0.07)', '--panel': '#c4d96a', '--panel-off': '#a9c447', '--frame': '#0f380f', '--hi': '#d8e88c', '--lo': '#8bac0f', '--drop': 'rgba(15, 56, 15, 0.35)', '--ink': '#0f380f', '--muted': '#306230', '--accent': '#306230', '--accent2': '#c4d96a', '--on-accent': '#e0f0a0', '--hp': '#306230',
          '--tag-talk': '#0f380f', '--tag-game': '#0f380f', '--tag-music': '#0f380f', '--tag-collab': '#0f380f', '--tag-content': '#0f380f', '--tag-special': '#0f380f', '--tag-art': '#0f380f', '--tag-watch': '#0f380f', '--tag-rank': '#0f380f', '--tag-scrim': '#0f380f', '--tag-tourney': '#0f380f', '--tag-newgame': '#0f380f' },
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
    mark: { font: "'Nanum Myeongjo', serif", weight: 800 },
    name: '매거진',
    desc: '명조 큰 제목과 가는 괘선, 잡지 편성표 같은 단정함',
    mood: ['clean'],
    fonts: ['nanumMyeongjo', 'gowunBatang', 'pretendard'],
    component: Editorial,
    palettes: [
      { id: 'mono', name: '모노', swatch: ['#f2efe8', '#d23c2a', '#141414'], vars: { '--bg': '#f2efe8', '--ink': '#141414', '--muted': '#5c5850', '--accent': '#d23c2a' } },
      { id: 'kraft', name: '크라프트', swatch: ['#e6d6bc', '#9c3b1b', '#2b1d10'], vars: { '--bg': '#e6d6bc', '--ink': '#2b1d10', '--muted': '#66503a', '--accent': '#9c3b1b' } },
      { id: 'burgundy', name: '버건디', dark: true, swatch: ['#2b0d13', '#e9b45f', '#f6e8da'], vars: { '--bg': '#2b0d13', '--ink': '#f6e8da', '--muted': '#cbb19d', '--accent': '#e9b45f' } },
    ],
  },
  {
    layout: 'timeline',
    mark: { font: "'Pretendard Variable', Pretendard, sans-serif", weight: 900 },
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
    mark: { font: "'Black Han Sans', sans-serif", weight: 400 },
    name: '팝 브루탈',
    desc: '두꺼운 테두리와 밀린 그림자, 망점과 별 스티커로 시선 집중',
    mood: ['bold', 'cute'],
    fonts: ['blackHanSans', 'pretendard'],
    component: Pop,
    palettes: [
      { id: 'lemon', name: '레몬', swatch: ['#ffe14d', '#ff4d8d', '#121212'], vars: { '--bg': '#ffe14d', '--card': '#ffffff', '--ink': '#121212', '--accent': '#ff4d8d', '--on-accent': '#ffffff', '--c1': '#ff8fb5', '--c2': '#7fb2ff', '--c3': '#6fe0bd', ...TAGS_VIVID } },
      { id: 'tomato', name: '토마토', swatch: ['#ff6b3d', '#1e3dff', '#1a1a1a'], vars: { '--bg': '#ff6b3d', '--card': '#fff6e6', '--ink': '#1a1a1a', '--accent': '#1e3dff', '--on-accent': '#ffffff', '--c1': '#ffd23f', '--c2': '#9fd8ff', '--c3': '#ffb8d0', ...TAGS_VIVID } },
      { id: 'cobalt', name: '코발트', swatch: ['#4b6bff', '#ffe14d', '#0f0f1a'], vars: { '--bg': '#4b6bff', '--card': '#ffffff', '--ink': '#0f0f1a', '--accent': '#ffe14d', '--on-accent': '#0f0f1a', '--c1': '#ffe14d', '--c2': '#ff9bc0', '--c3': '#8ff0c8', ...TAGS_VIVID } },
    ],
  },
  {
    layout: 'ticket',
    mark: { font: "'Do Hyeon', sans-serif", weight: 400 },
    name: '티켓',
    desc: '하루 한 장씩 뜯어 쓰는 입장권, 절취선과 바코드',
    mood: ['bold'],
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
    layout: 'broadcast',
    mark: { font: "'Do Hyeon', sans-serif", weight: 400 },
    name: '온에어 편성표',
    desc: '방송국 편성표처럼 요일·시간·프로그램 칸과 자막 띠',
    mood: ['bold', 'clean'],
    fonts: ['pretendard', 'doHyeon'],
    component: Broadcast,
    backdrop: DepthBack,
    front: DepthFront,
    modes: { wide: 'rows' },
    palettes: [
      { id: 'onair', name: '온에어', dark: true, swatch: ['#0b0b0d', '#ff2d3d', '#ffffff'], vars: { '--bg': '#0b0b0d', '--panel': '#151518', '--ink': '#ffffff', '--muted': '#9d9da6', '--accent': '#ff2d3d', ...TAGS_NEON } },
      { id: 'retro', name: '레트로 TV', swatch: ['#efe3c8', '#e2552d', '#2b2118'], vars: { '--bg': '#efe3c8', '--panel': '#f8efdb', '--ink': '#2b2118', '--muted': '#6a5a46', '--accent': '#d4481f', ...TAGS_VIVID } },
      { id: 'news', name: '뉴스룸', dark: true, swatch: ['#0a1a33', '#ffcc00', '#ffffff'], vars: { '--bg': '#0a1a33', '--panel': '#10264a', '--ink': '#ffffff', '--muted': '#a9b8d3', '--accent': '#ffcc00', ...TAGS_NEON } },
    ],
  },
  ...NATURE,
  ...SPORTS,
  {
    layout: 'rivals',
    name: '라이벌 듀얼',
    desc: '로블록스 라이벌 방송용. 파란 하늘 아래 타일 경기장과 흰 테두리를 두른 빨간 상대',
    mood: ['game', 'bold'],
    fonts: ['blackHanSans', 'russoOne', 'pretendard'],
    mark: { font: "'Black Han Sans', sans-serif", weight: 400 },
    component: Rivals,
    backdrop: RivalsBack,
    front: DepthFront,
    palettes: [
      { id: 'arena', name: '듀얼 아레나', swatch: ['#e4e2f4', '#f5142a', '#2b8cf0'], vars: { '--bg': '#d6d3ec', '--sky1': '#1f86f2', '--sky2': '#c4e4ff', '--cloud': '#ffffff', '--t-front': '#e9e7f6', '--t-side': '#b4b0da', '--t-floor': '#d9d6ee', '--t-top': '#f6f5fc', '--t-dim': '#7f7ab8', '--seam': '#8480b4', '--foe': '#ff1226', '--line': '#ffffff', '--card': '#ffffff', '--card-lip': '#aaa6d2', '--card-off': 'rgba(247, 246, 254, 0.86)', '--date-bg': '#1c1f38', '--date-ink': '#ffffff', '--ink': '#1c1f38', '--muted': '#5f6284', '--accent': '#ee1226', ...TAGS_VIVID } },
      { id: 'frost', name: '프리즈', swatch: ['#d3f0fd', '#0a78d6', '#ff1226'], vars: { '--bg': '#bfe6f8', '--sky1': '#35b2f2', '--sky2': '#e6f8ff', '--cloud': '#ffffff', '--t-front': '#dcf3fd', '--t-side': '#8dcbec', '--t-floor': '#b7e2f6', '--t-top': '#f4fcff', '--t-dim': '#3f93c6', '--seam': '#58a5d0', '--foe': '#ff1226', '--line': '#ffffff', '--card': '#ffffff', '--card-lip': '#7fbfe0', '--card-off': 'rgba(244, 252, 255, 0.86)', '--date-bg': '#0a66bd', '--date-ink': '#ffffff', '--ink': '#0c2a44', '--muted': '#4a6f8c', '--accent': '#0a66bd', ...TAGS_VIVID } },
      { id: 'night', name: '나이트 듀얼', dark: true, swatch: ['#1a1c3a', '#ff3347', '#6f74c9'], vars: { '--bg': '#141631', '--sky1': '#070a20', '--sky2': '#3a3a86', '--cloud': '#4d4fa0', '--cloud-a': '0.5', '--t-front': '#3b3e74', '--t-side': '#25274f', '--t-floor': '#2c2f5c', '--t-top': '#4f5394', '--t-dim': '#0c0e24', '--seam': '#7b80d6', '--foe': '#ff2438', '--line': '#ffffff', '--card': '#1a1c36', '--card-lip': '#0a0b1c', '--card-off': 'rgba(18, 20, 42, 0.78)', '--date-bg': '#e3142a', '--date-ink': '#ffffff', '--ink': '#f3f3ff', '--muted': '#a6a9d6', '--accent': '#ff4356', '--tag-ink': '#0b0b1a', ...TAGS_NEON } },
    ],
  },
]

// 갤러리에 보이는 카테고리 순서. 계절·자연 틀을 맨 앞에, 그다음 스포츠, 게임 방송용 틀(라이벌 듀얼부터).
const ORDER = ['season', 'forest', 'sea', 'soccer', 'baseball', 'basketball', 'rivals', 'esports', 'hud', 'inventory', 'quest', 'arcade', 'pixel', 'patch', 'neon', 'broadcast', 'pop', 'ticket', 'timeline', 'editorial', 'planner']
const rank = (l) => (ORDER.includes(l.layout) ? ORDER.indexOf(l.layout) : ORDER.length)
const SORTED = [...LAYOUTS].sort((a, b) => rank(a) - rank(b))

export const CATEGORIES = SORTED.map((l) => ({
  id: l.layout,
  name: l.name,
  desc: l.desc,
  mood: l.mood,
  count: l.palettes.length,
  first: `${l.layout}-${l.palettes[0].id}`,
}))

export const TEMPLATES = SORTED.flatMap((l) =>
  l.palettes.map((p) => ({
    id: `${l.layout}-${p.id}`,
    layout: l.layout,
    palette: p.id,
    name: l.name,
    paletteName: p.name,
    desc: l.desc,
    mood: l.mood,
    dark: Boolean(p.dark),
    fonts: l.fonts,
    modes: l.modes,
    mark: l.mark,
    backdrop: l.backdrop,
    front: l.front,
    component: l.component,
    swatch: p.swatch,
    vars: p.vars,
  })),
)

export const LAYOUT_COUNT = LAYOUTS.length

export function templatesOf(categoryId) {
  return TEMPLATES.filter((t) => t.layout === categoryId)
}

export function getTemplate(id) {
  return TEMPLATES.find((t) => t.id === id) || TEMPLATES[0]
}

export function siblingsOf(id) {
  const tpl = getTemplate(id)
  return TEMPLATES.filter((t) => t.layout === tpl.layout)
}
