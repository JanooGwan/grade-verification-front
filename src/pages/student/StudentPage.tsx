import { useState } from 'react';

import TranscriptImportPanel from './TranscriptImportPanel';

export default function StudentPage() {
  const [admissionYear, setAdmissionYear] = useState(2027);

  return (
    <main className="student-page student-import-page">
      <header className="page-header student-header">
        <div>
          <h1>학생 성적 검증</h1>
          <p className="page-description">이미 저장한 파일을 검증하려면 기준연도와 대학만 선택하세요.</p>
        </div>
      </header>

      <TranscriptImportPanel admissionYear={admissionYear} onAdmissionYearChange={setAdmissionYear} />
    </main>
  );
}
