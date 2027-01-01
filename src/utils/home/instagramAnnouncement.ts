/** [홈] 공식 인스타그램 개설 안내의 브라우저별 숨김 설정. */
const DISMISSED_KEY = 'donggree.instagramAnnouncement.dismissed';
let dismissedInMemory = false;

export function isInstagramAnnouncementDismissed() {
  if (dismissedInMemory) return true;
  try {
    return localStorage.getItem(DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}

export function dismissInstagramAnnouncement() {
  dismissedInMemory = true;
  try {
    localStorage.setItem(DISMISSED_KEY, '1');
  } catch {
    // 저장소를 쓸 수 없으면 이 페이지의 생명주기 동안만 유지한다.
  }
}
