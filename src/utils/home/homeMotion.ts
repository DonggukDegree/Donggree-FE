/**
 * [홈 > 모션] 애니메이션 라이브러리(gsap) 지연 로드
 * gsap은 약 113KB라 첫 화면 번들에 넣으면 홈이 아닌 화면까지 표시가 늦어진다. 화면을 그린 뒤 받아서 시작한다.
 * 첫 화면의 등장 효과는 늦게 시작하면 글자가 사라졌다 다시 나타나므로 여기 두지 않고 home.css가 맡는다.
 */
const loadModules = async () => {
  const [{ gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')]);
  gsap.registerPlugin(ScrollTrigger);
  return { gsap, ScrollTrigger };
};

export type THomeMotionModules = Awaited<ReturnType<typeof loadModules>>;

let loaded: THomeMotionModules | null = null;

/** root 안에서 애니메이션을 시작하고 정리 함수를 돌려준다. 받기 전에 정리하면 시작하지 않는다. */
export const startHomeMotion = (root: HTMLElement, setup: (modules: THomeMotionModules) => void | (() => void)) => {
  let disposed = false;
  let context: gsap.Context | null = null;
  const start = (modules: THomeMotionModules) => {
    if (disposed) return;
    // setup이 돌려준 정리 함수는 context.revert()가 함께 부른다.
    context = modules.gsap.context(() => setup(modules), root);
  };
  // 이미 받았으면 바로 시작해, 단계를 바꿀 때 새 내용이 먼저 보였다가 움직이는 깜빡임을 막는다.
  if (loaded) start(loaded);
  else {
    loadModules()
      .then((modules) => {
        loaded = modules;
        start(modules);
      })
      .catch(() => {
        /* 애니메이션을 받지 못해도 내용은 그대로 보인다. */
      });
  }
  return () => {
    disposed = true;
    context?.revert();
  };
};
