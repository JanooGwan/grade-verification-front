import { useState } from 'react';

import TranscriptImportPanel from './TranscriptImportPanel';

export default function StudentPage() {
  const [admissionYear, setAdmissionYear] = useState(2027);

  return (
    <main className="student-page student-import-page">
      <header className="page-header student-header">
        <div>
          <h1>학생 성적 검증</h1>
          <p className="page-description">대학과 기준연도를 선택하고 성적 파일을 올려 환산점수를 검증하세요.</p>
        </div>
      </header>

      <TranscriptImportPanel admissionYear={admissionYear} onAdmissionYearChange={setAdmissionYear} />
    </main>
  );
}
