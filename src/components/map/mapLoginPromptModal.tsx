/**
 * [동글맵] 비회원 로그인 유도 모달
 * 장소 선택·쓰기 시도·15초 체류 시 띄운다. 닫기 버튼·바깥 클릭·Esc 닫기가 없고 버튼은 로그인 하나뿐이다.
 * 뒤 지도는 흐리게 가리되, 헤더(z-50)보다 아래(z-40)에 두어 다른 메뉴로는 떠날 수 있게 한다.
 * 로그인 버튼을 누르면 보던 주소를 남겨 로그인(가입) 후 같은 화면으로 돌아온다.
 */
import { useLocation, useNavigate } from 'react-router-dom';

import Button from '@/components/common/inputs/button';
import { useModalStore } from '@/stores/modalStore';
import { trackEvent } from '@/utils/analytics/analytics';
import { markLoginOrigin } from '@/utils/auth/loginOrigin';

export default function MapLoginPromptModal() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const content = useModalStore((state) => state.mapLoginPrompt);
  const closeModal = useModalStore((state) => state.closeModal);

  const goToLogin = () => {
    trackEvent('login_prompt_clicked', { trigger: content?.trigger, page: content?.page });
    markLoginOrigin('map', pathname);
    closeModal();
    navigate('/login');
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-overlay p-4 backdrop-blur-md">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="map-login-prompt-title"
        aria-describedby="map-login-prompt-description"
        className="flex w-full max-w-120 flex-col items-center gap-6 rounded-2xl bg-white p-6 lg:p-10"
      >
        <div className="flex flex-col items-center gap-2 text-center text-coolgray-90">
          <h2 id="map-login-prompt-title" className="text-heading-5 lg:text-heading-4">
            동글맵을 계속 보려면 로그인해주세요
          </h2>
          <p id="map-login-prompt-description" className="break-keep text-body-s lg:text-body-m">
            1초 로그인으로 동글인 보증 동국대 주변 맛집과 리뷰까지 모두 열어볼 수 있어요!
          </p>
        </div>
        {/* 닫을 수 없는 모달이라 열리자마자 유일한 버튼으로 포커스를 옮긴다. */}
        <Button className="w-full break-keep" autoFocus onClick={goToLogin}>
          로그인하고 더 많은 정보 보기
        </Button>
      </div>
    </div>
  );
}
