/**
 * [홈 > 첫 HTML] 자바스크립트를 받기 전에 보인 홈 첫 화면(homeShell.html)을 실제 화면이 이어받는다.
 * index.html의 인라인 스크립트가 홈 주소에서만 첫 화면을 넣고 window.__homeShell을 남긴다.
 */
declare global {
  // 브라우저 전역 타입을 넓히는 선언이라 이름을 바꿀 수 없다.
  // eslint-disable-next-line @typescript-eslint/naming-convention
  interface Window {
    __homeShell?: { startClicked: boolean };
  }
}

/** 첫 화면의 등장 효과가 진행된 시간(ms). 화면이 바뀐 뒤 처음부터 다시 떠오르지 않도록 이 시점부터 잇는다. */
export const readHomeShellElapsed = () => {
  if (typeof window === 'undefined' || !window.__homeShell) return 0;
  // 가장 늦게 끝나는 효과(궤도 그림)를 기준으로 본다. 움직임 줄이기 설정이면 효과가 없어 0이다.
  const [animation] = document.querySelector('.home-orbit-visual')?.getAnimations?.() ?? [];
  return Math.round(Number(animation?.currentTime ?? 0));
};

const FONT_CACHED_KEY = 'donggree.fontCached'; // index.html의 인라인 스크립트와 같은 이름

/** 이어받기를 끝내고, 실제 화면이 뜨기 전에 시작 버튼을 눌렀는지 돌려준다. */
export const finishHomeShell = () => {
  const startClicked = window.__homeShell?.startClicked ?? false;
  delete window.__homeShell;
  // 첫 방문에 기본 글꼴로 보인 화면을 동그리 글꼴로 되돌리고, 다 받으면 다음 방문부터 바로 쓰도록 남긴다.
  document.getElementById('root')?.style.removeProperty('font-family');
  void document.fonts?.ready.then(() => {
    try {
      localStorage.setItem(FONT_CACHED_KEY, '1');
    } catch {
      /* 저장하지 못하면 다음에도 기본 글꼴로 먼저 보여준다. */
    }
  });
  return startClicked;
};
