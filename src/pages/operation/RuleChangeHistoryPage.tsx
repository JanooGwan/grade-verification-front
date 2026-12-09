import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getRuleChangeHistory } from '@/apis/operation';

export default function RuleChangeHistoryPage() {
  const history = useQuery({ queryKey: ['operations', 'rule-change-history'], queryFn: getRuleChangeHistory });
  const [school, setSchool] = useState('ALL');
  const entries = history.data ?? [];
  const schools = [...new Set(entries.map((entry) => entry.university))].sort();
  const visible = school === 'ALL' ? entries : entries.filter((entry) => entry.university === school);
  return (
    <main className="operations-page">
      <header className="page-header">
        <h1>성적 계산 변경 이력</h1>
      </header>
      {history.isError && (
        <div className="error-banner" role="alert">
          변경 이력을 불러오지 못했습니다.
        </div>
      )}
      <section className="ops-panel">
        <div className="ops-panel-heading ops-data-heading">
          <span className="record-count">변경 {visible.length}건</span>
          <label>
            대학교{' '}
            <select value={school} onChange={(event) => setSchool(event.target.value)}>
              <option value="ALL">전체</option>
              {schools.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </label>
        </div>
        {history.isLoading && <p>불러오는 중입니다.</p>}
        {!history.isLoading && !history.isError && visible.length === 0 && <p>표시할 기록이 없습니다.</p>}
        {visible.map((entry) => (
          <article
            className="change-entry"
            key={`${entry.commit ?? entry.changedAt}-${entry.university}-${entry.summary}`}
          >
            <time dateTime={entry.changedAt}>{new Date(entry.changedAt).toLocaleString('ko-KR')}</time>
            <div>
              <strong>{entry.university}</strong>
              <h3>{entry.summary}</h3>
              <p>{entry.reason || '변경 사유가 기록되지 않았습니다.'}</p>
            </div>
            {entry.commit && <code title="코드 커밋">{entry.commit}</code>}
          </article>
        ))}
        <p className="ops-data-note">
          코드와 대화에서 확인한 주요 변경만 표시합니다. 날짜는 코드 커밋 기준이며 실제 배포 시각과 다를 수 있습니다.
        </p>
      </section>
    </main>
  );
}
