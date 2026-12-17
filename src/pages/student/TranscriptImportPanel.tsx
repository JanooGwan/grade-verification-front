import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { ApiError } from '@/apis/client';
import { downloadPreparedSavedVerificationExport, downloadTranscriptImportResultExcel, importMjcSingleCsv, importMjcSourceExcel, importMjcSourceZip, importSyuSourceExcel, importTranscriptExcel, prepareSavedVerificationExport } from '@/apis/transcript';
import type { TranscriptImportHistory, TranscriptImportMode } from '@/apis/transcript/entity';
import { transcriptQueries, transcriptQueryKeys } from '@/apis/transcript/queries';
import { universityQueries } from '@/apis/university/queries';
import { importHistoryInterval, isActiveImport } from './hooks/importHistoryPolling';
import { useStoredVerification } from './hooks/useStoredVerification';
import Icon from '@/components/Icon';
import GradeFileInput from './GradeFileInput';
import StoredVerificationProgress from './StoredVerificationProgress';

const SELECTED_UNIVERSITY_STORAGE_KEY = 'student-transcript-selected-university-id';

function storedUniversityId() {
  const value = Number(window.localStorage.getItem(SELECTED_UNIVERSITY_STORAGE_KEY));
  return Number.isSafeInteger(value) && value > 0 ? value : 0;
}

function rememberUniversityId(universityId: number) {
  if (universityId > 0) {
    window.localStorage.setItem(SELECTED_UNIVERSITY_STORAGE_KEY, String(universityId));
  } else {
    window.localStorage.removeItem(SELECTED_UNIVERSITY_STORAGE_KEY);
  }
}

function errorMessage(error: unknown) {
  if (error instanceof ApiError) return error.response?.message ?? error.message;
  return error instanceof Error ? error.message : '파일을 처리하지 못했습니다.';
}

function number(value: number | null) {
  return value == null ? '-' : value.toLocaleString('ko-KR', { maximumFractionDigits: 6 });
}

function ExcelFilePicker({
  id,
  label,
  file,
  hint,
  accept = '.xlsx,.xls',
  onChange,
}: {
  id: string;
  label: string;
  file: File | null;
  hint?: string;
  accept?: string;
  onChange: (file: File | null) => void;
}) {
  const labelId = `${id}-label`;

  return (
    <div className="transcript-file-field">
      <span id={labelId}>{label}</span>
      <div className="transcript-file-control">
        <input
          id={id}
          className="transcript-file-input"
          type="file"
          accept={accept}
          aria-labelledby={labelId}
          onChange={(event) => onChange(event.target.files?.[0] ?? null)}
        />
        <label className="transcript-file-button" htmlFor={id}>
          {file ? '파일 변경' : accept.includes('.csv') ? 'CSV / ZIP / 엑셀 선택' : accept.includes('.zip') ? 'ZIP / 엑셀 선택' : '엑셀 선택'}
        </label>
        <span className="transcript-file-name" title={file?.name}>
          {file?.name ?? '선택된 파일 없음'}
        </span>
      </div>
      {hint && <small>{hint}</small>}
    </div>
  );
}

export default function TranscriptImportPanel({
  admissionYear,
  onAdmissionYearChange,
}: {
  admissionYear: number;
  onAdmissionYearChange: (year: number) => void;
}) {
  const queryClient = useQueryClient();
  const importSubmittingRef = useRef(false);
  const [file, setFile] = useState<File | null>(null);
  const [schoolInfoFile, setSchoolInfoFile] = useState<File | null>(null);
  const [vocationalTrainingFile, setVocationalTrainingFile] = useState<File | null>(null);
  const [mode, setMode] = useState<TranscriptImportMode>('ALL_OR_NOTHING');
  const [rememberedUniversityId, setRememberedUniversityId] = useState(storedUniversityId);
  const universities = useQuery(universityQueries.list());
  const selectedUniversity = universities.data?.find(
    (item) => item.id === rememberedUniversityId && item.active,
  );
  const universityId = selectedUniversity?.id ?? 0;
  const history = useQuery({ ...transcriptQueries.imports(universityId), refetchInterval: (query) => importHistoryInterval(query.state.data) });
  const hasActiveImport = history.data?.some(isActiveImport) ?? false;

  useEffect(() => {
    if (!universities.data || rememberedUniversityId === 0 || selectedUniversity) return;

    rememberUniversityId(0);
  }, [rememberedUniversityId, selectedUniversity, universities.data]);

  const isSyuSource = Boolean(
    file
      && selectedUniversity?.name.includes('삼육')
      && (file.size > 40 * 1024 * 1024 || file.name.includes('데이터전달')),
  );
  const isMjcSource = selectedUniversity?.code === 'MJC';
  const isSourceImport = isSyuSource || isMjcSource;
  const { verification, job: verificationJob, isRunning: verificationRunning, statusUnavailable: verificationStatusUnavailable, statusError: verificationStatusError } = useStoredVerification(universityId, admissionYear);
  const latestCompletedImport = history.data?.find(
    (item) => item.admissionYear === admissionYear
      && (item.status === 'COMPLETED' || item.status === 'COMPLETED_WITH_ERRORS'),
  );
  const completedVerification = verification.data?.job.result;
  const savedExportImportId = completedVerification?.sourceImportId
    ?? (latestCompletedImport?.hasSavedVerificationResults ? latestCompletedImport.importId : null);
  const exporter = useMutation({
    mutationFn: () => prepareSavedVerificationExport(savedExportImportId as number),
    onSuccess: (job) => {
      const baseName = file?.name.replace(/\.[^.]+$/, '') || '가져오기';
      const fileName = `${baseName}-검증결과.xlsx`;
      downloadPreparedSavedVerificationExport(job.exportId, fileName);
    },
  });
  const historyExporter = useMutation({
    mutationFn: (item: TranscriptImportHistory) => item.sourceFormat === 'SYU_SOURCE_WORKBOOK_V1'
      ? Promise.resolve(null)
      : prepareSavedVerificationExport(item.importId),
    onSuccess: (job, item) => {
      const baseName = item.originalFileName.replace(/\.[^.]+$/, '') || `가져오기-${item.importId}`;
      const fileName = `${baseName}-${item.sourceFormat === 'SYU_SOURCE_WORKBOOK_V1' ? '환산결과' : '검증결과'}.xlsx`;
      if (job) {
        downloadPreparedSavedVerificationExport(job.exportId, fileName);
      } else {
        downloadTranscriptImportResultExcel(item.importId, fileName);
      }
    },
  });
  const importer = useMutation({
    mutationFn: () => importTranscriptExcel(
      admissionYear,
      universityId,
      mode,
      file as File,
      schoolInfoFile,
      vocationalTrainingFile,
    ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: transcriptQueryKeys.all });
      verification.mutate();
    },
    onSettled: () => {
      importSubmittingRef.current = false;
    },
  });
  const sourceImporter = useMutation({
    mutationFn: () => isMjcSource
      ? file?.name.toLowerCase().endsWith('.csv')
        ? importMjcSingleCsv(admissionYear, universityId, file)
        : file?.name.toLowerCase().endsWith('.zip')
        ? importMjcSourceZip(admissionYear, universityId, file)
        : importMjcSourceExcel(admissionYear, universityId, file as File)
      : importSyuSourceExcel(admissionYear, universityId, file as File),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: transcriptQueryKeys.all });
    },
    onSettled: () => {
      importSubmittingRef.current = false;
    },
  });
  const submitImport = (event: FormEvent) => {
    event.preventDefault();
    if (!file || importSubmittingRef.current || importer.isPending || sourceImporter.isPending) return;
    importSubmittingRef.current = true;
    verification.reset();
    exporter.reset();
    if (isSourceImport) sourceImporter.mutate();
    else importer.mutate();
  };
  const error = historyExporter.error ?? exporter.error ?? sourceImporter.error ?? verification.error
    ?? importer.error ?? universities.error ?? history.error;

  return (
    <section className="transcript-import-panel transcript-import-panel--primary">
      <div className="import-desk">
        <h2><Icon name="upload" size={21} />성적 파일 등록</h2>

        <form className="transcript-import-form" onSubmit={submitImport}>
          <div className="transcript-import-main">
            <label htmlFor="transcript-admission-year">
              검증 기준연도
              <input
                id="transcript-admission-year"
                type="number"
                min="2000"
                max="2100"
                value={admissionYear}
                onChange={(event) => {
                  onAdmissionYearChange(Number(event.target.value));
                  verification.reset();
                  exporter.reset();
                  importer.reset();
                  sourceImporter.reset();
                }}
              />
            </label>
            <label htmlFor="transcript-university">
              대학교
              <select
                id="transcript-university"
                value={universityId || ''}
                disabled={importer.isPending}
                onChange={(event) => {
                  const nextUniversityId = Number(event.target.value);
                  const nextCode = universities.data?.find((item) => item.id === nextUniversityId)?.code;
                  if (file && (nextCode === 'MJC') !== isMjcSource && !file.name.toLowerCase().endsWith('.xlsx')) {
                    setFile(null);
                  }
                  setRememberedUniversityId(nextUniversityId);
                  rememberUniversityId(nextUniversityId);
                  if (nextCode !== 'KBOK') {
                    setVocationalTrainingFile(null);
                  }
                  verification.reset();
                  exporter.reset();
                  importer.reset();
                  sourceImporter.reset();
                }}
              >
                <option value="">{universities.isLoading ? '불러오는 중…' : '대학교 선택'}</option>
                {universities.data
                  ?.filter((item) => item.active)
                  .map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
              </select>
            </label>
            <GradeFileInput
              key={isMjcSource ? 'mjc' : 'excel'}
              file={file}
              accept={isMjcSource ? '.csv,.zip,.xlsx' : '.xlsx,.xls'}
              hint={isMjcSource ? '변환 프로그램으로 만든 통합 CSV는 1GB까지, 원자료 ZIP과 통합 엑셀은 각각 200MB까지 올릴 수 있습니다.' : undefined}
              onChange={(selectedFile) => {
                setFile(selectedFile);
                verification.reset();
                exporter.reset();
                importer.reset();
                sourceImporter.reset();
              }}
            />
          </div>

          <details className="transcript-import-options">
            <summary><Icon name="sliders" size={18} />저장 옵션과 추가 파일<Icon name="down" size={18} /></summary>
            <div>
              <label htmlFor="transcript-import-mode">
                오류 처리
                <select
                  id="transcript-import-mode"
                  value={mode}
                  onChange={(event) => setMode(event.target.value as TranscriptImportMode)}
                >
                  <option value="ALL_OR_NOTHING">전체 저장 취소</option>
                  <option value="VALID_ROWS_ONLY">정상 행만 저장</option>
                </select>
              </label>
              <ExcelFilePicker
                id="transcript-school-info-file"
                label="추가 정보 파일"
                file={schoolInfoFile}
                hint="출신 고교 유형을 구분할 때만 첨부하세요."
                onChange={(selectedFile) => {
                  setSchoolInfoFile(selectedFile);
                  verification.reset();
                  exporter.reset();
                  importer.reset();
                }}
              />
              {selectedUniversity?.code === 'KBOK' && (
                <ExcelFilePicker
                  id="transcript-vocational-training-file"
                  label="직업과정 위탁생 파일"
                  file={vocationalTrainingFile}
                  hint="경복대 일반계 고교 직업과정 위탁생의 학기별 이수 내역이 있으면 첨부하세요."
                  onChange={(selectedFile) => {
                    setVocationalTrainingFile(selectedFile);
                    verification.reset();
                    exporter.reset();
                    importer.reset();
                  }}
                />
              )}
            </div>
          </details>
          <button className="submit-grades" disabled={!file || !universityId || hasActiveImport || importer.isPending || sourceImporter.isPending}>
            <Icon name="check" />
            {sourceImporter.isPending
              ? '업로드 중…'
              : importer.isPending
                ? '저장 중…'
                : isSourceImport
                  ? '대용량 파일 저장'
                  : '저장 후 검증'}
          </button>
        </form>

        {error && (
          <div className="error-banner" role="alert">
            {errorMessage(error)}
          </div>
        )}

        {isSyuSource && !sourceImporter.data && (
          <p className="warning">
            삼육대 대용량 파일은 미리보기 없이 백그라운드에서 처리합니다. 입학연도와 검증 기준연도가 다르면 선택한 기준연도의 모집요강을 적용합니다.
            여러 입학연도가 한 파일에 섞여 있으면 저장할 수 없습니다. 연도별로 나눠 올리세요.
          </p>
        )}

        {isMjcSource && (
          <p className="warning">
            통합 CSV에는 원본 학년도와 파일별 건수가 없습니다. 저장 전에 학년도와 누락 여부를 확인하세요.
            ZIP 파일에 암호가 있으면 해제한 뒤 올리세요. 저장이 끝나면 ‘다시 검증’을 누르세요.
          </p>
        )}

        {sourceImporter.data && (
          <div className="import-success">
            <strong>파일 저장을 시작했습니다. (#{sourceImporter.data.importId})</strong>
            <p>{sourceImporter.data.message}</p>
          </div>
        )}

      </div>
      {verificationStatusError && <div className="error-banner" role="alert">진행 중인 작업을 확인할 수 없습니다. 서버 연결을 확인해 주세요.</div>}
      {verificationRunning && <StoredVerificationProgress job={verificationJob} />}

      {verification.data && (
        <div className="import-preview">
          <div className="import-preview-heading">
            <div>
              <h2>성적 검증 완료</h2>
              <small>‘검증 결과’에서 지원자별 점수와 계산 근거를 볼 수 있습니다.</small>
            </div>
            <div className="import-preview-actions">
              <button
                type="button"
                disabled={!savedExportImportId || exporter.isPending}
                onClick={() => exporter.mutate()}
              >
                {exporter.isPending
                  ? '파일 생성 중…'
                  : savedExportImportId
                    ? '엑셀 내보내기'
                    : '결과 준비 중'}
              </button>
            </div>
          </div>
          {completedVerification && (
            <div className="import-success">
              <strong>검증 결과 {completedVerification.savedResults.toLocaleString()}건을 저장했습니다.</strong>
              <p>
                업로드 #{completedVerification.sourceImportId} 기준 · 실패{' '}
                {completedVerification.failedResults.toLocaleString()}건
                {completedVerification.replacedResults > 0
                  ? ` · 기존 결과 ${completedVerification.replacedResults.toLocaleString()}건 교체`
                  : ''}
              </p>
            </div>
          )}
          {completedVerification && <div className="import-preview-summary">
            <span>
              <small>지원 건수</small>
              <b>{completedVerification.totalApplications.toLocaleString()}</b>
            </span>
            <span>
              <small>저장 완료</small>
              <b>{completedVerification.savedResults.toLocaleString()}</b>
            </span>
            <span className={completedVerification.failedResults ? 'has-error' : ''}>
              <small>실패</small>
              <b>{completedVerification.failedResults.toLocaleString()}</b>
            </span>
            <span>
              <small>기존 결과 교체</small>
              <b>{completedVerification.replacedResults.toLocaleString()}</b>
            </span>
          </div>}
          <section className="verification-preview" aria-labelledby="verification-preview-title">
            <div className="verification-preview__heading">
              <h2 id="verification-preview-title">최종 환산 결과</h2>
              <p>
                전체 {verification.data.preview.totalElements.toLocaleString()}건 중 처음{' '}
                {verification.data.preview.content.length.toLocaleString()}건
              </p>
            </div>
            {verification.data.preview.content.length > 0 ? (
              <div className="verification-result-table">
                <div className="verification-result-row verification-result-row--head">
                  <b>수험번호</b>
                  <b>학생명</b>
                  <b>전형명</b>
                  <b>모집단위명</b>
                  <b>반영 과목</b>
                  <b>평균등급</b>
                  <b>최종 환산점수</b>
                </div>
                {verification.data.preview.content.map((result) => (
                  <div className="verification-result-row" key={result.verificationRunId}>
                    <strong>{result.applicantNumber}</strong>
                    <span>{result.studentName}</span>
                    <span>{result.admissionTrackName}</span>
                    <span>{result.recruitmentUnitName}</span>
                    <span>{result.includedCourseCount.toLocaleString()}개</span>
                    <span>{number(result.averageGrade)}</span>
                    <strong className="verification-final-score">{number(result.finalScore)}</strong>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state verification-empty-state">
                <strong>저장된 검증 결과가 없습니다.</strong>
                <span>실패 내역은 결과 파일에서 확인하세요.</span>
              </div>
            )}
          </section>
        </div>
      )}

      {importer.data && (
        <div
          className={`import-success${importer.data.status === 'COMPLETED_WITH_ERRORS' ? ' import-success--partial' : ''}`}
        >
          <p>
            업로드 #{importer.data.importId} · 학생 {importer.data.createdStudents}명 등록, 지원 정보{' '}
            {importer.data.createdApplications}건 등록·{importer.data.deletedApplications}건 삭제, 과목{' '}
            {importer.data.createdCourses}건 등록·{importer.data.updatedCourses}건 수정·
            {importer.data.deletedCourses}건 삭제, {importer.data.skippedRows}건 제외
          </p>
          {importer.data.status === 'COMPLETED_WITH_ERRORS' && (
            <>
              <strong>{importer.data.failedRows}개 행을 가져오지 못했습니다.</strong>
              <div className="import-errors">
                {importer.data.errors.map((item) => (
                  <p key={`${item.rowNumber}-${item.reason}`}>
                    <b>{item.rowNumber}행</b> {item.reason}
                  </p>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      <div className="import-history">
        <div className="history-heading">
          <h2><Icon name="rule-history" size={22} />최근 업로드
            {!!history.data?.length && <small>{history.data.length}건</small>}
          </h2>
          <a href="/verification-results">검증 결과 보기<Icon name="right" size={16} /></a>
        </div>
        <div className="history-body">
          {!history.data?.length && (
            <div className="import-history-empty" role="status">
              <img src="/records.svg" width="80" height="72" alt="" />
              <strong>
                {!universityId ? '대학을 선택하세요.'
                  : history.isLoading ? '업로드 내역을 불러오는 중…'
                  : history.isError ? '업로드 내역을 불러오지 못했습니다.'
                  : '아직 업로드한 파일이 없습니다.'}
              </strong>
              {universityId > 0 && history.isError && <button type="button" className="outline-button" onClick={() => history.refetch()}>다시 시도</button>}
            </div>
          )}
          {history.data?.slice(0, 8).map((item) => (
            <article key={item.importId} className="history-entry">
              <strong>{item.originalFileName}</strong>
              <b data-status={item.status}>
                {item.status === 'QUEUED' ? '대기 중' : item.status === 'PROCESSING' ? '처리 중'
                  : item.status === 'COMPLETED' ? '완료'
                  : item.status === 'COMPLETED_WITH_ERRORS' ? '일부 오류'
                  : item.status === 'FAILED' ? '실패' : item.status}
              </b>
              <small>
                #{item.importId}
                {item.sourceFormat === 'SYU_SOURCE_WORKBOOK_V1' && item.sourceAdmissionYear
                  ? ` · ${item.sourceAdmissionYear} 데이터 → ${item.admissionYear} 규칙`
                  : ` · ${item.admissionYear}학년도`}
                {' · '}{item.importedRows.toLocaleString()}/{item.totalRows.toLocaleString()}행 · 오류{' '}
                {item.failedRows.toLocaleString()}건
              </small>
              {item.errorMessage && <small>{item.errorMessage}</small>}
              <time dateTime={item.createdAt}>
                {new Date(item.createdAt).toLocaleString('ko-KR', { dateStyle: 'medium', timeStyle: 'short' })}
              </time>
              {(item.status === 'COMPLETED' || item.status === 'COMPLETED_WITH_ERRORS')
                && (item.sourceFormat === 'SYU_SOURCE_WORKBOOK_V1' || item.hasSavedVerificationResults) && (
                <button
                  className="import-history-download"
                  type="button"
                  disabled={historyExporter.isPending}
                  onClick={() => historyExporter.mutate(item)}
                >
                  <Icon name="download" size={16} />
                  {historyExporter.isPending && historyExporter.variables?.importId === item.importId
                    ? '파일 생성 중…'
                    : '엑셀 내보내기'}
                </button>
              )}
              {(item.status === 'COMPLETED' || item.status === 'COMPLETED_WITH_ERRORS')
                && item.sourceFormat !== 'SYU_SOURCE_WORKBOOK_V1'
                && !item.hasSavedVerificationResults && (
                <small className="import-history-verification-pending">
                  엑셀로 내보내려면 검증 결과를 먼저 저장하세요.
                </small>
              )}
            </article>
          ))}
        </div>
        <div className="stored-verification-control">
          <h2>재검증 대상</h2>
          <p>
            {latestCompletedImport
              ? <><b>{latestCompletedImport.originalFileName}</b></>
              : '선택한 대학과 기준연도의 최근 저장 파일'}
          </p>
          <button
            className="primary-action"
            type="button"
            disabled={!universityId || hasActiveImport || verificationRunning || verificationStatusUnavailable || importer.isPending || sourceImporter.isPending}
            onClick={() => verification.mutate()}
          >
            <Icon name="refresh" size={16} />
            {hasActiveImport ? '저장 중…' : verificationRunning ? '검증 중…' : verificationStatusError ? '작업 상태 확인 실패' : verificationStatusUnavailable ? '작업 상태 확인 중…' : '다시 검증'}
          </button>
        </div>
      </div>
    </section>
  );
}
