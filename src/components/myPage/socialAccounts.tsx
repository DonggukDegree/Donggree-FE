/** [마이페이지] 수단 변경 전 유지할 계정으로 다시 인증한다. */
import { useEffect, useState } from 'react';

import googleIcon from '@/assets/google-login.svg';
import Kakao from '@/assets/kakao.svg?react';
import naverIcon from '@/assets/naver-icon-green.png';
import useSocialAccounts from '@/hooks/auth/useSocialAccounts';
import { useModalStore } from '@/stores/modalStore';
import type { TProvider } from '@/types/auth/TSocialAccount';
import { providerLabels } from '@/utils/auth/social';

function ProviderIcon({ provider }: { provider: TProvider }) {
  if (provider === 'NAVER') return <img alt="" className="size-12 rounded-full lg:size-14" src={naverIcon} />;
  if (provider === 'KAKAO')
    return (
      <span aria-hidden className="flex size-12 items-center justify-center rounded-full bg-[#FEE500] lg:size-14">
        <Kakao className="size-6 lg:size-7" />
      </span>
    );
  return (
    <span
      aria-hidden
      className="flex size-12 items-center justify-center rounded-full border border-coolgray-20 bg-white lg:size-14"
    >
      <span className="flex size-6 items-center justify-center overflow-hidden lg:size-7">
        <img alt="" className="size-12 max-w-none shrink-0 lg:size-14" src={googleIcon} />
      </span>
    </span>
  );
}

export default function SocialAccounts({ hasUnsavedChanges = false }: { hasUnsavedChanges?: boolean }) {
  const [selected, setSelected] = useState<TProvider | null>(null);
  const { data, isError, refetch, start, providers, connected } = useSocialAccounts();
  const openSocialUnlink = useModalStore((state) => state.openSocialUnlink);
  useEffect(
    () => () => {
      const modal = useModalStore.getState();
      if (modal.type === 'socialUnlink') modal.closeModal();
    },
    [],
  );
  return (
    <section className="flex w-full max-w-80 flex-col gap-2 text-coolgray-90 lg:w-80">
      <h2 className="text-body-m">간편 로그인 관리</h2>
      {isError ? (
        <button type="button" className="cursor-pointer" onClick={() => void refetch()}>
          연결 목록 다시 불러오기
        </button>
      ) : !data ? (
        <p>확인하고 있어요</p>
      ) : (
        <>
          <div className="flex items-start justify-evenly">
            {providers.map((target) => {
              const linked = connected.includes(target);
              const action = linked ? '연동 해제' : '연동하기';
              const disabled = !connected.some((provider) => provider !== target);
              return (
                <button
                  key={target}
                  type="button"
                  aria-label={providerLabels[target] + ' ' + action}
                  aria-haspopup={linked ? 'dialog' : undefined}
                  aria-expanded={linked ? undefined : selected === target}
                  className="flex min-w-0 flex-1 flex-col items-center gap-2 rounded-xl py-2 enabled:cursor-pointer enabled:hover:bg-coolgray-10 aria-expanded:bg-coolgray-10 disabled:cursor-not-allowed"
                  disabled={disabled || start.isPending}
                  onClick={() => {
                    if (linked) {
                      setSelected(null);
                      openSocialUnlink(target, hasUnsavedChanges);
                    } else {
                      setSelected(selected === target ? null : target);
                    }
                  }}
                >
                  <ProviderIcon provider={target} />
                  <span
                    className={
                      linked
                        ? 'whitespace-nowrap text-body-s text-coolgray-60'
                        : 'whitespace-nowrap text-body-s font-semibold text-primary-90'
                    }
                  >
                    {action}
                  </span>
                </button>
              );
            })}
          </div>
          {selected && !connected.includes(selected) && connected.length > 0 && (
            <div className="flex flex-col gap-2 rounded-xl bg-primary-30 p-3">
              <p className="break-keep text-body-s">
                {providerLabels[selected]} 계정을 연동하려면 기존 로그인 수단으로 다시 인증해 주세요.
              </p>
              {hasUnsavedChanges && (
                <p className="break-keep text-body-s text-alert" role="status">
                  인증 화면으로 이동하면 수정 중인 내용이 사라져요. 프로필을 먼저 저장해 주세요.
                </p>
              )}
              {connected.map((verifyWith) => (
                <button
                  key={verifyWith}
                  type="button"
                  className="min-h-11 rounded-xl bg-white px-3 text-body-m text-primary-60 enabled:cursor-pointer disabled:cursor-not-allowed"
                  disabled={start.isPending}
                  onClick={() => start.mutate({ target: selected, verifyWith, removal: false })}
                >
                  {providerLabels[verifyWith]}로 확인하기
                </button>
              ))}
              <button
                type="button"
                className="min-h-10 text-body-s text-coolgray-60 enabled:cursor-pointer disabled:cursor-not-allowed"
                disabled={start.isPending}
                onClick={() => setSelected(null)}
              >
                취소
              </button>
            </div>
          )}
          {connected.length === 1 && !selected && (
            <p className="text-center text-body-s text-coolgray-60">로그인 수단은 최소 하나가 필요해요.</p>
          )}
        </>
      )}
    </section>
  );
}
