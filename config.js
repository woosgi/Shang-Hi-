/* Shang-Hi👋 설정
 *
 * 애플 지도(MapKit JS)를 쓰려면 아래 mapkitToken에 애플 지도 토큰을 넣으세요.
 *   1) developer.apple.com/account (애플 개발자 프로그램 가입 필요, 연 129,000원)
 *   2) Certificates, Identifiers & Profiles → Keys 옆 "Maps" → MapKit JS 토큰 만들기
 *      (도메인 제한: woosgi.github.io)
 *   3) 받은 긴 글자를 아래 '' 사이에 붙여넣고 저장
 * 비워 두면 오픈스트리트맵 지도와 길찾기로 동작해요.
 */
window.SH_CONFIG = {
  // 메뉴판 AI 키 (Gemini AIza…). 넣어 두면 누구나 키 입력 없이 사진만 찍으면 돼요.
  // 꼭 Google Cloud에서 이 키를 'woosgi.github.io' 웹사이트에서만 쓰도록 제한해 두세요.
  aiKey: '',
  mapkitToken: ''
};
