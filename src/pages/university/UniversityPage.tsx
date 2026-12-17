import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';

import { ApiError } from '@/apis/client';
import type { CreateUniversityRequest, University, UpdateUniversityRequest } from '@/apis/university/entity';
import { universityQueries } from '@/apis/university/queries';
import UniversityCard from '@/pages/university/components/UniversityCard';
import UniversityForm from '@/pages/university/components/UniversityForm';
import { useUniversityMutations } from '@/pages/university/hooks/useUniversityMutations';
import ConfirmDialog from '@/components/ConfirmDialog';

function getErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    return error.response?.message ?? error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return '요청을 처리하지 못했습니다. 잠시 후 다시 시도하세요.';
}

export default function UniversityPage() {
  const [search, setSearch] = useState('');
  const [editingUniversity, setEditingUniversity] = useState<University | null>(null);
  const [universityPendingDelete, setUniversityPendingDelete] = useState<University | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const universitiesQuery = useQuery(universityQueries.list());
  const { createMutation, deleteMutation, updateMutation } = useUniversityMutations();

  const handleCreate = async (request: CreateUniversityRequest) => {
    setActionError(null);
    try {
      await createMutation.mutateAsync(request);
      setSearch('');
    } catch (error) {
      setActionError(getErrorMessage(error));
    }
  };

  const handleUpdate = async (universityId: number, request: UpdateUniversityRequest) => {
    setActionError(null);
    try {
      await updateMutation.mutateAsync({ universityId, ...request });
      setEditingUniversity(null);
    } catch (error) {
      setActionError(getErrorMessage(error));
    }
  };

  const handleDelete = async (universityId: number) => {
    setActionError(null);
    try {
      await deleteMutation.mutateAsync(universityId);
      setUniversityPendingDelete(null);
      if (editingUniversity?.id === universityId) {
        setEditingUniversity(null);
      }
    } catch (error) {
      setActionError(getErrorMessage(error));
    }
  };

  const universities = universitiesQuery.data ?? [];
  const visible = universities.filter((item) =>
    [item.name, item.code].join(' ').toLowerCase().includes(search.trim().toLowerCase())
  );
  const activeCount = universities.filter((university) => university.active).length;
  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  return (
    <main className="directory-page">
      <header className="page-header">
        <h1>대학교 관리</h1>
      </header>
      {(actionError || universitiesQuery.isError) && (
        <div className="error-banner" role="alert">
          {actionError ?? getErrorMessage(universitiesQuery.error)}
        </div>
      )}

      <section className="workspace-grid">
        <div className="university-list-panel">
          <div className="list-heading">
            <div>
              <h2>
                등록 대학 {universities.length}곳
                {activeCount < universities.length && <small>검증 대상 {activeCount}곳</small>}
              </h2>
            </div>
            <button className="text-button" type="button" onClick={() => universitiesQuery.refetch()}>
              새로고침
            </button>
          </div>

          <input
            type="search"
            className="directory-search"
            aria-label="대학교 검색"
            placeholder="대학명 또는 코드 검색"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          {universitiesQuery.isPending ? (
            <div className="empty-state">대학 목록을 불러오는 중…</div>
          ) : universitiesQuery.isError ? (
            <div className="empty-state">
              <strong>대학 목록을 불러오지 못했습니다.</strong>
              <span>잠시 후 ‘새로고침’을 누르세요.</span>
            </div>
          ) : universities.length === 0 ? (
            <div className="empty-state">
              <strong>등록된 대학이 없습니다.</strong>
              <span>대학 코드와 이름을 입력하세요.</span>
            </div>
          ) : (
            <div className="university-list">
              {visible.length === 0 && <p>검색 결과가 없습니다.</p>}
              {visible.map((university) => (
                <UniversityCard
                  key={university.id}
                  university={university}
                  isDeleting={deleteMutation.isPending && deleteMutation.variables === university.id}
                  onDelete={() => setUniversityPendingDelete(university)}
                  onEdit={(item) => {
                    setEditingUniversity(item);
                    requestAnimationFrame(() => document.getElementById('university-name')?.focus());
                  }}
                />
              ))}
            </div>
          )}
        </div>
        <UniversityForm
          key={editingUniversity?.id ?? 'new'}
          editingUniversity={editingUniversity}
          isSubmitting={isSubmitting}
          onCancel={() => setEditingUniversity(null)}
          onCreate={handleCreate}
          onUpdate={handleUpdate}
        />
      </section>

      <ConfirmDialog
        open={universityPendingDelete !== null}
        title="대학교를 삭제할까요?"
        description={
          universityPendingDelete
            ? `${universityPendingDelete.name}의 학생 정보, 지원 내역, 검증 결과, 업로드 자료와 반영 기준이 모두 삭제됩니다. 이 작업은 되돌릴 수 없습니다.`
            : ''
        }
        confirmLabel="대학교 삭제"
        pending={deleteMutation.isPending}
        danger
        onCancel={() => setUniversityPendingDelete(null)}
        onConfirm={() => {
          if (universityPendingDelete) void handleDelete(universityPendingDelete.id);
        }}
      />
    </main>
  );
}
