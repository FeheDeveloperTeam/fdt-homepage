export const GAME_LABELS = { maimaidx: '마이마이 DX', chunithm: '츄니즘' }

// 북마크에 넣을 코드. 누른 사이트가 maimai DX NET·CHUNITHM-NET일 때만 이 사이트의 rhythm-import.js를 불러온다.
export function bookmarkletCode(origin) {
  return (
    "javascript:(function(){var h=location.host;if(h!=='maimaidx-eng.com'&&h!=='chunithm-net-eng.com'){" +
    "alert('maimai DX NET 또는 CHUNITHM-NET(인터내셔널)에 로그인한 화면에서 눌러 주세요.');return}" +
    `var s=document.createElement('script');s.src='${origin}/DiscordBot/Chiyumi/rhythm-import.js?t='+Date.now();` +
    'document.body.appendChild(s)})()'
  )
}
