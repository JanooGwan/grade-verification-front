import { useState, type FormEvent } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';

import { ApiError } from '@/apis/client';
import {
  downloadPreparedSavedVerificationExport,
  getSavedVerificationBatches,
  getSavedVerificationDetail,
  getSavedVerificationResults,
  prepareSavedVerificationExport,
} from '@/apis/transcript';
import type { SavedVerificationBatch } from '@/apis/transcript/entity';
import { universityQueries } from '@/apis/university/queries';
import VerificationDetail from '@/components/VerificationDetail';
import ReviewFilterNotice from './ReviewFilterNotice';
import './review-filter.css';

const SELECTED_UNIVERSITY_STORAGE_KEY = 'student-transcript-selected-university-id';

function initialUniversityId() {
  const value = Number(window.localStorage.getItem(SELECTED_UNIVERSITY_STORAGE_KEY));
  return Number.isSafeInteger(value) && value > 0 ? value : 0;
}

function errorMessage(error: unknown) {
  if (error instanceof ApiError) return error.response?.message ?? error.message;
  return error instanceof Error ? error.message : '저장된 검증 결과를 불러오지 못했습니다.';
}

function number(value: number | null) {
  return value === null ? '-' : value.toLocaleString('ko-KR', { maximumFractionDigits: 8 });
}

function dateTime(value: string) {
  return new Intl.DateTimeFormat('ko-KR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(new Date(value));
}

export default function SavedVerificationPage() {
  const [universityId, setUniversityId] = useState(initialUniversityId);
  const [admissionYear, setAdmissionYear] = useState(2027);
  const [sourceImportId, setSourceImportId] = useState(0);
  const [keywordInput, setKeywordInput] = useState('');
  const [keyword, setKeyword] = useState('');
  const [{ page, cursor }, setPage] = useState<{
    page: number;
    cursor?: { afterRunId: number } | { beforeRunId: number };
  }>({ page: 0 });
  const [reviewOnly, setReviewOnly] = useState(false);
  const [verificationRunId, setVerificationRunId] = useState(0);
  const universities = useQuery(universityQueries.list());
  const batches = useQuery({
    queryKey: ['saved-verifications', 'batches', universityId, admissionYear],
    queryFn: () => getSavedVerificationBatches(universityId, admissionYear),
    enabled: universityId > 0,
  });
  const effectiveSourceImportId = batches.data?.some((batch) => batch.sourceImportId === sourceImportId)
    ? sourceImportId
    : batches.data?.[0]?.sourceImportId ?? 0;
  const selectedBatch = batches.data?.find((batch) => batch.sourceImportId === effectiveSourceImportId);
  const results = useQuery({
    queryKey: ['saved-verifications', 'results', effectiveSourceImportId, keyword, page, reviewOnly, cursor],
    queryFn: () => getSavedVerificationResults(effectiveSourceImportId, keyword, page, 50, reviewOnly, cursor),
    enabled: effectiveSourceImportId > 0,
  });
  const detail = useQuery({
    queryKey: ['saved-verifications', 'detail', verificationRunId],
    queryFn: () => getSavedVerificationDetail(verificationRunId),
    enabled: verificationRunId > 0,
  });
  const exporter = useMutation({
    mutationFn: (batch: SavedVerificationBatch) => prepareSavedVerificationExport(batch.sourceImportId),
    onSuccess: (job, batch) => {
      const baseName = batch.originalFileName.replace(/\.[^.]+$/, '');
      downloadPreparedSavedVerificationExport(job.exportId, `${baseName}-검증결과.xlsx`);
    },
  });
  const resetSelection = () => {
    setSourceImportId(0);
    setVerificationRunId(0);
    setKeywordInput('');
    setKeyword('');
    setPage({ page: 0 });
    setReviewOnly(false);
    exporter.reset();
  };

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    setKeyword(keywordInput.trim());
    setPage({ page: 0 });
    setVerificationRunId(0);
  };

  const requestError = exporter.error ?? universities.error ?? batches.error ?? results.error ?? detail.error;

  return (
    <main className="saved-verification-page">
      <header className="page-header">
        <div>
          <h1>검증 결과</h1>
        </div>
      </header>

      {requestError && <div className="error-banner" role="alert">{errorMessage(requestError)}</div>}
      <div className="results-desk">
        <aside className="batch-browser" aria-label="저장 회차 선택">
          <section className="saved-verification-filter" aria-label="조회 조건">
            <label htmlFor="saved-verification-university">
              대학교
              <select
                id="saved-verification-university"
                value={universityId || ''}
                onChange={(event) => {
                  const nextUniversityId = Number(event.target.value);
                  setUniversityId(nextUniversityId);
                  if (nextUniversityId > 0) {
                    window.localStorage.setItem(SELECTED_UNIVERSITY_STORAGE_KEY, String(nextUniversityId));
                  }
                  resetSelection();
                }}
              >
                <option value="">대학 선택</option>
                {universities.data?.map((university) => (
                  <option key={university.id} value={university.id}>
                    {university.name}{university.active ? '' : ' (비활성)'}
                  </option>
                ))}
              </select>
            </label>
            <label htmlFor="saved-verification-year">
              모집연도
              <input
                id="saved-verification-year"
                type="number"
                min="2000"
                max="2100"
                value={admissionYear}
                onChange={(event) => {
                  setAdmissionYear(Number(event.target.value));
                  resetSelection();
                }}
              />
            </label>
          </section>
          {universityId > 0 && (
            <section className="saved-verification-batches" aria-labelledby="saved-verification-batches-title">
              <div className="saved-verification-section-heading">
                <div>
                  <h2 id="saved-verification-batches-title">저장 회차 <small>{batches.data?.length ?? 0}</small></h2>
                </div>
                {batches.isFetching && <span>불러오는 중…</span>}
              </div>
              <div className="saved-verification-batch-list">
                {batches.data?.map((batch) => (
                  <button
                    type="button"
                    key={batch.sourceImportId}
                    aria-pressed={batch.sourceImportId === effectiveSourceImportId}
                    className={batch.sourceImportId === effectiveSourceImportId ? 'is-selected' : ''}
                    onClick={() => {
                      setSourceImportId(batch.sourceImportId);
                      setVerificationRunId(0);
                      setKeywordInput('');
                      setKeyword('');
                      setPage({ page: 0 });
                    }}
                  >
                    <span>업로드 #{batch.sourceImportId}</span>
                    <strong>{batch.originalFileName}</strong>
                    <small>{dateTime(batch.savedAt)} · 결과 {batch.resultCount.toLocaleString()}건</small>
                  </button>
                ))}
              </div>
              {!batches.isLoading && !batches.isError && batches.data?.length === 0 && (
                <div className="saved-verification-empty">
                  <strong>저장된 검증 결과가 없습니다.</strong>
                  <span>‘학생 검증’에서 성적 파일을 등록하세요.</span>
                </div>
              )}
            </section>
          )}

        </aside>
        <div className="result-reader">
          {!selectedBatch && !requestError && (!universityId || batches.isLoading) && <p className="list-empty">{!universityId ? '대학과 모집연도를 선택하세요.' : '저장 회차를 불러오는 중…'}</p>}
          {selectedBatch && (
            <section className="saved-verification-results" aria-labelledby="saved-verification-results-title">
              <div className="saved-verification-section-heading">
                <div>
                  <h2 id="saved-verification-results-title">지원자별 검증 결과</h2>
                  <p>
                    {selectedBatch.originalFileName} · 총{' '}
                    {results.data?.totalElements.toLocaleString() ?? selectedBatch.resultCount.toLocaleString()}건 · 검증 완료{' '}
                    {dateTime(selectedBatch.savedAt)}
                  </p>
                </div>
                <div className="saved-verification-result-actions">
                  <button
                    className="saved-verification-export"
                    type="button"
                    disabled={exporter.isPending}
                    onClick={() => exporter.mutate(selectedBatch)}
                  >
                    {exporter.isPending ? '파일 생성 중…' : '엑셀 내보내기'}
                  </button>
                </div>
              </div>

              <div className="result-tools">
                  <form className="saved-verification-search" onSubmit={submitSearch}>
                    <input
                      aria-label="검증 결과 검색"
                      value={keywordInput}
                      onChange={(event) => setKeywordInput(event.target.value)}
                      placeholder="수험번호, 이름, 전형, 모집단위"
                    />
                    <button type="submit">검색</button>
                  </form>
              <label className="saved-verification-review-filter">
                <input type="checkbox" checked={reviewOnly} onChange={(event) => {
                  setReviewOnly(event.target.checked);
                  setPage({ page: 0 });
                  setVerificationRunId(0);
                }} /> 동점 검토가 필요한 결과만 보기
              </label>
              </div>
              <ReviewFilterNotice enabled={reviewOnly} applied={results.data ? results.data.reviewFilterApplied === true : undefined} />

              <div className="saved-verification-table">
                <table>
                  <thead>
                    <tr>
                      <th>수험번호 / 이름</th>
                      <th>전형</th>
                      <th>모집단위</th>
                      <th>반영 / 제외</th>
                      <th>평균등급</th>
                      <th>최종 환산점수</th>
                      <th aria-label="상세 조회" />
                    </tr>
                  </thead>
                  <tbody>
                    {results.data?.content.map((result) => (
                      <tr key={result.verificationRunId} className={verificationRunId === result.verificationRunId ? 'is-selected' : ''}>
                        <td><strong>{result.applicantNumber}</strong><small>{result.studentName}</small>{result.requiresReview && <small className="saved-verification-review-flag">동점 검토 필요</small>}</td>
                        <td><span>{result.admissionTrackName}</span><small>{result.ruleName} v{result.ruleVersion}</small></td>
                        <td>{result.recruitmentUnitName}</td>
                        <td>{result.includedCourseCount.toLocaleString()} / {result.excludedCourseCount.toLocaleString()}</td>
                        <td>{number(result.averageGrade)}</td>
                        <td><b>{number(result.finalScore)}</b></td>
                        <td><button id={`result-open-${result.verificationRunId}`} type="button" onClick={() => { setVerificationRunId(result.verificationRunId); requestAnimationFrame(() => document.getElementById('saved-verification-detail-title')?.focus()); }}>상세</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {results.isLoading && <div className="saved-verification-empty">검증 결과를 불러오는 중…</div>}
                {!results.isLoading && results.data?.content.length === 0 && (
                  <div className="saved-verification-empty">검색 조건에 맞는 결과가 없습니다.</div>
                )}
              </div>

              {results.data && results.data.totalPages > 1 && (
                <div className="saved-verification-pagination">
                  <button type="button" disabled={results.data.first} onClick={() => {
                    const first = results.data?.content[0];
                    setPage({ page: page - 1, cursor: first && { beforeRunId: first.verificationRunId } });
                  }}>이전</button>
                  <span>{results.data.page + 1} / {results.data.totalPages} 페이지</span>
                  <button type="button" disabled={results.data.last} onClick={() => {
                    const last = results.data?.content.at(-1);
                    setPage({ page: page + 1, cursor: last && { afterRunId: last.verificationRunId } });
                  }}>다음</button>
                </div>
              )}
            </section>
          )}

          {verificationRunId > 0 && (
            <section className="saved-verification-detail" aria-labelledby="saved-verification-detail-title">
              <div className="saved-verification-section-heading">
                <div>
                  <h2 tabIndex={-1} id="saved-verification-detail-title">검증 결과 상세</h2>
                  {detail.data && <p>{detail.data.applicantNumber} · {detail.data.studentName} · 검증 시각 {dateTime(detail.data.savedAt)}</p>}
                </div>
                <button type="button" onClick={() => { document.getElementById(`result-open-${verificationRunId}`)?.focus(); setVerificationRunId(0); }}>상세 닫기</button>
              </div>
              {detail.isLoading && <div className="saved-verification-empty">과목별 계산 결과를 불러오는 중…</div>}
              {detail.data && <VerificationDetail result={detail.data.verification} />}
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
