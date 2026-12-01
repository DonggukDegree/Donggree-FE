/**
 * [관리자 > 신고 관리] 정보 표 한 줄
 * 장소 상세·회원 상세의 라벨-값 표에서 라벨 폭을 맞춰 값이 한 줄로 정렬되게 한다. dl 안에서 쓴다.
 */
import type { ReactNode } from 'react';

export default function AdminInfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex gap-3">
      <dt className="w-20 shrink-0 text-coolgray-60">{label}</dt>
      <dd className="min-w-0 flex-1 break-words text-coolgray-90">{children}</dd>
    </div>
  );
}
