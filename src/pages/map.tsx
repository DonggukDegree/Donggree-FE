/**
 * [동글맵] 페이지 (/map, /map/places/{id})
 * 비회원을 포함한 누구나 캠퍼스 주변 장소를 지도에서 본다. 장소 선택은 /map/places/{id} 주소로 남겨
 * 링크로 공유·검색 노출할 수 있고, 뒤로 가기(또는 닫기)로 /map에 돌아온다. 예전 ?place={id} 링크는 새 주소로 바꾼다.
 * 비회원은 장소를 누르거나 쓰기를 시도하거나 15초가 지나면 닫을 수 없는 로그인 유도를 받는다(들어오자마자 띄우지 않음).
 * 장소 주소는 장소명 제목·설명·구조화 데이터를 검색 정보로 내보내고, 검색엔진은 장소 목록의 링크를 따라간다.
 *
 * 카카오 지도는 표시용으로만 쓰고, 장소 데이터는 동그리 서버에서 받는다.
 * 장소 추가(주황 + 버튼)는 인증 학생만 진행하며, 지도 중심 핀으로 위치를 정한 뒤 입력 폼으로 넘어간다.
 * 장소 정보 시트의 정보 수정·신고도 인증 학생만 진행한다. 수정 폼을 닫으면 같은 장소 시트로 돌아오고,
 * 신고 모달은 시트 위에 띄운다.
 * 레이아웃은 /map에서만 폭 제한·푸터를 풀고 헤더 아래 화면 전체를 지도로 쓴다.
 * 이 브라우저에서 튜토리얼을 닫거나 끝까지 본 적이 없으면 처음 들어올 때 6단계 튜토리얼 모달을 띄운다.
 * 칩 줄 오른쪽 끝 ? 버튼(칩 영역과 나뉨)으로 사용 설명을 언제든 다시 볼 수 있다(닫기 가능).
 * 장소 목록(별점 높은 순, 칩으로 거른 결과)은 모바일에서 아래 시트, PC에서 왼쪽 패널로 보여준다. PC 패널은 오른쪽 가장자리
 * 손잡이로 숨기고, 장소를 고르면 같은 자리에 장소 정보가 뜬다. 목록은 가려 두기만 해서 닫으면 보던 위치로 돌아온다.
 * 오른쪽 아래 버튼: 확대·축소, 내 위치로 이동(브라우저 위치 권한, 위치는 화면에만 쓰고 저장·전송하지 않음). PC는 여기에
 * 북마크 목록(작은 팝업, 본인 북마크만), 학교로 이동, 장소 추가가 함께 있고, 모바일은 이 셋을 목록 시트 맨 위에 둔다.
 */
import { type CSSProperties, useEffect, useEffectEvent, useState } from 'react';
import { CustomOverlayMap, Map as KakaoMap, useKakaoLoader } from 'react-kakao-maps-sdk';
import { Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';

import ChevronDown from '@/assets/icons/chevron-down.svg?react';
import Help from '@/assets/icons/help.svg?react';
import Locate from '@/assets/icons/locate.svg?react';
import Plus from '@/assets/icons/plus.svg?react';
import School from '@/assets/icons/school.svg?react';
import Loading from '@/components/common/feedback/loading';
import MapSheet from '@/components/map/mapSheet';
import PlaceBookmarkPopover from '@/components/map/placeBookmarkPopover';
import PlaceCategoryChips from '@/components/map/placeCategoryChips';
import PlaceInfoEditForm from '@/components/map/placeInfoEditForm';
import PlaceList from '@/components/map/placeList';
import PlaceListActions from '@/components/map/placeListActions';
import PlaceMarkers from '@/components/map/placeMarkers';
import PlaceRegisterForm from '@/components/map/placeRegisterForm';
import PlaceRegisterLocator from '@/components/map/placeRegisterLocator';
import PlaceReportDialog from '@/components/map/placeReportDialog';
import PlaceSheet from '@/components/map/placeSheet';
import type { TPlaceOpenSource, TPlaceSheetMethod } from '@/constants/analytics';
import { CAMPUS_CENTER, MAP_INITIAL_LEVEL, MAP_MAX_LEVEL, MAP_MIN_LEVEL } from '@/constants/place';
import { POINT_HINTS } from '@/constants/point';
import { getPlacePagePath } from '@/constants/seo';
import useLoginPrompt from '@/hooks/auth/useLoginPrompt';
import usePublicViewer from '@/hooks/auth/usePublicViewer';
import useMapWriteGuard from '@/hooks/place/useMapWriteGuard';
import { useBookmarkedPlaceIds } from '@/hooks/place/usePlaceBookmarks';
import usePlaceDetail from '@/hooks/place/usePlaceDetail';
import usePlaces from '@/hooks/place/usePlaces';
import useIsWideScreen from '@/hooks/roadmap/useIsWideScreen';
import usePlacePageMeta from '@/hooks/seo/usePlacePageMeta';
import { useModalStore } from '@/stores/modalStore';
import type { TPlaceCategory, TPlaceDetail, TPlaceSubCategory, TPlaceSummary, TPlaceTag } from '@/types/place/TPlace';
import type { TLatLng } from '@/types/place/TPlaceForm';
import { trackEvent } from '@/utils/analytics/analytics';
import { trackErrorShown } from '@/utils/analytics/analyticsError';
import { guardGuestAction, promptLogin } from '@/utils/auth/loginPrompt';
import { getErrorStatus } from '@/utils/error';
import { hasSeenMapOnboarding } from '@/utils/place/mapOnboarding';
import { getSheetStageEvent, MAP_SHEET_HEIGHTS, type TMapSheetStage } from '@/utils/place/mapSheet';
import {
  ALL_PLACES_FILTER,
  filterPlaces,
  parsePlaceIdParam,
  selectCategoryFilter,
  sortPlacesByRating,
  toggleHiddenGemFilter,
  toggleSubCategoryFilter,
  toggleTagFilter,
  type TPlaceFilter,
} from '@/utils/place/place';

const KAKAO_MAP_KEY = import.meta.env.VITE_KAKAO_MAP_KEY;
type TMapMode = 'browse' | 'locate' | 'form' | 'edit';
const MAP_ZOOM_BUTTON_CLASS =
  'flex h-12 w-12 cursor-pointer items-center justify-center text-heading-5 text-coolgray-90 hover:text-primary-60 disabled:cursor-default disabled:text-coolgray-30';
// PC 왼쪽 패널 너비(w-100). 지도를 옮길 때 패널에 가려지지 않는 영역의 가운데로 맞춘다.
const PANEL_WIDTH_PX = 400;

// 주어진 곳이 보이는 영역의 가운데에 오도록 하는 지도 중심. 패널이 없는 모바일과 패널을 숨긴 PC는 그대로 쓴다.
const toVisibleCenter = (map: kakao.maps.Map, { lat, lng }: TLatLng, isPanelOpen: boolean) => {
  const target = new kakao.maps.LatLng(lat, lng);
  if (!isPanelOpen || !window.matchMedia('(min-width: 1024px)').matches) return target;
  const projection = map.getProjection();
  const point = projection.containerPointFromCoords(target);
  return projection.coordsFromContainerPoint(new kakao.maps.Point(point.x - PANEL_WIDTH_PX / 2, point.y));
};

export default function DonggleMap() {
  const { placeId: placeIdParam } = useParams();
  const [searchParams] = useSearchParams();
  const placeId = parsePlaceIdParam(placeIdParam ?? null);
  const legacyPlaceId = placeIdParam === undefined ? parsePlaceIdParam(searchParams.get('place')) : null;
  const { isGuest } = usePublicViewer();
  const { data: place, error } = usePlaceDetail(placeId);
  usePlacePageMeta(placeId, place, getErrorStatus(error) === 404);
  useLoginPrompt(isGuest);

  // 예전 공유 링크(/map?place={id})는 장소 주소로, 잘못된 장소 주소는 지도로 바꾼다.
  if (legacyPlaceId !== null) return <Navigate to={getPlacePagePath(legacyPlaceId)} replace />;
  if (placeIdParam !== undefined && placeId === null) return <Navigate to="/map" replace />;
  // 키가 없으면 SDK를 부르지 않는다. (로더 훅은 조건부로 호출할 수 없어 화면을 나눈다)
  if (!KAKAO_MAP_KEY) return <MapUnavailable />;
  return <DonggleMapView appKey={KAKAO_MAP_KEY} selectedId={placeId} isGuest={isGuest} />;
}

interface IMapViewProps {
  selectedId: number | null;
  isGuest: boolean;
}

function DonggleMapView({ appKey, ...props }: IMapViewProps & { appKey: string }) {
  const [isSdkLoading, sdkError] = useKakaoLoader({ appkey: appKey, libraries: ['services', 'clusterer'] });
  if (sdkError) return <MapUnavailable />;
  if (isSdkLoading) return <Loading />;
  return <DonggleMapCanvas {...props} />;
}

function DonggleMapCanvas({ selectedId, isGuest }: IMapViewProps) {
  const { data: places, isError, error, refetch } = usePlaces();
  const canWrite = useMapWriteGuard();
  // 로그인 유도가 떠 있는 동안 뒤 지도는 포커스·클릭을 받지 않는다.
  const isLoginPromptOpen = useModalStore((state) => state.type === 'loginPrompt');
  const [filter, setFilter] = useState<TPlaceFilter>(ALL_PLACES_FILTER);
  const [level, setLevel] = useState(MAP_INITIAL_LEVEL);
  // 등록 흐름: browse(둘러보기) → locate(핀 위치 지정) → form(입력). 등록 위치는 locate 확정 시점에 고정한다.
  const [mode, setMode] = useState<TMapMode>('browse');
  const [center, setCenter] = useState<TLatLng>(CAMPUS_CENTER);
  const [registerPoint, setRegisterPoint] = useState<TLatLng | null>(null);
  // 수정 폼은 시트에서 본 장소 값과 버전으로 채운다. 선택 장소(주소)는 그대로 두어 닫으면 시트로 돌아온다.
  const [editingPlace, setEditingPlace] = useState<TPlaceDetail | null>(null);
  const [reportingPlace, setReportingPlace] = useState<TPlaceDetail | null>(null);
  // 겹친 장소 묶음 핀의 목록. 지도를 누르거나 확대·축소하면 닫는다.
  const [openGroupKey, setOpenGroupKey] = useState<number | null>(null);
  // 내 위치는 브라우저에서만 쓰고 서버·GA로 보내지 않는다.
  const [myLocation, setMyLocation] = useState<TLatLng | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  // 모바일 아래 시트 단계. 장소 목록과 장소 정보가 같이 쓴다. 장소가 열리면(핀·링크·앞으로 가기) 접힌 시트만 중간으로 올린다.
  const [sheetStage, setSheetStage] = useState<TMapSheetStage>(selectedId === null ? 'peek' : 'half');
  const [stagedId, setStagedId] = useState(selectedId);
  if (stagedId !== selectedId) {
    setStagedId(selectedId);
    if (selectedId !== null && sheetStage === 'peek') setSheetStage('half');
  }
  const isWide = useIsWideScreen();
  const [isPanelOpen, setIsPanelOpen] = useState(true); // PC 왼쪽 패널(목록·장소 정보)
  const [isBookmarkOnly, setIsBookmarkOnly] = useState(false); // 모바일 북마크 버튼으로 목록을 좁힌 상태
  const bookmarkIds = useBookmarkedPlaceIds();
  const [map, setMap] = useState<kakao.maps.Map | null>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const visiblePlaces = filterPlaces(places ?? [], filter);
  const listedPlaces = sortPlacesByRating(
    isBookmarkOnly ? visiblePlaces.filter((place) => bookmarkIds.includes(place.id)) : visiblePlaces,
  );
  // 세부 칩 줄이 열리면 안내 문구를 그 아래로 내린다.
  const hasSubChipRow = filter.mode === 'hiddenGem' || filter.category !== null;
  const bannerTop = hasSubChipRow ? 'top-26' : 'top-16';
  const isBrowsing = mode === 'browse';
  const controlsBase = mode === 'locate' ? '208px' : MAP_SHEET_HEIGHTS[sheetStage === 'peek' ? 'peek' : 'half'];

  useEffect(() => {
    if (isError) trackErrorShown('donggle_map', error, true);
  }, [isError, error]);

  // 튜토리얼은 전역 모달이라, 뒤로 가기 등으로 지도를 떠나면 다른 화면에 남지 않도록 닫는다.
  useEffect(() => {
    if (!hasSeenMapOnboarding()) useModalStore.getState().openMapOnboarding();
    return () => {
      if (useModalStore.getState().type === 'mapOnboarding') useModalStore.getState().closeModal();
    };
  }, []);

  const panTo = (point: TLatLng) => {
    if (map) map.panTo(toVisibleCenter(map, point, isPanelOpen));
  };

  // 처음 뜬 지도도 패널에 가려지지 않는 영역 가운데에 학교가 오게 한다.
  const centerCampus = useEffectEvent((created: kakao.maps.Map) =>
    created.setCenter(toVisibleCenter(created, CAMPUS_CENTER, isPanelOpen)),
  );
  useEffect(() => {
    if (map) centerCampus(map);
  }, [map]);

  // 링크로 바로 들어온 경우에도 선택한 장소가 화면에 보이도록 옮긴다.
  const panToPlace = useEffectEvent((place: TPlaceSummary) => panTo({ lat: place.latitude, lng: place.longitude }));
  useEffect(() => {
    const target = places?.find((place) => place.id === selectedId);
    if (map && target) panToPlace(target);
  }, [map, places, selectedId]);

  // 시트를 처음 열 때만 기록을 쌓아 뒤로 가기로 닫히게 하고, 열린 상태에서 다른 장소를 고르면 교체한다.
  const showPlace = (placeId: number) =>
    navigate(getPlacePagePath(placeId), { replace: selectedId !== null, state: { placeOpened: true } });

  // 비회원도 고른 장소 주소로는 옮기고(로그인 후 그 장소로 돌아오도록) 로그인 유도를 띄운다.
  const openPlace = (place: TPlaceSummary, from: TPlaceOpenSource) => {
    trackEvent('place_select', { place_category: place.category, place_open_from: from });
    setIsPanelOpen(true);
    showPlace(place.id);
    if (isGuest) promptLogin('place_click', getPlacePagePath(place.id));
  };

  const closePlace = () => {
    if ((location.state as { placeOpened?: boolean } | null)?.placeOpened) navigate(-1);
    else navigate('/map', { replace: true });
  };

  const openPlaceFromList = (place: TPlaceSummary, rank: number) => {
    const from = isBookmarkOnly ? 'bookmarks' : 'list';
    trackEvent('place_list_select', { place_category: place.category, place_open_from: from, place_list_rank: rank });
    openPlace(place, from);
  };

  const closePlaceByButton = () => {
    trackEvent('place_detail_close', {
      place_sheet_method: 'close_button',
      place_sheet_stage: isWide ? 'panel' : sheetStage,
    });
    closePlace();
  };

  // 장소 정보를 끝까지 내리면 목록으로 바꾸면서 접는다.
  const changeSheetStage = (next: TMapSheetStage, method: TPlaceSheetMethod) => {
    const event = getSheetStageEvent(sheetStage, next, selectedId !== null);
    if (event) trackEvent(event.name, { place_sheet_method: method, place_sheet_stage: event.stage });
    setSheetStage(next);
    if (selectedId !== null && next === 'peek') closePlace();
  };

  const togglePanel = () => {
    trackEvent(isPanelOpen ? 'place_list_close' : 'place_list_open', {
      place_sheet_method: 'panel',
      place_sheet_stage: 'panel',
    });
    setIsPanelOpen(!isPanelOpen);
  };

  // 시트가 접혀 있으면 북마크 목록을 보이도록 시트를 올리고, 이미 보고 있으면 전체 목록으로 되돌린다.
  const toggleBookmarkOnly = () => {
    if (!guardGuestAction(isGuest, 'favorite', (trigger) => promptLogin(trigger, location.pathname))) return;
    const next = sheetStage === 'peek' || !isBookmarkOnly;
    if (next) trackEvent('place_bookmarks_open');
    setIsBookmarkOnly(next);
    if (sheetStage === 'peek') changeSheetStage('half', 'bookmark_button');
  };

  // 칩을 바꾸면 펼쳐 둔 겹친 장소 목록은 닫는다.
  const changeFilter = (next: TPlaceFilter) => {
    setFilter(next);
    setOpenGroupKey(null);
  };

  const selectCategory = (next: TPlaceCategory | null) => {
    trackEvent('place_category_select', { place_category: next ?? 'ALL' });
    changeFilter(selectCategoryFilter(filter, next));
  };

  const toggleHiddenGem = () => {
    if (filter.mode !== 'hiddenGem') trackEvent('place_category_select', { place_category: 'HIDDEN_GEM' });
    changeFilter(toggleHiddenGemFilter(filter));
  };

  const toggleSubCategory = (subCategory: TPlaceSubCategory) => {
    trackEvent('place_sub_filter_select', { place_filter: subCategory });
    changeFilter(toggleSubCategoryFilter(filter, subCategory));
  };

  const toggleTag = (tag: TPlaceTag) => {
    trackEvent('place_sub_filter_select', { place_filter: tag });
    changeFilter(toggleTagFilter(filter, tag));
  };

  // 지도 레벨은 숫자가 작을수록 확대. 레벨 변경은 onZoomChanged로 상태에 다시 반영된다.
  const zoomBy = (delta: number) => {
    const next = Math.min(MAP_MAX_LEVEL, Math.max(MAP_MIN_LEVEL, level + delta));
    if (next !== level) map?.setLevel(next, { animate: true });
  };

  const moveToCampus = () => {
    trackEvent('map_campus_move');
    // 목록이 지도를 가리지 않게 접는다. PC는 왼쪽 패널이라 그대로 둔다.
    if (!isWide && selectedId === null) changeSheetStage('peek', 'campus_button');
    map?.setLevel(MAP_INITIAL_LEVEL);
    panTo(CAMPUS_CENTER);
  };

  // 브라우저 위치 권한으로 현재 위치를 한 번 받아 지도를 옮기고 파란 점으로 표시한다. 너무 멀리 보고 있으면 기본 확대로 맞춘다.
  const moveToMyLocation = () => {
    if (isLocating) return;
    if (!('geolocation' in navigator)) {
      toast.error('이 브라우저에서는 현재 위치를 확인할 수 없어요.');
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setIsLocating(false);
        const point = { lat: position.coords.latitude, lng: position.coords.longitude };
        setMyLocation(point);
        if (level > MAP_INITIAL_LEVEL) map?.setLevel(MAP_INITIAL_LEVEL);
        panTo(point);
        trackEvent('map_my_location');
      },
      (geoError) => {
        setIsLocating(false);
        trackEvent('map_my_location_failed');
        toast.error(
          geoError.code === geoError.PERMISSION_DENIED
            ? '위치 권한을 허용하면 내 위치로 이동할 수 있어요. 브라우저 설정에서 위치 권한을 확인해주세요.'
            : '현재 위치를 확인하지 못했어요. 잠시 후 다시 시도해주세요.',
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  };

  const openHelp = () => {
    trackEvent('map_help_opened');
    useModalStore.getState().replayMapOnboarding();
  };

  // 비회원은 로그인 유도, 미인증 회원은 인증 안내를 받는다(버튼은 보인다). 서버도 쓰기 요청마다 다시 검증한다.
  const startRegister = () => {
    if (!canWrite()) return;
    trackEvent('place_register_start');
    if (selectedId !== null) navigate('/map', { replace: true });
    setMode('locate');
  };

  const startEdit = (place: TPlaceDetail) => {
    if (!canWrite()) return;
    trackEvent('place_edit_start', { place_category: place.category });
    setEditingPlace(place);
    setMode('edit');
  };

  const startReport = (place: TPlaceDetail) => {
    if (!canWrite()) return;
    trackEvent('place_report_start', { place_category: place.category });
    setReportingPlace(place);
  };

  const finishEdit = () => {
    setMode('browse');
    setEditingPlace(null);
  };

  const confirmLocation = () => {
    setRegisterPoint(center);
    setMode('form');
  };

  const finishRegister = (placeId: number) => {
    setMode('browse');
    setRegisterPoint(null);
    setFilter(ALL_PLACES_FILTER);
    setIsBookmarkOnly(false);
    setIsPanelOpen(true);
    showPlace(placeId);
  };

  // isolate: 카카오 지도 내부 z-index가 전역 모달(로그인 유도 등) 위로 올라오지 않도록 지도 화면을 한 층으로 묶는다.
  return (
    <div
      className="relative isolate min-h-0 w-full flex-1 overflow-hidden"
      inert={isLoginPromptOpen}
      data-hide-bottom-bar={isBrowsing ? undefined : true}
    >
      <KakaoMap
        onCreate={setMap}
        center={CAMPUS_CENTER}
        level={MAP_INITIAL_LEVEL}
        // react-kakao-maps-sdk의 minLevel은 카카오 setMaxLevel(가장 넓게 보는 레벨)에 대응한다. 이름이 반대라 주의.
        minLevel={MAP_MAX_LEVEL}
        className="h-full w-full"
        onZoomChanged={(target) => {
          setLevel(target.getLevel());
          setOpenGroupKey(null);
        }}
        onClick={() => setOpenGroupKey(null)}
        onIdle={(target) => {
          const next = target.getCenter();
          setCenter({ lat: next.getLat(), lng: next.getLng() });
        }}
      >
        {myLocation && (
          <CustomOverlayMap position={myLocation} zIndex={5}>
            <span aria-label="내 위치" role="img" className="relative flex h-5 w-5 items-center justify-center">
              <span className="absolute inset-0 animate-ping rounded-full bg-[#3b82f6]/40" />
              <span className="h-4 w-4 rounded-full border-[3px] border-white bg-[#3b82f6] shadow-md" />
            </span>
          </CustomOverlayMap>
        )}
        {isBrowsing && (
          <PlaceMarkers
            places={visiblePlaces}
            level={level}
            selectedId={selectedId}
            onSelect={(place) => openPlace(place, 'pin')}
            openGroupKey={openGroupKey}
            onToggleGroup={setOpenGroupKey}
            hiddenGemMode={filter.mode === 'hiddenGem'}
          />
        )}
      </KakaoMap>

      {isBrowsing && (
        // 칩 영역과 사용 설명(?) 버튼 영역을 나눈다. 칩(윗줄·세부 줄)은 ? 버튼 왼쪽에서 끝나고, 끝부분은 흐리게 사라져
        // 가로로 넘길 칩이 더 있음을 보여준다. ? 버튼은 학교로 이동 버튼과 같은 검정 아이콘.
        <div className={`absolute inset-x-0 top-3 z-20 flex items-start ${isPanelOpen ? 'lg:left-100' : ''}`}>
          <div className="min-w-0 flex-1 [mask-image:linear-gradient(to_right,black_calc(100%-28px),transparent)]">
            <PlaceCategoryChips
              filter={filter}
              onSelectCategory={selectCategory}
              onToggleHiddenGem={toggleHiddenGem}
              onToggleSubCategory={toggleSubCategory}
              onToggleTag={toggleTag}
            />
          </div>
          <button
            type="button"
            aria-label="동글맵 사용 설명"
            onClick={openHelp}
            className="mt-1 mr-4 ml-1 flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white text-coolgray-90 shadow-md hover:text-primary-60"
          >
            <Help aria-hidden="true" className="h-6 w-6" />
          </button>
        </div>
      )}

      {isBrowsing && isError && (
        <div
          className={`absolute inset-x-0 ${bannerTop} z-20 flex justify-center px-4 ${isPanelOpen ? 'lg:left-100' : ''}`}
        >
          <button
            type="button"
            onClick={() => refetch()}
            className="cursor-pointer rounded-full bg-coolgray-90 px-4 py-2 text-body-s text-white shadow-md"
          >
            장소를 불러오지 못했어요. 다시 시도
          </button>
        </div>
      )}
      {isBrowsing && places && visiblePlaces.length === 0 && (
        <p
          className={`absolute inset-x-0 ${bannerTop} z-20 mx-auto w-fit rounded-full bg-white px-4 py-2 text-body-s text-coolgray-60 shadow-md ${isPanelOpen ? 'lg:left-100' : ''}`}
        >
          {places.length === 0
            ? '아직 등록된 장소가 없어요. 첫 장소를 등록해보세요.'
            : filter.mode === 'hiddenGem'
              ? '아직 이 조건의 숨은 맛집이 없어요.'
              : '이 조건에 맞는 장소가 없어요.'}
        </p>
      )}

      {(mode === 'browse' || mode === 'locate') && (
        <div
          // 모바일은 아래 시트(목록 또는 장소 정보) 바로 위에 띄운다. 다 펼친 시트에는 가려지므로 중간 높이에 둔다.
          style={{ '--map-controls-bottom': `calc(${controlsBase} + 16px)` } as CSSProperties}
          className="absolute right-4 bottom-(--map-controls-bottom) z-20 flex flex-col items-center gap-3 transition-[bottom] duration-200 lg:bottom-6"
        >
          <div className="flex flex-col overflow-hidden rounded-full bg-white shadow-md">
            <button
              type="button"
              aria-label="지도 확대"
              onClick={() => zoomBy(-1)}
              disabled={level <= MAP_MIN_LEVEL}
              className={MAP_ZOOM_BUTTON_CLASS}
            >
              <span aria-hidden="true">+</span>
            </button>
            <span aria-hidden="true" className="mx-3 h-px bg-coolgray-10" />
            <button
              type="button"
              aria-label="지도 축소"
              onClick={() => zoomBy(1)}
              disabled={level >= MAP_MAX_LEVEL}
              className={MAP_ZOOM_BUTTON_CLASS}
            >
              <span aria-hidden="true">−</span>
            </button>
          </div>
          {isBrowsing && (
            <div className="hidden lg:block">
              <PlaceBookmarkPopover places={places ?? []} onSelect={(place) => openPlace(place, 'bookmarks')} />
            </div>
          )}
          <button
            type="button"
            aria-label="내 위치로 이동"
            aria-busy={isLocating}
            onClick={moveToMyLocation}
            className={`flex h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-white shadow-md hover:text-primary-60 ${
              myLocation ? 'text-[#3b82f6]' : 'text-coolgray-90'
            }`}
          >
            <Locate aria-hidden="true" className={`h-6 w-6 ${isLocating ? 'animate-pulse' : ''}`} />
          </button>
          <button
            type="button"
            aria-label="학교로 이동"
            onClick={moveToCampus}
            className="hidden h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-white text-coolgray-90 shadow-md hover:text-primary-60 lg:flex"
          >
            <School aria-hidden="true" className="h-6 w-6" />
          </button>
          {/* 확대(+)와 헷갈리지 않도록 장소 추가는 주황 채움 원으로 구분한다. */}
          {/* 호버·키보드 포커스 시 버튼 왼쪽에 오른쪽 꼬리 말풍선으로 적립을 안내한다. */}
          {isBrowsing && (
            <div className="group relative hidden lg:block">
              <button
                type="button"
                aria-label="장소 추가"
                aria-describedby="place-add-tooltip"
                onClick={startRegister}
                className="flex h-14 w-14 cursor-pointer items-center justify-center rounded-full bg-primary-60 text-white shadow-lg hover:opacity-90"
              >
                <Plus aria-hidden="true" className="h-7 w-7" />
              </button>
              <span
                id="place-add-tooltip"
                role="tooltip"
                className="pointer-events-none absolute top-1/2 right-full z-10 mr-3 -translate-y-1/2 translate-x-1 rounded-lg bg-coolgray-90 px-3 py-1.5 text-body-xs whitespace-nowrap text-white opacity-0 shadow-md transition duration-150 group-focus-within:translate-x-0 group-focus-within:opacity-100 group-hover:translate-x-0 group-hover:opacity-100"
              >
                <span
                  aria-hidden="true"
                  className="absolute top-1/2 -right-1 h-2 w-2 -translate-y-1/2 rotate-45 bg-coolgray-90"
                />
                {POINT_HINTS.PLACE_REGISTER}
              </span>
            </div>
          )}
        </div>
      )}

      <MapSheet
        stage={sheetStage}
        onStageChange={changeSheetStage}
        isPanelOpen={isPanelOpen}
        isHidden={!isBrowsing}
        listKey={JSON.stringify([isBookmarkOnly, filter])}
        actions={
          <PlaceListActions
            bookmarkOnly={isBookmarkOnly}
            onToggleBookmarks={toggleBookmarkOnly}
            onRegister={startRegister}
            onMoveToCampus={moveToCampus}
          />
        }
        list={
          places && (
            <PlaceList
              places={listedPlaces}
              bookmarkOnly={isBookmarkOnly}
              onShowAll={() => setIsBookmarkOnly(false)}
              onSelect={openPlaceFromList}
            />
          )
        }
        detail={
          isBrowsing && selectedId !== null ? (
            <PlaceSheet key={selectedId} placeId={selectedId} onEdit={startEdit} onReport={startReport} />
          ) : null
        }
        onCloseDetail={closePlaceByButton}
      />
      {isBrowsing && (
        <button
          type="button"
          aria-label={isPanelOpen ? '목록 숨기기' : '목록 펼치기'}
          aria-expanded={isPanelOpen}
          onClick={togglePanel}
          className={`absolute top-1/2 left-0 z-30 hidden h-14 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-r-lg border border-l-0 border-coolgray-20 bg-white text-coolgray-60 shadow-[4px_0_8px_rgba(0,0,0,0.08)] transition-[left] duration-200 hover:text-primary-60 motion-reduce:transition-none lg:flex ${
            isPanelOpen ? 'lg:left-100' : ''
          }`}
        >
          <ChevronDown aria-hidden="true" className={`h-4 w-4 ${isPanelOpen ? 'rotate-90' : '-rotate-90'}`} />
        </button>
      )}
      {mode === 'edit' && editingPlace && <PlaceInfoEditForm place={editingPlace} onClose={finishEdit} />}
      {isBrowsing && reportingPlace && reportingPlace.id === selectedId && (
        <PlaceReportDialog place={reportingPlace} onClose={() => setReportingPlace(null)} />
      )}
      {mode === 'locate' && (
        <PlaceRegisterLocator center={center} onConfirm={confirmLocation} onCancel={() => setMode('browse')} />
      )}
      {mode === 'form' && registerPoint && (
        <PlaceRegisterForm
          point={registerPoint}
          onBack={() => setMode('locate')}
          onRegistered={finishRegister}
          onSelectExisting={(placeId) => {
            setMode('browse');
            setRegisterPoint(null);
            setIsPanelOpen(true);
            showPlace(placeId);
          }}
        />
      )}
    </div>
  );
}

function MapUnavailable() {
  return (
    <div className="flex flex-1 items-center justify-center p-6">
      <p className="text-center text-body-m text-coolgray-60">
        지도를 불러오지 못했어요.
        <br />
        잠시 후 다시 시도해주세요.
      </p>
    </div>
  );
}
