/**
 * [동아리] 등록·정보 수정 폼 상태
 * 새 동아리는 항상 승인 요청이고, 기존 동아리는 직접 수정 권한이 있는 회원이면 바로 반영한다.
 * 고른 사진은 한 장씩 가로 4:3 크롭 화면을 거쳐 브라우저 안에서만 미리 보여준다.
 * 사진은 제출할 때 올려 사진 ID를 받은 뒤 저장한다(고르기만 하고 나간 사진이 저장소에 남지 않게).
 * 크롭이 끝나기 전에는 제출 버튼을 끈다. 올리기에 실패하면 저장하지 않고 알린다.
 * 학생 인증 필요(CLUB403_1)로 막히면 학생 인증 안내를 띄우고, GA 완료 이벤트는 저장에 성공했을 때만 보낸다.
 * 입력칸 오류는 칸을 건드린 뒤(텍스트는 포커스를 벗어날 때, 칩·체크는 고를 때) 보여주고,
 * 제출 버튼이 꺼진 동안에는 버튼 아래에 확인이 필요한 항목을 요약해 보여준다.
 */
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

import { postClub, putClub, resubmitMyClubRequest, uploadClubImage } from '@/apis/club/club';
import { createAdminClub, updateAdminClub, uploadAdminClubImage } from '@/apis/club/clubAdmin';
import { CLUB_LIMITS } from '@/constants/club';
import { QUERY_KEYS } from '@/constants/querykeys/queryKeys';
import { getClubPagePath } from '@/constants/seo';
import useClubWriteError from '@/hooks/club/useClubWriteError';
import { useCoreMutation } from '@/hooks/customQuery';
import type { TClubDetail, TClubField, TClubSaveRequest, TClubSaveResult, TClubSaveValue } from '@/types/club/TClub';
import type {
  TClubForm,
  TClubFormErrorKey,
  TClubFormErrors,
  TClubImageCropTarget,
  TClubImageDraft,
  TClubLinkRow,
  TClubOfficerRow,
} from '@/types/club/TClubForm';
import { trackEvent } from '@/utils/analytics/analytics';
import {
  addLinkRow,
  changeLinkRow,
  clubFormFromDetail,
  clubFormFromSave,
  createEmptyClubForm,
  createOfficerRow,
  createRowKey,
  isClubFormComplete,
  parseClubFormErrorKeys,
  pickVisibleClubFormErrors,
  removeLinkRow,
  summarizeClubFormErrors,
  toClubSaveRequest,
  validateClubForm,
  validateClubImageFile,
} from '@/utils/club/clubForm';

// 제출 중 사진 올리기 실패. 저장 실패와 다른 안내를 띄우려고 구분한다.
class ClubImageUploadError extends Error {
  constructor(cause: unknown) {
    super('club image upload failed', { cause });
  }
}

// admin: 관리자 화면에서 쓰면 승인 없이 바로 저장한다(새 동아리는 임시 등록). 요청자 연락처·동의도 받지 않는다.
// resubmit: 내 요청 내역에서 검토 중·반려 요청을 고쳐 다시 보낼 때. 보냈던 입력값으로 채우고 항상 승인 요청으로 보낸다.
export type TClubResubmit<TBody> = { requestId: number; body: TBody };

// 고르는 즉시 끝나는 항목(칩·동의)은 값을 바꿀 때 바로 건드린 것으로 본다.
const TOUCH_ON_CHANGE: Partial<Record<keyof TClubForm, TClubFormErrorKey>> = {
  affiliation: 'affiliation',
  fields: 'fields',
  requesterRole: 'requesterRole',
  consent: 'consent',
};

export default function useClubForm(
  club: TClubDetail | null,
  { admin = false, resubmit }: { admin?: boolean; resubmit?: TClubResubmit<TClubSaveValue> } = {},
) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<TClubForm>(() =>
    resubmit ? clubFormFromSave(resubmit.body) : club ? clubFormFromDetail(club) : createEmptyClubForm(),
  );
  const [errors, setErrors] = useState<TClubFormErrors>({});
  const [touched, setTouched] = useState<ReadonlySet<TClubFormErrorKey>>(() => new Set());
  const [submitTried, setSubmitTried] = useState(false);
  // 크롭 화면을 기다리는 고른 사진(맨 앞이 지금 크롭 중인 사진).
  const [cropQueue, setCropQueue] = useState<TClubImageCropTarget[]>([]);
  const objectUrls = useRef<string[]>([]);
  const handleWriteError = useClubWriteError();
  const isEditing = club !== null;
  const needsApproval = !admin && (Boolean(resubmit) || !club?.canEditDirectly);

  // 미리보기 URL은 화면을 떠날 때 해제한다.
  useEffect(() => () => objectUrls.current.forEach((url) => URL.revokeObjectURL(url)), []);

  const touch = (keys: TClubFormErrorKey[]) => {
    if (keys.length === 0) return;
    setTouched((prev) => (keys.every((key) => prev.has(key)) ? prev : new Set([...prev, ...keys])));
  };
  // 폼 안에서 포커스가 벗어난 요소(또는 그 묶음)의 data-error-key로 건드린 칸을 기록한다.
  const touchFromElement = (element: Element | null) =>
    touch(parseClubFormErrorKeys(element?.closest('[data-error-key]')?.getAttribute('data-error-key')));

  const update = <K extends keyof TClubForm>(key: K, value: TClubForm[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    const errorKey = TOUCH_ON_CHANGE[key];
    if (errorKey) touch([errorKey]);
  };

  const toggleField = (field: TClubField) => {
    touch(['fields']);
    setForm((prev) => {
      if (prev.fields.includes(field)) return { ...prev, fields: prev.fields.filter((value) => value !== field) };
      if (prev.fields.length >= CLUB_LIMITS.FIELDS_MAX) {
        toast.info(`활동 분야는 최대 ${CLUB_LIMITS.FIELDS_MAX}개까지 고를 수 있어요.`);
        return prev;
      }
      return { ...prev, fields: [...prev.fields, field] };
    });
  };

  const addOfficer = () =>
    setForm((prev) =>
      prev.officers.length >= CLUB_LIMITS.OFFICERS_MAX
        ? prev
        : { ...prev, officers: [...prev.officers, createOfficerRow()] },
    );
  const changeOfficer = (key: string, patch: Partial<TClubOfficerRow>) =>
    setForm((prev) => ({
      ...prev,
      officers: prev.officers.map((row) => (row.key === key ? { ...row, ...patch } : row)),
    }));
  const removeOfficer = (key: string) =>
    setForm((prev) => ({ ...prev, officers: prev.officers.filter((row) => row.key !== key) }));

  // 파일 목록은 호출부에서 배열로 복사해 넘긴다. input 값을 비우면 FileList도 비기 때문이다.
  // 관련 링크 행(최대 3개)
  const addLink = () => setForm((prev) => ({ ...prev, links: addLinkRow(prev.links) }));
  const changeLink = (key: string, patch: Partial<TClubLinkRow>) =>
    setForm((prev) => ({ ...prev, links: changeLinkRow(prev.links, key, patch) }));
  const removeLink = (key: string) => setForm((prev) => ({ ...prev, links: removeLinkRow(prev.links, key) }));

  // 대표 사진을 지우면 남은 첫 장으로 바꾸고, 사진이 없으면 기본 이미지로 보여준다.
  const removeImage = (key: string) =>
    setForm((prev) => {
      const images = prev.images.filter((image) => image.key !== key);
      const representativeImageKey =
        prev.representativeImageKey === key ? (images[0]?.key ?? null) : prev.representativeImageKey;
      return { ...prev, images, representativeImageKey };
    });

  // 제출할 때 아직 안 올린 사진을 순서대로 올린다. 관리자는 관리자 업로드(학생 인증 불필요)를 쓴다.
  // 받은 사진 ID는 폼에도 남겨, 저장이 실패해 다시 누를 때 같은 사진을 또 올리지 않는다.
  const uploadPendingImages = async (target: TClubForm): Promise<TClubForm> => {
    const images: TClubImageDraft[] = [];
    // 중간에 실패해도 이미 올린 사진 ID는 폼에 남긴다.
    const remember = () =>
      setForm((prev) => ({
        ...prev,
        images: prev.images.map((image) => images.find((done) => done.key === image.key) ?? image),
      }));
    for (const image of target.images) {
      if (image.existingId !== null || !image.file) {
        images.push(image);
        continue;
      }
      try {
        const uploaded = admin
          ? await uploadAdminClubImage({ file: image.file, purpose: 'CLUB' })
          : await uploadClubImage(image.file);
        images.push({ ...image, existingId: uploaded.id });
      } catch (error) {
        remember();
        throw new ClubImageUploadError(error);
      }
    }
    remember();
    return { ...target, images };
  };

  // 고른 사진은 검사 후 크롭 대기열에 넣는다. 크롭 화면은 대기열 맨 앞 사진을 보여준다.
  const addImages = (files: File[]) => {
    const queued: TClubImageCropTarget[] = [];
    for (const file of files) {
      const reason = validateClubImageFile(file, form.images.length + cropQueue.length + queued.length);
      if (reason) {
        toast.error(reason);
        break;
      }
      const url = URL.createObjectURL(file);
      objectUrls.current.push(url);
      queued.push({ key: createRowKey('crop'), file, url });
    }
    if (queued.length > 0) setCropQueue((prev) => [...prev, ...queued]);
  };

  // 자른 사진을 사진 목록에 넣는다(올리기는 제출할 때).
  const confirmCrop = (file: File) => {
    setCropQueue((prev) => prev.slice(1));
    if (file.size > CLUB_LIMITS.IMAGE_BYTES_MAX) {
      toast.error('자른 사진이 5MB를 넘어요. 다른 사진을 골라주세요.');
      return;
    }
    const url = URL.createObjectURL(file);
    objectUrls.current.push(url);
    const draft: TClubImageDraft = { key: createRowKey('image'), url, file, existingId: null };
    setForm((prev) => {
      const images = [...prev.images, draft];
      // 사진이 처음 생기면 첫 장을 대표 사진으로 둔다.
      return { ...prev, images, representativeImageKey: prev.representativeImageKey ?? images[0]?.key ?? null };
    });
    setErrors((prev) => ({ ...prev, images: undefined }));
  };

  // 크롭을 취소한 사진은 올리지 않고 다음 사진으로 넘어간다.
  const cancelCrop = () => setCropQueue((prev) => prev.slice(1));

  const saveClub = async (target: TClubForm): Promise<TClubSaveResult> => {
    const body: TClubSaveRequest = toClubSaveRequest(await uploadPendingImages(target), needsApproval);
    if (admin) {
      const { clubId } = club ? await updateAdminClub({ clubId: club.id, body }) : await createAdminClub(body);
      return { applied: 'DIRECT', clubId };
    }
    if (resubmit) return resubmitMyClubRequest({ requestId: resubmit.requestId, body });
    return club ? putClub({ clubId: club.id, body }) : postClub(body);
  };
  const mutation = useCoreMutation(saveClub, {
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.CLUBS_ROOT });
      if (admin) {
        toast.success(isEditing ? '동아리 정보를 저장했어요.' : '임시 등록했어요. 동아리 목록에 바로 보여요.');
        navigate('/admin/clubs?tab=clubs');
        return;
      }
      if (resubmit) {
        trackEvent('club_request_resubmit_complete', {
          club_request_type: isEditing ? 'EDIT' : 'REGISTER',
          ...(club && { club_id: club.id }),
        });
        toast.success('다시 요청을 보냈어요. 관리자 확인 후 반영돼요.');
        navigate('/clubs');
        return;
      }
      if (club) {
        trackEvent('club_edit_complete', {
          club_id: club.id,
          club_applied: result.applied === 'DIRECT' ? 'direct' : 'pending',
        });
      } else trackEvent('club_register_complete');
      toast.success(
        result.applied === 'DIRECT'
          ? '동아리 정보를 바로 반영했어요.'
          : isEditing
            ? '수정 요청을 보냈어요. 관리자 확인 후 반영돼요.'
            : '등록 요청을 보냈어요. 관리자 확인 후 목록에 보여요.',
      );
      navigate(club ? getClubPagePath(club.id) : '/clubs');
    },
    onError: (error) =>
      error instanceof ClubImageUploadError
        ? handleWriteError(error.cause, '사진을 올리지 못했어요. 잠시 후 다시 시도해주세요.')
        : handleWriteError(error, '요청을 보내지 못했어요. 잠시 후 다시 시도해주세요.'),
  });

  // 크롭 중인 사진이 남아 있으면 제출을 막는다(사진 올리기는 제출 중 isSubmitting에 포함).
  const isUploading = cropQueue.length > 0;

  const submit = () => {
    const nextErrors = validateClubForm(form, needsApproval);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setSubmitTried(true);
      toast.error('입력하지 않았거나 잘못된 항목을 확인해주세요.');
      return;
    }
    mutation.mutate(form);
  };

  const liveErrors = validateClubForm(form, needsApproval);
  const missingLabels = summarizeClubFormErrors(liveErrors);
  // 제출 버튼이 꺼진 이유. 고쳐야 할 항목이 먼저, 그다음 사진 크롭 대기.
  const blockedReason =
    missingLabels.length > 0
      ? `확인이 필요한 항목: ${missingLabels.join(', ')}`
      : isUploading
        ? '사진 자르기를 마치면 버튼이 켜져요.'
        : null;

  return {
    admin,
    form,
    // 입력칸 아래 오류: 건드린 칸(제출 시도 후엔 전체)의 실시간 검증 결과. 사진 오류는 기존 상태를 그대로 쓴다.
    errors: {
      ...pickVisibleClubFormErrors(liveErrors, touched, submitTried),
      ...(errors.images && { images: errors.images }),
    },
    blockedReason,
    touchFromElement,
    isEditing,
    needsApproval,
    isSubmitting: mutation.isPending,
    isUploading,
    // 오류가 없고 사진 크롭이 끝나야 제출 버튼이 켜진다. 사진은 제출할 때 올린다.
    canSubmit: isClubFormComplete(form, needsApproval) && !isUploading && !mutation.isPending,
    update,
    toggleField,
    addOfficer,
    changeOfficer,
    removeOfficer,
    addLink,
    changeLink,
    removeLink,
    addImages,
    cropTarget: cropQueue[0] ?? null,
    cropRemaining: cropQueue.length,
    confirmCrop,
    cancelCrop,
    removeImage,
    submit,
  };
}
