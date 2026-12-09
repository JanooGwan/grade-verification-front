import NavigationIcon from '@/components/NavigationIcon';
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import RulesPage from '@/pages/rules/RulesPage';
import StudentPage from '@/pages/student/StudentPage';
import UniversityPage from '@/pages/university/UniversityPage';
import OperationsPage from '@/pages/operation/OperationsPage';
import ActiveJobsPage from '@/pages/operation/ActiveJobsPage';
import RuleChangeHistoryPage from '@/pages/operation/RuleChangeHistoryPage';
import AssistantPage from '@/pages/assistant/AssistantPage';
import SavedVerificationPage from '@/pages/verification/SavedVerificationPage';

type Page =
  | 'rules'
  | 'students'
  | 'saved-verifications'
  | 'university'
  | 'operations'
  | 'active-jobs'
  | 'rule-history'
  | 'assistant';

const groups: { label: string; items: { page: Page; path: string; label: string }[] }[] = [
  {
    label: '검증 업무',
    items: [
      { page: 'students', path: '/students', label: '학생 검증' },
      { page: 'saved-verifications', path: '/verification-results', label: '검증 결과' },
      { page: 'assistant', path: '/assistant', label: 'AI 도우미' },
    ],
  },
  {
    label: '대학 및 기준',
    items: [
      { page: 'rules', path: '/rules', label: '대학별 반영 기준' },
      { page: 'university', path: '/universities', label: '대학교 관리' },
    ],
  },
  {
    label: '운영 관리',
    items: [
      { page: 'operations', path: '/operations', label: '데이터 현황' },
      { page: 'active-jobs', path: '/active-jobs', label: '진행 중인 작업' },
      { page: 'rule-history', path: '/rule-history', label: '성적 로직 변경 이력' },
    ],
  },
];
const navigation = groups.flatMap((group) => group.items);

function pageFromPath(pathname: string): Page {
  return navigation.find((item) => item.path === pathname)?.page ?? 'students';
}

export default function App() {
  const [page, setPage] = useState<Page>(() => pageFromPath(window.location.pathname));
  const currentNavigationRef = useRef<HTMLAnchorElement | null>(null);

  useEffect(() => {
    if (!navigation.some((item) => item.path === window.location.pathname)) {
      window.history.replaceState({}, '', '/students');
    }
    const handlePopState = () => setPage(pageFromPath(window.location.pathname));
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    document.title = navigation.find((item) => item.page === page)?.label + ' | 입학 성적 검증';
    currentNavigationRef.current?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [page]);

  const navigate = (nextPage: Page) => {
    const target = navigation.find((item) => item.page === nextPage);
    if (!target || nextPage === page) return;
    window.history.pushState({}, '', target.path);
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleNavigation = (event: MouseEvent<HTMLAnchorElement>, nextPage: Page) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(nextPage);
  };

  return (
    <div className="app-shell">
      <aside className="app-nav">
        <div className="app-brand">
          <svg width="34" height="34" viewBox="0 0 36 36" fill="none" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="currentColor" />
            <path
              d="M9 10h14M9 16h9M9 22h5M17 22l4 4 8-11"
              stroke="white"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <strong>입학 성적 검증</strong>
        </div>
        <nav aria-label="주요 메뉴">
          <select
            className="mobile-navigation"
            aria-label="화면 이동"
            value={page}
            onChange={(event) => navigate(event.target.value as Page)}
          >
            {groups.map((group) => (
              <optgroup key={group.label} label={group.label}>
                {group.items.map((item) => (
                  <option key={item.page} value={item.page}>
                    {item.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          {groups.map((group) => (
            <div className="nav-group" key={group.label}>
              <span>{group.label}</span>
              {group.items.map((item) => (
                <a
                  key={item.page}
                  href={item.path}
                  ref={page === item.page ? currentNavigationRef : undefined}
                  className={page === item.page ? 'is-current' : ''}
                  aria-current={page === item.page ? 'page' : undefined}
                  onClick={(event) => handleNavigation(event, item.page)}
                >
                  <NavigationIcon page={item.page} />
                  {item.label}
                </a>
              ))}
            </div>
          ))}
        </nav>
      </aside>
      <div className="app-content">
        {page === 'rules' && <RulesPage />}
        {page === 'students' && <StudentPage />}
        {page === 'saved-verifications' && <SavedVerificationPage />}
        {page === 'university' && <UniversityPage />}
        {page === 'operations' && <OperationsPage />}
        {page === 'active-jobs' && <ActiveJobsPage />}
        {page === 'rule-history' && <RuleChangeHistoryPage />}
        {page === 'assistant' && <AssistantPage />}
      </div>
    </div>
  );
}
