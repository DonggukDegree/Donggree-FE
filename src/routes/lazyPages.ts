/**
 * [라우팅] 회원 전용 지연 로드 화면 모음. 공개 화면의 코드 분할은 routes/index.tsx의 publicPage에서 처리한다.
 *
 * 라우터 정의(routes/index.tsx)와 파일을 나눈 이유:
 * 한 파일이 컴포넌트와 컴포넌트가 아닌 값(router)을 함께 내보내면 Fast Refresh가 동작하지 않아
 * react-refresh/only-export-components 규칙에 걸린다. 이 파일은 컴포넌트만 내보낸다.
 */
import { lazy } from 'react';

export const Mandalart = lazy(() => import('@/pages/mandalart'));
export const Curriculum = lazy(() => import('@/pages/curriculum'));
export const ClubRegister = lazy(() => import('@/pages/clubs/register'));
export const ClubEdit = lazy(() => import('@/pages/clubs/edit'));
export const ClubRequestEdit = lazy(() => import('@/pages/clubs/requestEdit'));
export const ClubRecruitment = lazy(() => import('@/pages/clubs/recruitment'));
export const OnBoarding = lazy(() => import('@/pages/auth/onBoarding'));

export const LegalPage = lazy(() => import('@/pages/legal/legalPage'));

export const MyPage = lazy(() => import('@/pages/myPage/index'));
export const Profile = lazy(() => import('@/pages/myPage/profile'));
export const SchoolEmailVerification = lazy(() => import('@/pages/myPage/schoolEmailVerification'));
export const AcademicRecords = lazy(() => import('@/pages/myPage/academicRecords'));
export const NotificationSettings = lazy(() => import('@/pages/myPage/notificationSettings'));
export const Notifications = lazy(() => import('@/pages/notifications'));
export const Points = lazy(() => import('@/pages/myPage/points'));

export const Graduation = lazy(() => import('@/pages/report/graduation'));
export const Roadmap = lazy(() => import('@/pages/roadmap'));
export const UploadPage = lazy(() => import('@/pages/report/uploadPage'));

// 관리자 화면은 일반 사용자가 평생 열지 않으므로 초기 번들에서 반드시 빼 둔다.
export const AdminCourseClassifications = lazy(() => import('@/pages/admin/courseClassifications'));
export const AdminGraduationRequirements = lazy(() => import('@/pages/admin/graduationRequirements'));
export const AdminFaqs = lazy(() => import('@/pages/admin/faqs'));
export const AdminReportPreview = lazy(() => import('@/pages/admin/reportPreview'));
export const AdminReports = lazy(() => import('@/pages/admin/reports'));
export const AdminClubs = lazy(() => import('@/pages/admin/clubs'));
export const AdminClubRegister = lazy(() =>
  import('@/pages/admin/clubForm').then((module) => ({ default: module.AdminClubRegister })),
);
export const AdminClubEdit = lazy(() =>
  import('@/pages/admin/clubForm').then((module) => ({ default: module.AdminClubEdit })),
);
