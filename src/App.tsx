import { useEffect, useState, type MouseEvent } from 'react';
import Icon from '@/components/Icon';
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

const sidebarGroups: { label: string; items: { page: Page; path: string; label: string }[] }[] = [
  {
    label: '검증 업무',
    items: [
      { page: 'students', path: '/students', label: '학생 검증' },
      { page: 'saved-verifications', path: '/verification-results', label: '검증 결과' },
    ],
  },
  {
    label: '대학 및 기준',
    items: [
      { page: 'rules', path: '/rules', label: '반영 기준' },
      { page: 'university', path: '/universities', label: '대학교 관리' },
    ],
  },
  {
    label: '운영 관리',
    items: [
      { page: 'operations', path: '/operations', label: '데이터 현황' },
      { page: 'active-jobs', path: '/active-jobs', label: '진행 작업' },
      { page: 'rule-history', path: '/rule-history', label: '변경 이력' },
    ],
  },
];
const assistant = { page: 'assistant', path: '/assistant', label: 'AI 도우미' } as const;
const groups = [...sidebarGroups, { label: '도움말', items: [assistant] }];
const navigation = groups.flatMap((group) => group.items);

function pageFromPath(pathname: string): Page {
  return navigation.find((item) => item.path === pathname)?.page ?? 'students';
}

export default function App() {
  const [page, setPage] = useState<Page>(() => pageFromPath(window.location.pathname));
  const [collapsed, setCollapsed] = useState(false);
  const groupLabel = groups.find((group) => group.items.some((item) => item.page === page))?.label;
  const pageLabel = navigation.find((item) => item.page === page)?.label;

  useEffect(() => {
    if (!navigation.some((item) => item.path === window.location.pathname)) {
      window.history.replaceState({}, '', '/students');
    }
    const handlePopState = () => setPage(pageFromPath(window.location.pathname));
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    document.title = pageLabel + ' | 입학 성적 검증';
  }, [pageLabel]);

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
    <div className={collapsed ? 'app-shell is-collapsed' : 'app-shell'}>
      <a className="skip-link" href="#workspace">
        본문 바로가기
      </a>
      <header className="app-nav">
        <div className="masthead">
          <div className="app-brand">
            <img src="/mark.svg" width="35" height="35" alt="" />
            <strong>입학 성적 검증</strong>
          </div>
          <nav id="navigation" aria-label="주요 메뉴">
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
            {sidebarGroups.map((group) => (
              <div className="nav-group" key={group.label}>
                <span>{group.label}</span>
                {group.items.map((item) => (
                  <a
                    key={item.page}
                    href={item.path}
                    title={item.label}
                    aria-label={item.label}
                    className={page === item.page ? 'is-current' : ''}
                    aria-current={page === item.page ? 'page' : undefined}
                    onClick={(event) => handleNavigation(event, item.page)}
                  >
                    <Icon name={item.page} />
                    <span>{item.label}</span>
                  </a>
                ))}
              </div>
            ))}
          </nav>
        </div>
      </header>
      <div className="app-content">
        <div className="workspace-bar">
          <button
            type="button"
            aria-label={collapsed ? '메뉴 펼치기' : '메뉴 접기'}
            aria-expanded={!collapsed}
            aria-controls="navigation"
            onClick={() => setCollapsed(!collapsed)}
          >
            <Icon name="panel" />
          </button>
          <div className="location">
            {groupLabel}
            <Icon name="right" size={15} />
            <strong>{pageLabel}</strong>
          </div>
          <a
            className="assistant-link"
            href={assistant.path}
            aria-current={page === 'assistant' ? 'page' : undefined}
            onClick={(event) => handleNavigation(event, 'assistant')}
          >
            <Icon name="assistant" size={18} />
            {assistant.label}
          </a>
        </div>
        <div id="workspace" tabIndex={-1}>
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
    </div>
  );
}
