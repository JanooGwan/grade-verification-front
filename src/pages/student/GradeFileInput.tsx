import { useState } from 'react';
import Icon from '@/components/Icon';

interface GradeFileInputProps {
  file: File | null;
  accept: string;
  hint?: string;
  onChange: (file: File | null) => void;
}

export default function GradeFileInput({ file, accept, hint, onChange }: GradeFileInputProps) {
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');
  const formats = accept
    .split(',')
    .map((extension) => extension.slice(1).toUpperCase())
    .join(', ');

  function selectFile(next: File | null) {
    if (next && !accept.split(',').some((extension) => next.name.toLowerCase().endsWith(extension))) {
      setError(`${formats} 형식의 파일을 선택하세요.`);
      onChange(null);
      return;
    }
    setError('');
    onChange(next);
  }

  return (
    <div className="grade-file">
      <label htmlFor="transcript-file">성적 파일</label>
      <div className={dragging ? 'file-drop is-dragging' : 'file-drop'}>
        <input
          id="transcript-file"
          type="file"
          accept={accept}
          aria-describedby="file-instructions"
          onDragOver={(event) => {
            event.preventDefault();
            if (!event.currentTarget.matches(':disabled')) setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            if (event.currentTarget.matches(':disabled')) return;
            const files = event.dataTransfer.files;
            if (files.length !== 1) {
              setError('성적 파일은 한 번에 하나만 올릴 수 있습니다.');
              onChange(null);
              return;
            }
            selectFile(files[0]);
          }}
          onChange={(event) => {
            const selected = event.target.files?.[0];
            if (selected) selectFile(selected);
            event.target.value = '';
          }}
        />
        <img src="/grade-file.svg" width="84" height="63" alt="" />
        <div id="file-instructions" aria-live="polite">
          <strong>{file ? file.name : '여기에 성적 파일을 끌어다 놓으세요'}</strong>
          <small>
            {file
              ? file.size >= 1048576
                ? (file.size / 1048576).toFixed(1) + ' MB'
                : Math.ceil(file.size / 1024) + ' KB'
              : `지원 형식  ${formats}`}
          </small>
        </div>
        <span>{file ? '파일 변경' : '파일 선택'}</span>
        {file && (
          <button type="button" aria-label="성적 파일 선택 취소" onClick={() => selectFile(null)}>
            <Icon name="close" />
          </button>
        )}
      </div>
      {error && <small role="alert">{error}</small>}
      {hint && <small>{hint}</small>}
    </div>
  );
}
