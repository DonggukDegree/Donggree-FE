/**
 * [동글맵] 승인된 교직원 배지. 리뷰 작성자·장소 등록자 닉네임 옆에 붙인다.
 * 세로 정렬은 부모가 맡는다(닉네임과 함께 items-center 플렉스로 묶음). 배지 자체에 여백·기준선 보정을 두지 않는다.
 */
export default function StaffBadge() {
  return (
    <span className="inline-flex shrink-0 items-center rounded-full bg-primary-30 px-1.5 py-px text-body-xs text-primary-90">
      교직원
    </span>
  );
}
