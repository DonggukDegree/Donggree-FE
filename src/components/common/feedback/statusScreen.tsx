/** [공용] 확인과 오류 안내의 아이콘, 제목, 설명, 버튼 배치 */
import type { ReactNode } from 'react';

interface IStatusScreenProps {
  icon: ReactNode;
  title: string;
  message: ReactNode;
  children: ReactNode;
}

export default function StatusScreen({ icon, title, message, children }: IStatusScreenProps) {
  return (
    <div className="w-full flex-1 flex flex-col items-center justify-center gap-8 lg:gap-12 px-6 lg:px-0 py-10 lg:py-0">
      {icon}
      <div className="flex flex-col items-center gap-1 text-center break-keep">
        <h1 className="text-primary-60 text-heading-2 lg:text-heading-1">{title}</h1>
        <div className="text-coolgray-90 text-heading-6 lg:text-heading-4">{message}</div>
      </div>
      {children}
    </div>
  );
}
