import { useState, type FormEvent, type KeyboardEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { askAssistant } from '@/apis/assistant';
import { ApiError } from '@/apis/client';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  blocked?: boolean;
  sourceTables?: string[];
  rowCount?: number;
}

const suggestions = [
  '현재 등록된 대학과 활성화된 반영 기준 수를 알려줘',
  '2027학년도 전형별 지원자 수를 요약해줘',
  '최근 성적 검증 결과를 대학별로 정리해줘',
];

const welcomeMessage: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  content: '어떤 자료를 찾으시나요? 대학이나 모집연도를 함께 적으면 범위를 좁힐 수 있어요.',
};

function errorMessage(error: unknown) {
  if (error instanceof ApiError) return error.response?.message ?? error.message;
  return error instanceof Error ? error.message : 'AI 도우미 요청을 처리하지 못했습니다.';
}

export default function AssistantPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([welcomeMessage]);
  const [question, setQuestion] = useState('');
  const [conversationId, setConversationId] = useState<string>();
  const mutation = useMutation({
    mutationFn: askAssistant,
    onSuccess: (response) => {
      setConversationId(response.conversationId);
      setMessages((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: response.answer,
          blocked: response.blocked,
          sourceTables: response.sourceTables,
          rowCount: response.rowCount,
        },
      ]);
    },
    onError: (error) => {
      setMessages((current) => [
        ...current,
        { id: crypto.randomUUID(), role: 'assistant', content: errorMessage(error) },
      ]);
    },
  });

  const submit = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || mutation.isPending) return;
    setMessages((current) => [
      ...current,
      { id: crypto.randomUUID(), role: 'user', content: trimmed },
    ]);
    setQuestion('');
    mutation.mutate({ question: trimmed, conversationId });
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    submit(question);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      submit(question);
    }
  };

  const resetConversation = () => {
    setMessages([welcomeMessage]);
    setConversationId(undefined);
    setQuestion('');
    mutation.reset();
  };

  return (
    <main className="assistant-page">
      <header className="page-header assistant-header">
        <div>
          <h1>AI 데이터 도우미</h1>
          <p className="page-description">입학관리 데이터에서 필요한 내용을 찾아 근거와 함께 답변합니다.</p>
        </div>
        <div className="assistant-status"><span aria-hidden="true" />조회 전용</div>
      </header>

      <section className="assistant-workspace">
        <aside className="assistant-guide">
          <h2>조회 범위</h2>
          <p>한 번에 최대 100행까지 조회하며 시간이 오래 걸리는 조회는 중단됩니다. 데이터를 변경하거나 비밀번호, 키, 접속 정보를 조회할 수 없습니다.</p>
          <div className="assistant-suggestions">
            <strong>자주 쓰는 질문</strong>
            {suggestions.map((suggestion) => (
              <button key={suggestion} type="button" onClick={() => submit(suggestion)} disabled={mutation.isPending}>
                {suggestion}
              </button>
            ))}
          </div>
        </aside>

        <section className="assistant-chat" aria-label="AI 데이터 도우미 대화">
          <div className="assistant-chat-heading">
            <div><span className="assistant-avatar">AI</span><div><strong>데이터 도우미</strong><small>Claude Haiku</small></div></div>
            <button type="button" onClick={resetConversation}>새 대화</button>
          </div>
          <div className="assistant-messages" aria-live="polite">
            {messages.map((message) => (
              <article key={message.id} className={`assistant-message assistant-message--${message.role} ${message.blocked ? 'is-blocked' : ''}`}>
                <span>{message.role === 'assistant' ? 'AI' : '나'}</span>
                <div>
                  <p>{message.content}</p>
                  {message.sourceTables && message.sourceTables.length > 0 && (
                    <footer>
                      <small>근거 테이블</small>
                      {message.sourceTables.map((table) => <code key={table}>{table}</code>)}
                      <em>{message.rowCount}행 조회</em>
                    </footer>
                  )}
                </div>
              </article>
            ))}
            {mutation.isPending && (
              <article className="assistant-message assistant-message--assistant assistant-thinking">
                <span>AI</span><div><i /><i /><i /><small>관련 테이블을 확인하고 있어요</small></div>
              </article>
            )}
          </div>
          <form className="assistant-composer" onSubmit={handleSubmit}>
            <label htmlFor="assistant-question">데이터에 대해 질문하기</label>
            <div>
              <textarea
                id="assistant-question"
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                onKeyDown={handleKeyDown}
                maxLength={4000}
                rows={2}
                placeholder="예: 올해 대학별 지원자 수를 알려줘"
                disabled={mutation.isPending}
              />
              <button type="submit" disabled={!question.trim() || mutation.isPending} aria-label="질문 보내기">↑</button>
            </div>
            <small>Enter로 전송 · Shift+Enter로 줄바꿈</small>
          </form>
        </section>
      </section>
    </main>
  );
}
