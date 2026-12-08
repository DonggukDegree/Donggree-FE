// [공용] 사용 설명 모달 한 단계. 위에는 그림, 아래에 제목·한 줄 설명(lead)·이모지 목록을 보여준다.
export type TGuideStep = {
  title: string;
  lead?: string;
  items: { emoji: string; text: string }[];
};
