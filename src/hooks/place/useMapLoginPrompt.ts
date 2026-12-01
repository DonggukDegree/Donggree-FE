/**
 * [동글맵] 비회원 로그인 유도 예약
 * 비회원이 지도(장소 주소 직접 진입 포함)에 들어온 뒤 15초가 지나면 유도를 띄운다. 그 전까지는 장소 정보도 그대로 보인다.
 * 지도 안에서 장소를 오가도 지도 화면이 유지되므로 시간은 이어진다. 지도를 떠나면 예약을 취소하고 떠 있는 유도를 닫는다.
 */
import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

import { closeMapLoginPrompt, promptMapLogin, scheduleMapLoginPrompt } from '@/utils/place/mapLoginPrompt';

export default function useMapLoginPrompt(isGuest: boolean) {
  const { pathname } = useLocation();
  // 예약이 끝나는 시점의 주소로 화면 구분을 기록한다.
  const pathRef = useRef(pathname);
  useEffect(() => {
    pathRef.current = pathname;
  }, [pathname]);

  useEffect(() => scheduleMapLoginPrompt(isGuest, (trigger) => promptMapLogin(trigger, pathRef.current)), [isGuest]);

  useEffect(() => closeMapLoginPrompt, []);
}
