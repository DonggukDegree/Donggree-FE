/**
 * [안내] 동국대 학생 전용 기능 안내 화면
 * 교직원·외부인이 졸업 판정·성적표 업로드·학업정보관리·학교 이메일 인증에 들어오면 StudentRoute가 대신 렌더한다.
 * BE가 학생 전용 API에 403(USER403_2)을 돌려줄 때도 같은 화면을 쓴다.
 * 학교 아이콘은 stroke가 currentColor라 글자색(primary-60)으로 주황색을 입힌다.
 * 외부인은 프로필에서 학생으로 바꿀 수 있어 프로필 관리로 가는 버튼을 함께 둔다.
 */
import { useNavigate } from 'react-router-dom';

import School from '@/assets/icons/school.svg?react';
import Button from '@/components/common/inputs/button';
import PageIcon from '@/components/common/pageIcon';
import { STUDENT_ONLY_MESSAGE } from '@/constants/memberType';
import { HAS_PAGE_ICON } from '@/constants/pageIcon';
import useUserInfo from '@/hooks/user/useUserInfo';

export default function StudentOnly() {
  const navigate = useNavigate();
  const { data } = useUserInfo();
  const external = data?.memberType === 'EXTERNAL';

  return (
    <div className="w-full flex-1 flex flex-col items-center justify-center gap-8 lg:gap-12 px-6 lg:px-0 py-10 lg:py-0">
      {HAS_PAGE_ICON ? (
        <PageIcon name="student-only" className="h-32 w-32" />
      ) : (
        <School aria-hidden="true" className="w-10 h-10 lg:w-20 lg:h-20 shrink-0 text-primary-60" />
      )}
      <div className="flex flex-col items-center gap-2 text-center">
        <p className="text-coolgray-90 text-heading-5 lg:text-heading-3">{STUDENT_ONLY_MESSAGE}</p>
        <p className="break-keep text-body-s lg:text-body-m text-coolgray-60 redesign:text-coolgray-90">
          졸업 판정·성적표 업로드·학업 정보 관리·학교 이메일 인증은 동국대 학생 회원 전용이에요.
          {external && (
            <>
              <br />
              동국대 학생이라면 프로필 관리에서 회원 유형을 바꿔주세요.
            </>
          )}
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-4">
        <Button variant="outlined" className="w-40 max-w-full" onClick={() => navigate('/')}>
          홈으로
        </Button>
        {external && (
          <Button className="w-40 max-w-full" onClick={() => navigate('/my-page/profile')}>
            프로필 관리
          </Button>
        )}
      </div>
    </div>
  );
}
