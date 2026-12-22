/**
 * [관리자 > PDF 리포트 테스트] 안내 콜아웃
 * 처음 쓰는 교직원이 화면의 용도, 사용 순서, 개인정보 처리, 판정 한계를 PDF를 올리기 전에 확인하게 한다.
 */
import type { ReactNode } from 'react';

function GuideSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <h2 className="text-body-l text-primary-90">{title}</h2>
      {children}
    </div>
  );
}

export default function ReportPreviewGuide() {
  return (
    <aside
      aria-label="PDF 리포트 테스트 안내"
      className="flex flex-col gap-5 rounded-2xl border border-primary-60/20 bg-white p-8 text-body-m text-coolgray-90 shadow-sm"
    >
      <p className="font-bold text-primary-90">
        * 교직원 계정도 PDF 리포트 테스트를 이용할 수 있습니다. 결과가 실제 기준과 다르다면 관리자에게 문의해주세요.
      </p>
      <GuideSection title="어떤 화면인가요?">
        <p>
          학생의 취득교과목 영역별 분류표 PDF를 올리면, 학생이 동그리에서 보는 것과 같은 졸업 리포트를 확인할 수
          있습니다. 졸업 상담을 하거나, 등록된 졸업 요건이 맞게 적용되는지 확인할 때 사용해주세요.
        </p>
      </GuideSection>
      <GuideSection title="사용 방법">
        <ol className="list-decimal pl-5">
          <li>학생이 nDRIMS에서 내려받은 취득교과목 영역별 분류표 PDF를 준비합니다. (5MB 이하)</li>
          <li>PDF를 선택하고 &lsquo;리포트 보기&rsquo;를 누릅니다.</li>
          <li>졸업 판정, 영역별 달성률, 미충족 사유를 확인합니다.</li>
          <li>다른 PDF를 보려면 &lsquo;다시 하기&rsquo;를 누릅니다.</li>
        </ol>
      </GuideSection>
      <GuideSection title="개인정보는 어떻게 처리되나요?">
        <p>올린 PDF와 결과는 DB에 저장하지 않으며, 화면을 나가면 사라집니다.</p>
      </GuideSection>
      <GuideSection title="확인해주세요">
        <ul className="list-disc pl-5">
          <li>졸업 요건이 등록되지 않은 학과나 학번은 리포트가 나오지 않습니다.</li>
          <li>복수전공은 1개까지 판정되며, 그 외 다수 복수전공과 부전공, 편입 요건은 현재 판정되지 않습니다.</li>
          <li>최종 졸업 여부를 책임지지 않으므로 참고 부탁드립니다.</li>
        </ul>
      </GuideSection>
    </aside>
  );
}
