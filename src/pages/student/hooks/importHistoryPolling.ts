import type { TranscriptImportHistory } from '@/apis/transcript/entity';

const ACTIVE_INTERVAL = 3_000;
const IDLE_INTERVAL = 15_000;

export function isActiveImport(item: Pick<TranscriptImportHistory, 'status'>) {
  return item.status === 'QUEUED' || item.status === 'PROCESSING';
}

// 다른 창에서 시작한 업로드도 보이도록 진행 중인 작업이 없을 때는 간격만 늘린다.
export function importHistoryInterval(history: Pick<TranscriptImportHistory, 'status'>[] | undefined) {
  return history?.some(isActiveImport) ? ACTIVE_INTERVAL : IDLE_INTERVAL;
}
