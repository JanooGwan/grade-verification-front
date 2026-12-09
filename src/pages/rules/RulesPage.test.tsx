import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';

import { evaluationQueryKeys } from '@/apis/evaluation/queries';
import RulesPage from './RulesPage';

it('opens the searchable register with review actions and document previews out of the way', () => {
  const client = new QueryClient();
  client.setQueryData(evaluationQueryKeys.adminRules(), [
    {
      id: 1,
      universityName: '예시대학교',
      name: '교과 일반전형',
      admissionYear: 2027,
      version: 1,
      status: 'DRAFT',
    },
  ]);
  const html = renderToStaticMarkup(
    <QueryClientProvider client={client}>
      <RulesPage />
    </QueryClientProvider>,
  );
  expect(html).toContain('aria-label="반영 기준 검색"');
  expect(html).toContain('교과 일반전형');
  expect(html).toContain('aria-pressed="true">등록 기준');
  expect(html).not.toContain('>폐기</button>');
  expect(html).not.toContain('모집요강 원문');
  client.clear();
});
