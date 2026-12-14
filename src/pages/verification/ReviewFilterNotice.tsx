interface ReviewFilterNoticeProps {
  enabled: boolean;
  applied: boolean | undefined;
}

export default function ReviewFilterNotice({ enabled, applied }: ReviewFilterNoticeProps) {
  if (!enabled || applied === undefined) return null;
  return applied
    ? <p>엑셀 파일은 필터와 관계없이 선택한 회차의 전체 결과를 포함합니다.</p>
    : <p role="alert">동점 검토 필터를 사용할 수 없어 전체 결과가 표시됩니다.</p>;
}
