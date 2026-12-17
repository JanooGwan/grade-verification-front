import type { University } from '@/apis/university/entity';

interface UniversityCardProps {
  university: University;
  isDeleting: boolean;
  onDelete: (universityId: number) => void;
  onEdit: (university: University) => void;
}

export default function UniversityCard({ university, isDeleting, onDelete, onEdit }: UniversityCardProps) {
  return (
    <article className="university-card">
      <div>
        <h3>
          {university.name}
          {!university.active && <small> (비활성)</small>}
        </h3>
        <span className="university-code">{university.code}</span>
      </div>
      <div className="card-actions">
        <button className="secondary-button" type="button" onClick={() => onEdit(university)}>
          수정
        </button>
        <button className="danger-button" type="button" disabled={isDeleting} onClick={() => onDelete(university.id)}>
          {isDeleting ? '삭제 중…' : '삭제'}
        </button>
      </div>
    </article>
  );
}
