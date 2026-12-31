/**
 * [동아리] 목록 페이지 (/clubs)
 * 쇼핑몰 콘셉트. 자주 묻는 질문처럼 가운데 아이콘·제목, 그 아래 자동으로 넘어가는 광고 배너,
 * 필터 바로 위 오른쪽에 내 요청 내역·신규 동아리 등록·사용 설명(?, 누구에게나), 필터(소속 분류·활동 분야·모집 상태)와 정렬(이름·마감 임박·인원 많은·오래된 순),
 * 그 아래 4:3 카드 갤러리(모바일 2열·태블릿 3열·PC 4열). 목록은 커서 기반으로 12개씩 받고, 목록 끝에 가까워지면 자동으로 이어 받는다(불러오는 동안 카드 뼈대). 카드를 누르면 동아리 주소(/clubs/{id}, 검색 노출용)로 옮겨 상세 모달이 열리고 뒤로가기로 닫힌다. 예전 주소(?club=ID)는 새 주소로 바꾼다.
 * 처음 들어오면 사용 설명을 한 번 자동으로 띄운다(동아리 주소로 바로 들어왔으면 상세를 닫은 뒤). 다시 보려면 ? 버튼.
 * 오른쪽 아래 떠 있는 버튼: 맨 위로 가기, 그 아래 찜한 동아리만 모아보기(다시 누르면 전체).
 * 목록·배너·찜은 BE 동아리 API(apis/club/club.ts)에서 받는다.
 * 내 요청 내역·신규 동아리 등록 버튼은 교직원(학생이 될 수 없음)에게 숨긴다. 비회원이 누르면 로그인 유도, 외부인은 읽기 전용 안내,
 * 미인증 학생이 등록을 누르면 학생 인증 안내를 띄운다.
 * 목록·동아리 주소는 비로그인에게도 공개한다(동글맵과 같음, 상세의 운영진 정보는 회원에게만). 비회원이 동아리를 누르거나
 * 찜·쓰기를 시도하거나 15초 머무르면 닫을 수 없는 로그인 유도를 띄우고, 로그인 후에는 보던 동아리 주소로 돌아온다.
 */
import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';

import Help from '@/assets/icons/help.svg?react';
import Users from '@/assets/icons/users.svg?react';
import ClubBannerCarousel from '@/components/club/clubBannerCarousel';
import ClubCard, { ClubCardSkeleton } from '@/components/club/clubCard';
import ClubDetailModal from '@/components/club/clubDetailModal';
import { HEART_PATH } from '@/components/club/clubFavoriteButton';
import ClubFilterBar from '@/components/club/clubFilterBar';
import ClubRequestsModal from '@/components/club/clubRequestsModal';
import Skeleton, { LoadMoreStatus } from '@/components/common/feedback/skeleton';
import ScrollToTopButton, {
  FLOATING_BUTTON_CLASS,
  FLOATING_BUTTON_IDLE_CLASS,
} from '@/components/common/inputs/scrollToTopButton';
import FloatingActionStack from '@/components/common/overlays/floatingActionStack';
import PageIcon from '@/components/common/pageIcon';
import { CLUB_LIST_PAGE_SIZE } from '@/constants/club';
import { CLUB_PAGE_PATH, getClubPagePath } from '@/constants/seo';
import useLoginPrompt from '@/hooks/auth/useLoginPrompt';
import usePublicViewer from '@/hooks/auth/usePublicViewer';
import { useFavoriteClubIds } from '@/hooks/club/useClubFavorites';
import { useClubBanners, useClubs } from '@/hooks/club/useClubQueries';
import useClubWriteGuard from '@/hooks/club/useClubWriteGuard';
import useInView from '@/hooks/useInView';
import useLoadMoreTrigger from '@/hooks/useLoadMoreTrigger';
import { useModalStore } from '@/stores/modalStore';
import type { TClubBanner, TClubFilters, TClubSort } from '@/types/club/TClub';
import { trackEvent } from '@/utils/analytics/analytics';
import { trackErrorShown } from '@/utils/analytics/analyticsError';
import { promptLogin } from '@/utils/auth/loginPrompt';
import { countActiveFilters, EMPTY_CLUB_FILTERS, parseClubIdParam, showsClubWriteActions } from '@/utils/club/club';
import { BANNER_HEIGHT_CLASS } from '@/utils/club/clubBannerFrame';
import { hasSeenClubGuide } from '@/utils/club/clubGuide';
import { isStudentMember } from '@/utils/user/memberType';

const PILL_BUTTON_CLASS =
  'shrink-0 cursor-pointer rounded-full redesign:rounded-xl border border-coolgray-30 bg-white px-4 py-2 text-button-s text-coolgray-90 hover:border-primary-60 hover:text-primary-60';
const TEXT_LINK_CLASS =
  'cursor-pointer text-body-s text-coolgray-60 underline underline-offset-2 hover:text-primary-60';

// GA 필터 그룹 이름(필터 상태 키 → 고정 코드)
const FILTER_GROUPS: Record<keyof TClubFilters, 'affiliation' | 'field' | 'recruitment_status'> = {
  affiliations: 'affiliation',
  fields: 'field',
  recruitmentStatuses: 'recruitment_status',
};

export default function Clubs() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const selectedClubId = parseClubIdParam(useParams().clubId ?? null);
  const legacyClubId = parseClubIdParam(searchParams.get('club'));
  const { user, isGuest } = usePublicViewer();
  const openStudentVerification = useModalStore((state) => state.openStudentVerification);
  const openClubGuide = useModalStore((state) => state.openClubGuide);
  useLoginPrompt(isGuest);
  const isLoginPromptOpen = useModalStore((state) => state.type === 'loginPrompt');
  // 홈의 동아리 마감 카드에서 오면 모집 중인 동아리를 마감 임박순으로 먼저 보여 준다.
  const isClosingView = searchParams.get('view') === 'closing';
  const [filters, setFilters] = useState<TClubFilters>(
    isClosingView ? { ...EMPTY_CLUB_FILTERS, recruitmentStatuses: ['OPEN'] } : EMPTY_CLUB_FILTERS,
  );
  const [sort, setSort] = useState<TClubSort>('DEADLINE');
  const [isRequestsOpen, setIsRequestsOpen] = useState(false);
  // 모집 상태·D-day 계산 기준 시각. 화면에 들어온 시점으로 고정한다.
  const [now] = useState(() => new Date());
  const favoriteIds = useFavoriteClubIds();
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  // 조건(필터·정렬·찜 범위)이 바뀌면 처음 12개부터 다시 받는다.
  const { clubs, totalCount, isPending, isError, error, hasNextPage, fetchNextPage, isFetchingNextPage } = useClubs({
    filters,
    sort,
    favoriteIds: favoritesOnly ? favoriteIds : null,
  });
  // 목록 끝이 화면 가까이 오면 다음 12개를 자동으로 이어 받는다.
  const loadMoreRef = useLoadMoreTrigger({
    canLoadMore: Boolean(hasNextPage),
    isLoading: isPending || isFetchingNextPage,
    onLoadMore: () => void fetchNextPage(),
    itemCount: clubs.length,
  });
  const { data: banners, isPending: isBannersPending } = useClubBanners();
  const guardWrite = useClubWriteGuard();

  useEffect(() => {
    if (isError) trackErrorShown('club', error, true);
  }, [isError, error]);
  // 처음 온 사람에게 사용 설명을 한 번 띄운다. 동아리 주소로 바로 들어왔으면 상세를 닫은 뒤 띄우고,
  // 다른 모달(로그인 유도 등)이 떠 있으면 덮지 않는다. 본 기록은 설명을 닫을 때 남긴다.
  useEffect(() => {
    if (selectedClubId !== null || hasSeenClubGuide()) return;
    const modal = useModalStore.getState();
    if (modal.type !== null) return;
    modal.openClubGuide();
    trackEvent('club_guide_shown');
  }, [selectedClubId]);
  // 사용 설명은 전역 모달이라, 뒤로 가기 등으로 화면을 떠나면 다른 화면에 남지 않도록 닫는다.
  useEffect(
    () => () => {
      if (useModalStore.getState().type === 'clubGuide') useModalStore.getState().closeModal();
    },
    [],
  );
  // 예전 동아리 주소(/clubs?club=ID, 배너·공유 링크)는 동아리별 주소로 바꾼다.
  useEffect(() => {
    if (legacyClubId !== null) navigate(getClubPagePath(legacyClubId), { replace: true });
  }, [legacyClubId, navigate]);
  const [headerRef, headerInView] = useInView();
  const listTopRef = useRef<HTMLDivElement>(null);

  const scrollToList = () => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    listTopRef.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  };

  const toggleFavoritesOnly = () => {
    if (isGuest) {
      promptLogin('favorite', location.pathname);
      return;
    }
    trackEvent('club_favorites_view', { club_favorites_only: !favoritesOnly });
    setFavoritesOnly((prev) => !prev);
    scrollToList();
  };

  const toggleFilter = <K extends keyof TClubFilters>(key: K, value: TClubFilters[K][number]) => {
    trackEvent('club_filter_select', {
      club_filter_group: FILTER_GROUPS[key],
      club_filter_value: value,
      club_filter_on: !(filters[key] as TClubFilters[K][number][]).includes(value),
    });
    setFilters((prev) => {
      const values = prev[key] as TClubFilters[K][number][];
      const next = values.includes(value) ? values.filter((item) => item !== value) : [...values, value];
      return { ...prev, [key]: next };
    });
  };

  const changeSort = (next: TClubSort) => {
    trackEvent('club_sort_select', { club_sort: next });
    setSort(next);
  };

  // 목록에서 연 상세는 기록을 쌓아 뒤로가기로 닫고, 주소로 바로 들어온 상세는 목록 주소로 바꿔 닫는다(동글맵 장소와 같음).
  // 비회원도 고른 동아리 주소로는 옮기고(로그인 후 그 동아리로 돌아오도록) 로그인 유도를 띄운다.
  const openClub = (clubId: number, entry: 'card' | 'banner' = 'card') => {
    trackEvent('club_select', { club_id: clubId, club_entry: entry });
    navigate(getClubPagePath(clubId), { replace: selectedClubId !== null, state: { clubOpened: true } });
    if (isGuest) promptLogin('club_click', getClubPagePath(clubId));
  };

  const closeClub = () => {
    if ((location.state as { clubOpened?: boolean } | null)?.clubOpened) navigate(-1);
    else navigate('/clubs', { replace: true });
  };

  // 동아리 홍보 배너(/clubs/ID, 예전 /clubs?club=ID)는 목록에서 카드를 누른 것처럼 상세를 열고, 서비스 안 다른 경로는 해당 화면으로,
  // 외부 주소(고객지원 채팅 등)는 https만 새 창으로 열고, 그 밖의 주소는 무시한다.
  const openBanner = (banner: TClubBanner) => {
    let url: URL;
    try {
      url = new URL(banner.link, window.location.origin);
    } catch {
      return;
    }
    if (url.origin !== window.location.origin) {
      if (url.protocol !== 'https:') return;
      trackEvent('club_banner_click', { club_banner_id: banner.id, club_banner_target: 'external' });
      window.open(url.href, '_blank', 'noopener,noreferrer');
      return;
    }
    const clubId =
      url.pathname === '/clubs'
        ? parseClubIdParam(url.searchParams.get('club'))
        : parseClubIdParam(CLUB_PAGE_PATH.exec(url.pathname)?.[1] ?? null);
    trackEvent('club_banner_click', {
      club_banner_id: banner.id,
      club_banner_target: clubId !== null ? 'club' : 'internal',
    });
    if (clubId !== null) openClub(clubId, 'banner');
    else navigate(`${url.pathname}${url.search}`);
  };

  // 비회원은 로그인 유도, 회원은 학생 인증 확인을 거친다(useClubWriteGuard).
  const startRegister = () =>
    guardWrite(() => {
      trackEvent('club_register_start');
      navigate('/clubs/register');
    });

  // 비회원은 로그인 유도, 요청을 보낼 수 없는 외부인은 빈 내역 대신 읽기 전용 안내를 띄운다.
  const openRequests = () => {
    if (isGuest) {
      promptLogin('write', location.pathname);
      return;
    }
    if (!isStudentMember(user)) {
      openStudentVerification('club');
      return;
    }
    trackEvent('club_requests_open');
    setIsRequestsOpen(true);
  };

  const openGuide = () => {
    trackEvent('club_guide_open');
    openClubGuide();
  };

  return (
    <div
      className="mx-auto flex w-full max-w-[1120px] flex-col gap-6 px-4 py-8 redesign:max-lg:gap-5 redesign:max-lg:pt-5 lg:gap-8 lg:px-10 lg:py-16"
      inert={isLoginPromptOpen}
    >
      <div
        ref={headerRef}
        className={`page-heading flex flex-col items-center gap-4 text-center lg:gap-6 ${headerInView ? 'animate-fade-in-up' : 'opacity-0'}`}
      >
        <Users className="h-10 w-10 shrink-0 lg:h-20 lg:w-20" />
        <div className="flex flex-col items-center gap-2 redesign:items-start">
          <h1 className="text-heading-4 lg:text-heading-2 text-coolgray-90">
            <PageIcon name="clubs" />
            동아리 쇼핑
          </h1>
          <p className="break-keep text-body-s lg:text-body-m text-coolgray-60 redesign:hidden">
            동국대생이 참여하는 동아리를 둘러보고,{' '}
            <span className="max-lg:block">모집 중인 곳에 바로 지원해보세요.</span>
          </p>
        </div>
      </div>

      {/* 배너가 늦게 끼어들어 목록을 밀지 않도록 같은 높이로 자리를 잡아 둔다. */}
      {isBannersPending && (
        <div className="overflow-hidden rounded-2xl">
          <Skeleton className={BANNER_HEIGHT_CLASS} />
        </div>
      )}
      {banners && <ClubBannerCarousel banners={banners} onSelect={openBanner} />}

      <div ref={listTopRef} className="flex scroll-mt-24 flex-col gap-3">
        <div className="flex justify-end redesign:justify-start gap-2">
          {showsClubWriteActions(user) && (
            <>
              <button type="button" onClick={openRequests} className={PILL_BUTTON_CLASS}>
                내 요청 내역
              </button>
              <button type="button" onClick={startRegister} className={PILL_BUTTON_CLASS}>
                신규 동아리 등록
              </button>
            </>
          )}
          <button
            type="button"
            aria-label="동아리 쇼핑 사용 설명"
            onClick={openGuide}
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full redesign:ml-auto border border-coolgray-30 bg-white text-coolgray-60 hover:border-primary-60 hover:text-primary-60"
          >
            <Help aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>
        <ClubFilterBar filters={filters} sort={sort} onToggle={toggleFilter} onSortChange={changeSort} />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <p className="text-body-s text-coolgray-60">
          {isPending ? '\u00a0' : `${favoritesOnly ? '찜한' : '등록된'} 동아리 ${totalCount}개`}
        </p>
        {favoritesOnly && (
          <button type="button" onClick={toggleFavoritesOnly} className={TEXT_LINK_CLASS}>
            전체 보기
          </button>
        )}
        {countActiveFilters(filters) > 0 && (
          <button type="button" onClick={() => setFilters(EMPTY_CLUB_FILTERS)} className={TEXT_LINK_CLASS}>
            필터 초기화
          </button>
        )}
      </div>

      {isError && (
        <p className="py-10 text-center text-body-s lg:text-body-m text-coolgray-60 redesign:text-coolgray-90">
          동아리 목록을 불러오지 못했어요. 잠시 후 다시 시도해주세요.
        </p>
      )}
      {!isPending && !isError && clubs.length === 0 && (
        <p className="py-10 text-center text-body-s lg:text-body-m text-coolgray-60 redesign:text-coolgray-90">
          {favoritesOnly && favoriteIds.length === 0 ? (
            // 모바일·태블릿에서는 두 문장을 나눠 한 줄씩 보여준다.
            <>
              아직 찜한 동아리가 없어요.
              <br className="lg:hidden" /> 마음에 드는 동아리를 찜해서 모아보세요.
            </>
          ) : countActiveFilters(filters) > 0 || favoritesOnly ? (
            '조건에 맞는 동아리가 없어요.'
          ) : (
            '아직 등록된 동아리가 없어요.'
          )}
        </p>
      )}
      {(isPending || clubs.length > 0) && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 lg:gap-5">
          {clubs.map((club) => (
            <li key={club.id}>
              <ClubCard club={club} now={now} onSelect={(clubId) => openClub(clubId)} />
            </li>
          ))}
          {/* 처음 불러올 때는 한 묶음(12개), 이어 받을 때는 한 줄(4개)만큼 뼈대를 깔아 둔다. */}
          {(isPending || isFetchingNextPage) &&
            Array.from({ length: isPending ? CLUB_LIST_PAGE_SIZE : 4 }, (_, index) => (
              <li key={`skeleton-${index}`}>
                <ClubCardSkeleton />
              </li>
            ))}
        </ul>
      )}
      <div ref={loadMoreRef} aria-hidden />
      <LoadMoreStatus isLoading={isFetchingNextPage} />

      {selectedClubId !== null && (
        <ClubDetailModal key={selectedClubId} clubId={selectedClubId} now={now} onClose={closeClub} />
      )}
      {isRequestsOpen && <ClubRequestsModal onClose={() => setIsRequestsOpen(false)} />}
      <FloatingActionStack>
        <ScrollToTopButton />
        <button
          type="button"
          aria-label={favoritesOnly ? '전체 동아리 보기' : '찜한 동아리 모아보기'}
          aria-pressed={favoritesOnly}
          onClick={toggleFavoritesOnly}
          className={`${FLOATING_BUTTON_CLASS} relative ${
            favoritesOnly ? 'border-[#FF3B5C] bg-[#FF3B5C]' : FLOATING_BUTTON_IDLE_CLASS
          }`}
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5 lg:h-6 lg:w-6" aria-hidden>
            <path d={HEART_PATH} fill={favoritesOnly ? 'white' : '#FF3B5C'} />
          </svg>
          {favoriteIds.length > 0 && !favoritesOnly && (
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-coolgray-90 px-1 text-body-xs leading-none text-white">
              {favoriteIds.length}
            </span>
          )}
        </button>
      </FloatingActionStack>
    </div>
  );
}
