/** [새 홈] 캐릭터 말풍선. 장면과 반응마다 하나씩이다. */
import type { TReaction, TScene } from '@/constants/characterMotions';

export const TRANSCRIPT_LINE = '성적표를 올리면 네 프로필도 자라나';
export const MYSTERY_LINE = '정각원에 오늘의 사건이 남아 있어';

export const SCENE_LINES: Record<Exclude<TScene, 'idle'>, string> = {
  'meditate': '마음을 비우는 중이야',
  'go-school': '지각하면 안 되는데!',
  'hungry': '배고파… 오늘 뭐 먹지?',
  'eat': '한 입 먹을래?',
  'full': '배부르다. 이제 좀 살겠어',
  'study': '한 장만 더 보자',
  'laptop': '과제는 왜 안 줄어들까',
  'doze-study': '안 잤어. 진짜야',
  'music': '이 노래 좋다. 같이 들을래?',
  'tea': '잠깐 쉬어 가도 괜찮아',
  'lantern-walk': '밤 산책 갈래?',
  'shortform': '딱 하나만 더 보고…',
  'diary': '오늘은 어떤 하루였어?',
  'sleepy': '하암… 슬슬 졸려',
  'sleep': '쿨쿨…',
  'rain': '우산 챙겼어?',
  'snow': '눈 온다! 길 미끄러우니까 조심해',
  'wind': '으아, 날아가겠어!',
  'dust': '콜록, 오늘은 마스크 쓰고 가',
  'hot': '너무 더워… 물 자주 마셔',
  'cold': '으으, 목도리 하고 나가',
  'autumn': '괜히 마음이 싱숭생숭하네',
  'graduation': '우리 진짜 여기까지 왔다!',
  'prostration': '좋은 일만 가득하길!',
  'idea': '오늘의 범인을 찾았다니, 대단해!',
};

export const REACTION_LINES: Record<TReaction, string> = {
  'hello': '안녕! 기다리고 있었어',
  'jump': '헤헤, 신난다!',
  'love': '너 진짜 좋아',
  'highfive': '하이파이브!',
  'dizzy': '으아아, 어지러워',
  'peekaboo': '까꿍!',
  'fighting': '할 수 있어, 파이팅!',
  'gift-petal': '이 꽃잎, 너 줄게',
  'hapjang': '오늘도 평안하길',
  'breathe': '같이 크게 숨 쉬어 보자',
  'study-hello': '어, 왔어?',
  'eat-share': '자, 이건 네 거야',
  'meditate-peek': '…아직 명상 중이야',
  'phone-hide': '아, 안 봤어!',
  'wake': '으응, 벌써 아침이야?',
  'cap-toss': '졸업이다!',
};
