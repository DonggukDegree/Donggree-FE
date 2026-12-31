/** [만다라트] 단계 이동과 공유 아이콘 */
const paths = {
  chev: 'M6 9l6 6 6-6',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  back: 'M20 12H4m6-6-6 6 6 6',
  spark: 'M10 4Q10 12 2 13Q10 14 10 22Q11 14 18 13Q11 12 10 4ZM18 2v6m-3-3h6',
  save: 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  share: 'M12 15V3m-5 5 5-5 5 5M6 10H4v11h16V10h-2',
  edit: 'M5 16 17 4l3 3-12 12-5 2ZM14 7l3 3',
  tick: 'M5 12l5 5 9-10',
};
export default function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24">
      <path d={paths[name]} />
    </svg>
  );
}
