/** [로그인] 로그인 화면과 기존 계정 확인 모달에 같은 제공자 버튼을 사용한다. */
import googleIcon from '@/assets/google-login.svg';
import Kakao from '@/assets/kakao.svg?react';
import naverButton from '@/assets/naver-login.png';
import type { TProvider } from '@/types/auth/TSocialAccount';
import { providerLabels } from '@/utils/auth/social';

const colors = {
  KAKAO: 'bg-[#FEE500] text-black',
  GOOGLE: 'border border-coolgray-20 bg-white text-[#1F1F1F]',
  NAVER: 'bg-[#03A94D] text-white',
};

interface ISocialLoginButtonProps {
  provider: TProvider;
  recent?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

export default function SocialLoginButton({ provider, recent, disabled, onClick }: ISocialLoginButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`relative flex h-14 w-full items-center justify-center gap-2 rounded-xl text-body-m font-medium enabled:cursor-pointer disabled:cursor-not-allowed enabled:hover:brightness-95 disabled:opacity-50 ${colors[provider]}`}
    >
      {provider === 'KAKAO' && <Kakao aria-hidden className="size-6 shrink-0" />}
      {provider === 'GOOGLE' && (
        <span aria-hidden className="flex size-5 shrink-0 items-center justify-center overflow-hidden">
          <img src={googleIcon} alt="" className="size-10 max-w-none shrink-0" />
        </span>
      )}
      {provider === 'NAVER' ? (
        <img src={naverButton} alt="네이버 로그인" className="h-14 w-auto max-w-full rounded-xl object-contain" />
      ) : (
        <span>{provider === 'KAKAO' ? '카카오톡으로' : providerLabels[provider] + '로'} 로그인</span>
      )}
      {recent && (
        <span className="pointer-events-none absolute -top-3 right-2 rounded-full bg-coolgray-90 px-2.5 py-1 text-xs font-semibold text-white shadow-sm">
          최근 로그인
        </span>
      )}
    </button>
  );
}
