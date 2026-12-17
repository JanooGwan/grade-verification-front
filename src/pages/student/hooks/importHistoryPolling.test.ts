import { describe, expect, it } from 'vitest';
import { importHistoryInterval } from './importHistoryPolling';

describe('업로드 이력 조회 간격', () => {
  it('저장 대기 또는 저장 중인 업로드가 있으면 3초마다 조회한다', () => {
    expect(importHistoryInterval([{ status: 'COMPLETED' }, { status: 'QUEUED' }])).toBe(3_000);
    expect(importHistoryInterval([{ status: 'PROCESSING' }])).toBe(3_000);
  });

  it('진행 중인 업로드가 없으면 15초마다 조회한다', () => {
    expect(importHistoryInterval(undefined)).toBe(15_000);
    expect(importHistoryInterval([])).toBe(15_000);
    expect(importHistoryInterval([
      { status: 'COMPLETED' }, { status: 'COMPLETED_WITH_ERRORS' }, { status: 'FAILED' },
    ])).toBe(15_000);
  });
});
