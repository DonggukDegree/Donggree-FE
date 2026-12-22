/**
 * [홈 화면에 추가] 안내 창
 * 안드로이드는 "추가"를 누르면 브라우저의 추가 창이 바로 뜬다. iOS는 웹에서 직접 추가할 수 없어 누를 곳을 순서대로 보여 준다.
 * 카카오톡 같은 앱 안의 브라우저에서는 추가할 수 없어 기본 브라우저로 먼저 연다.
 */
import { type ReactNode, useEffect } from 'react';
import { toast } from 'sonner';

import Button from '@/components/common/inputs/button';
import RoadmapSheet from '@/components/roadmap/roadmapSheet';
import { requestInstall, useInstallMethod, useInstallStore } from '@/stores/installStore';
import { useModalStore } from '@/stores/modalStore';
import { trackEvent } from '@/utils/analytics/analytics';
import { getExternalBrowserUrl, type TInstallMethod } from '@/utils/pwa/installGuide';

const ShareIcon = () => (
  <svg
    viewBox="0 0 24 24"
    role="img"
    aria-label="공유"
    className="mx-0.5 inline h-5.5 w-5.5 align-[-5px]"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M12 15V3.5M8 7l4-3.5L16 7M7.5 10.5H6A1.5 1.5 0 0 0 4.5 12v7A1.5 1.5 0 0 0 6 20.5h12a1.5 1.5 0 0 0 1.5-1.5v-7a1.5 1.5 0 0 0-1.5-1.5h-1.5" />
  </svg>
);

const STEPS: Record<Exclude<TInstallMethod, 'prompt'>, ReactNode[]> = {
  ios: [
    <>
      브라우저의 공유 버튼
      <ShareIcon />을 눌러요. 안 보이면 점 세 개 메뉴 안에 있어요
    </>,
    '목록을 내려 “홈 화면에 추가”를 눌러요',
    '오른쪽 위 “추가”를 누르면 끝이에요',
  ],
  android: ['브라우저의 메뉴 버튼을 눌러요', '“홈 화면에 추가” 또는 “앱 설치”를 눌러요', '“추가”를 누르면 끝이에요'],
  inApp: ['화면의 메뉴 버튼을 눌러요', '“다른 브라우저로 열기”를 눌러요', '열린 화면에서 홈 화면에 추가해요'],
};

// 브라우저의 완료 알림과 겹쳐도 한 번만 보이게 같은 id를 쓴다.
const notifyInstalled = () => toast.success('홈 화면에 동그리를 추가했어요', { id: 'install' });

export default function InstallModal() {
  const method = useInstallMethod();
  const isInstalled = useInstallStore((state) => state.isInstalled);
  const { installTrigger, closeModal } = useModalStore();
  const externalUrl =
    method === 'inApp' ? getExternalBrowserUrl(navigator.userAgent, `${window.location.origin}/`) : null;

  useEffect(() => {
    if (!isInstalled) return;
    notifyInstalled();
    closeModal();
  }, [isInstalled, closeModal]);

  // 창을 연 순간의 방법만 기록한다. 열어 둔 채 방법이 바뀌어도 다시 세지 않는다.
  useEffect(() => {
    const { prompt } = useInstallStore.getState();
    trackEvent('install_guide_open', { install_trigger: installTrigger, install_ready: prompt !== null });
  }, [installTrigger]);

  if (!method) return null;

  const install = async () => {
    trackEvent('install_click', { install_trigger: installTrigger });
    if (await requestInstall()) notifyInstalled();
    closeModal();
  };

  return (
    <RoadmapSheet
      title="동그리를 홈 화면에 추가할까요?"
      onClose={closeModal}
      footer={
        <>
          <Button variant="outlined" className="flex-1" onClick={closeModal}>
            {method === 'prompt' || externalUrl ? '나중에' : '확인'}
          </Button>
          {method === 'prompt' && (
            <Button className="flex-1" onClick={() => void install()}>
              추가
            </Button>
          )}
          {externalUrl && (
            <Button className="flex-1" onClick={() => window.location.assign(externalUrl)}>
              브라우저로 열기
            </Button>
          )}
        </>
      }
    >
      <div className="flex items-center gap-4">
        <img
          src="/app-icon-192.png"
          alt=""
          width={64}
          height={64}
          className="h-16 w-16 shrink-0 rounded-2xl border border-coolgray-10"
        />
        <p className="text-body-m break-keep text-coolgray-90">
          {installTrigger === 'notification'
            ? '홈 화면에서 연 동그리에서 알림을 켤 수 있어요.'
            : '앱처럼 한 번에 열고, 주소창 없이 넓은 화면으로 볼 수 있어요.'}
        </p>
      </div>
      {method !== 'prompt' && !externalUrl && (
        <ol className="mt-5 flex flex-col gap-3">
          {STEPS[method].map((step, index) => (
            <li key={`${method}-${index + 1}`} className="flex gap-3 text-[15px] leading-6 break-keep text-coolgray-90">
              <span
                aria-hidden="true"
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-30 text-[13px] font-medium text-primary-90"
              >
                {index + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      )}
    </RoadmapSheet>
  );
}
