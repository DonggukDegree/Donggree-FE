import { describe, expect, it } from 'vitest';

import type { TClubDetail } from '@/types/club/TClub';
import type { TClubForm, TClubRecruitmentForm } from '@/types/club/TClubForm';
import {
  clubFormFromDetail,
  clubFormFromSave,
  createEmptyClubForm,
  createRecruitmentForm,
  isClubFormComplete,
  isRecruitmentFormComplete,
  parseClubFormErrorKeys,
  pickVisibleClubFormErrors,
  recruitmentFormFromSave,
  toClubSaveRequest,
  toRecruitmentSaveRequest,
  validateClubForm,
  validateRecruitmentForm,
} from '@/utils/club/clubForm';

const filledForm = (patch: Partial<TClubForm> = {}): TClubForm => ({
  ...createEmptyClubForm(),
  name: '소리마루',
  affiliation: 'CENTRAL',
  fields: ['PERFORMANCE'],
  description: '밴드 동아리예요. '.repeat(12),
  foundedDate: '1987-03-02',
  generation: '24',
  activityStartDate: '2026-03-01',
  activityEndDate: '2027-02-28',
  roomLocation: '학생회관 312호',
  requesterRole: 'PRESIDENT',
  contact: 'club@dgu.ac.kr',
  consent: true,
  ...patch,
});

describe('isClubFormComplete', () => {
  it('필수 칸을 다 채우면 제출할 수 있다', () => {
    expect(isClubFormComplete(filledForm(), true)).toBe(true);
  });

  it('소개는 앞뒤 공백을 제외하고 10자 이상이어야 한다', () => {
    const tooShort = filledForm({ description: ` ${'가'.repeat(9)} ` });
    const valid = filledForm({ description: ` ${'가'.repeat(10)} ` });

    expect(isClubFormComplete(tooShort, true)).toBe(false);
    expect(validateClubForm(tooShort, true).description).toBe('동아리 소개를 10자 이상 입력해주세요.');
    expect(isClubFormComplete(valid, true)).toBe(true);
    expect(toClubSaveRequest(valid, true).description).toBe('가'.repeat(10));
  });

  it('창립일은 날짜를 쓰거나 모르겠어요를 체크해야 한다', () => {
    expect(isClubFormComplete(filledForm({ foundedDate: '' }), true)).toBe(false);
    const unknown = filledForm({ foundedDate: '', foundedUnknown: true });
    expect(isClubFormComplete(unknown, true)).toBe(true);
    expect(toClubSaveRequest(unknown, true).foundedDate).toBeNull();
  });

  it('동아리방은 위치를 쓰거나 없음을 체크해야 한다', () => {
    expect(isClubFormComplete(filledForm({ roomLocation: ' ' }), true)).toBe(false);
    expect(isClubFormComplete(filledForm({ roomLocation: '', noRoom: true }), true)).toBe(true);
  });

  it('승인이 필요하면 동아리와의 관계도 골라야 한다', () => {
    expect(isClubFormComplete(filledForm({ requesterRole: null }), true)).toBe(false);
    expect(validateClubForm(filledForm({ requesterRole: null }), true).requesterRole).toBeDefined();
    expect(toClubSaveRequest(filledForm(), true).requesterRole).toBe('PRESIDENT');
    expect(toClubSaveRequest(filledForm(), false).requesterRole).toBeNull();
  });

  it('승인이 필요할 때만 연락처와 동의를 요구한다', () => {
    const form = filledForm({ contact: '', consent: false });
    expect(isClubFormComplete(form, true)).toBe(false);
    expect(isClubFormComplete(form, false)).toBe(true);
  });

  it('기수제가 아니면 기수·활동 기간 없이도 제출할 수 있다', () => {
    const form = filledForm({ generation: '', activityStartDate: '', activityEndDate: '' });
    expect(isClubFormComplete(form, true)).toBe(false);
    expect(isClubFormComplete({ ...form, hasGeneration: false }, true)).toBe(true);
  });
});

describe('입력 오류 안내', () => {
  it('제출 버튼 활성화는 입력칸 오류와 항상 같다(형식 오류도 버튼을 끈다)', () => {
    const badLink = filledForm({ links: [{ key: 'a', label: '홈페이지', url: 'http://x.com' }] });
    expect(validateClubForm(badLink, true).links).toBeDefined();
    expect(isClubFormComplete(badLink, true)).toBe(false);
    const badContact = filledForm({ contact: '연락처' });
    expect(isClubFormComplete(badContact, true)).toBe(false);
    expect(isClubFormComplete(badContact, false)).toBe(true);
  });

  it('빈 폼은 필수 항목마다 오류가 있다', () => {
    expect(Object.keys(validateClubForm(createEmptyClubForm(), true)).sort()).toEqual(
      [
        'name',
        'affiliation',
        'fields',
        'description',
        'foundedDate',
        'generation',
        'activityPeriod',
        'roomLocation',
        'requesterRole',
        'contact',
        'consent',
      ].sort(),
    );
    expect(validateClubForm(filledForm(), true)).toEqual({});
  });

  it('승인이 필요 없으면 연락처·동의 오류는 없다', () => {
    expect(Object.keys(validateClubForm(filledForm({ name: '', contact: '', consent: false }), false))).toEqual([
      'name',
    ]);
  });

  it('건드린 칸의 오류만 보이고, 제출을 시도하면 모두 보인다', () => {
    const errors = validateClubForm(createEmptyClubForm(), true);
    expect(pickVisibleClubFormErrors(errors, new Set(), false)).toEqual({});
    expect(pickVisibleClubFormErrors(errors, new Set(['name']), false)).toEqual({ name: errors.name });
    expect(pickVisibleClubFormErrors(errors, new Set(), true)).toEqual(errors);
  });

  it('data-error-key 값은 공백으로 여러 키를 받고 모르는 값은 버린다', () => {
    expect(parseClubFormErrorKeys('generation activityPeriod')).toEqual(['generation', 'activityPeriod']);
    expect(parseClubFormErrorKeys('name unknown')).toEqual(['name']);
    expect(parseClubFormErrorKeys(null)).toEqual([]);
  });
});

describe('validateClubForm·toClubSaveRequest', () => {
  it('인원은 숫자만 받는다', () => {
    expect(validateClubForm(filledForm({ totalMemberCount: '많음' }), true).memberCount).toBeDefined();
    expect(validateClubForm(filledForm({ generationMemberCount: '15', totalMemberCount: '120' }), true)).toEqual({});
  });

  it('동아리방 없음은 null, 인원은 숫자로 보낸다', () => {
    const body = toClubSaveRequest(
      filledForm({ noRoom: true, roomLocation: '이전 입력', generationMemberCount: '15', totalMemberCount: '' }),
      true,
    );
    expect(body.roomLocation).toBeNull();
    expect(body.generationMemberCount).toBe(15);
    expect(body.totalMemberCount).toBeNull();
  });
});

describe('isRecruitmentFormComplete', () => {
  const base = (patch: Partial<TClubRecruitmentForm>): TClubRecruitmentForm => ({
    ...createRecruitmentForm(null, 24),
    requesterRole: 'STAFF',
    contact: '010-1234-5678',
    consent: true,
    ...patch,
  });

  it('기간 모집은 시작·마감 일시가 있어야 한다', () => {
    expect(isRecruitmentFormComplete(base({}), true)).toBe(false);
    expect(isRecruitmentFormComplete(base({ startsAt: '2026-03-01T00:00', endsAt: '2026-03-10T23:59' }), true)).toBe(
      true,
    );
  });

  it('상시모집은 기간 없이 제출할 수 있다', () => {
    expect(isRecruitmentFormComplete(base({ alwaysOpen: true }), true)).toBe(true);
    expect(isRecruitmentFormComplete(base({ alwaysOpen: true, consent: false }), true)).toBe(false);
  });
});

describe('모집 관련 링크', () => {
  const form = (links: TClubRecruitmentForm['links']): TClubRecruitmentForm => ({
    ...createRecruitmentForm(null, 24),
    alwaysOpen: true,
    links,
  });

  it('입력한 링크는 이름 1~10자와 https 주소가 모두 있어야 한다', () => {
    const errorOf = (label: string, url: string) =>
      validateRecruitmentForm(form([{ key: 'a', label, url }]), false).links;
    expect(errorOf('인스타그램', 'http://insta')).toBeDefined();
    expect(errorOf('', 'https://insta.com/x')).toBeDefined();
    expect(errorOf('가'.repeat(11), 'https://insta.com/x')).toBeDefined();
    expect(errorOf('지원폼', '')).toBeDefined();
    expect(errorOf('공식 홈페이지', 'https://club.example.com')).toBeUndefined();
  });

  it('이름·주소를 모두 비운 행은 저장하지 않고 앞뒤 공백은 지운다', () => {
    const body = toRecruitmentSaveRequest(
      form([
        { key: 'a', label: ' 지원폼 ', url: ' https://forms.gle/x ' },
        { key: 'b', label: '', url: ' ' },
      ]),
      false,
    );
    expect(body.links).toEqual([{ label: '지원폼', url: 'https://forms.gle/x' }]);
  });
});

describe('동아리 관련 링크', () => {
  it('등록·수정 요청에도 직접 입력한 이름으로 링크를 담는다', () => {
    const body = toClubSaveRequest(
      filledForm({ links: [{ key: 'a', label: '인스타그램', url: 'https://instagram.com/club' }] }),
      true,
    );
    expect(body.links).toEqual([{ label: '인스타그램', url: 'https://instagram.com/club' }]);
  });

  it('https가 아닌 동아리 링크는 막는다', () => {
    expect(
      validateClubForm(filledForm({ links: [{ key: 'a', label: '홈페이지', url: 'http://x.com' }] }), true).links,
    ).toBeDefined();
  });
});

describe('보낸 요청으로 다시 채우기', () => {
  it('동아리 요청은 보냈던 값·연락처·신분을 그대로 채우고 동의는 새로 받는다', () => {
    const body = toClubSaveRequest(
      filledForm({ noRoom: true, roomLocation: '', foundedUnknown: true, foundedDate: '' }),
      true,
    );
    const form = clubFormFromSave({
      ...body,
      images: [
        { id: 7, url: '/api/clubs/images/a.webp' },
        { id: 8, url: '/api/clubs/images/b.webp' },
      ],
      representativeImageId: 8,
    });
    expect(form.consent).toBe(false);
    expect(form.noRoom).toBe(true);
    expect(form.foundedUnknown).toBe(true);
    expect(toClubSaveRequest({ ...form, consent: true }, true)).toEqual({
      ...body,
      imageIds: [7, 8],
      representativeImageId: 8,
    });
  });

  it('올리는 중인 사진은 보내지 않고 대표 사진은 사진 ID로 바꾼다', () => {
    const body = toClubSaveRequest(
      filledForm({
        images: [
          { key: 'a', url: 'blob:a', file: null, existingId: 11 },
          { key: 'b', url: 'blob:b', file: null, existingId: null },
        ],
        representativeImageKey: 'a',
      }),
      true,
    );
    expect(body.imageIds).toEqual([11]);
    expect(body.representativeImageId).toBe(11);
  });

  it('모집 요청도 보냈던 값으로 다시 채운다', () => {
    const body = toRecruitmentSaveRequest(
      {
        ...createRecruitmentForm(null, 24),
        alwaysOpen: true,
        links: [{ key: 'a', label: '지원폼', url: 'https://forms.gle/x' }],
        notice: '누구나 환영',
        requesterRole: 'MEMBER',
        contact: 'a@dgu.ac.kr',
        consent: true,
      },
      true,
    );
    const form = recruitmentFormFromSave(body);
    expect(form.requesterRole).toBe('MEMBER');
    expect(form.consent).toBe(false);
    expect(toRecruitmentSaveRequest({ ...form, consent: true }, true)).toEqual(body);
  });
});

describe('clubFormFromDetail', () => {
  const detail = (patch: Partial<TClubDetail>): TClubDetail =>
    ({
      id: 1,
      name: '소리마루',
      affiliation: 'CENTRAL',
      fields: ['PERFORMANCE'],
      registration: 'PROVISIONAL',
      description: '밴드 동아리예요.',
      foundedDate: null,
      generation: null,
      activityStartDate: null,
      activityEndDate: null,
      roomLocation: null,
      generationMemberCount: null,
      totalMemberCount: null,
      officers: [],
      links: [],
      images: [],
      representativeImageId: null,
      ...patch,
    }) as unknown as TClubDetail;

  it('임시 등록이어도 비어 있는 창립일·동아리방은 모르겠어요·없음 체크로 되살린다', () => {
    for (const registration of ['PROVISIONAL', 'OFFICIAL'] as const) {
      const form = clubFormFromDetail(detail({ registration }));
      expect(form.foundedUnknown).toBe(true);
      expect(form.noRoom).toBe(true);
    }
  });

  it('값이 있으면 체크하지 않고 값을 채운다', () => {
    const form = clubFormFromDetail(detail({ foundedDate: '1987-03-02', roomLocation: '학생회관 312호' }));
    expect(form.foundedUnknown).toBe(false);
    expect(form.foundedDate).toBe('1987-03-02');
    expect(form.noRoom).toBe(false);
    expect(form.roomLocation).toBe('학생회관 312호');
  });
});
