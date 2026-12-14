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
  '등록된 대학 수와 사용 중인 반영 기준 수를 알려 줘',
  '2027학년도에는 전형별로 몇 명이 지원했어?',
  '대학별로 최근 검증 결과를 보여 줘',
];

function errorMessage(error: unknown) {
  if (error instanceof ApiError) return error.response?.message ?? error.message;
  return error instanceof Error ? error.message : '답변을 불러오지 못했습니다. 잠시 후 다시 시도하세요.';
}

export default function AssistantPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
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
    setMessages((current) => [...current, { id: crypto.randomUUID(), role: 'user', content: trimmed }]);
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
    setMessages([]);
    setConversationId(undefined);
    setQuestion('');
    mutation.reset();
  };

  return (
    <main className="assistant-page">
      <header className="page-header">
        <h1>AI 데이터 도우미</h1>
        <button className="outline-button" type="button" disabled={mutation.isPending} onClick={resetConversation}>
          새 대화
        </button>
      </header>
      <section className="assistant-chat" aria-label="AI 데이터 도우미 대화">
        <div className="assistant-messages" aria-live="polite">
          {messages.map((message) => (
            <article
              key={message.id}
              className={`assistant-message assistant-message--${message.role} ${message.blocked ? 'is-blocked' : ''}`}
            >
              <span>{message.role === 'assistant' ? 'AI' : '나'}</span>
              <div>
                <p>{message.content}</p>
                {message.sourceTables && message.sourceTables.length > 0 && (
                  <footer>
                    <small>조회한 테이블</small>
                    {message.sourceTables.map((table) => (
                      <code key={table}>{table}</code>
                    ))}
                    <em>{message.rowCount}행 조회</em>
                  </footer>
                )}
              </div>
            </article>
          ))}
          {mutation.isPending && (
            <article className="assistant-message assistant-message--assistant assistant-thinking">
              <span>AI</span>
              <div>
                <i />
                <i />
                <i />
                <small>자료 조회 중…</small>
              </div>
            </article>
          )}
        </div>
        <form className="assistant-composer" onSubmit={handleSubmit}>
          <label htmlFor="assistant-question">질문</label>
          <div>
            <textarea
              id="assistant-question"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              onKeyDown={handleKeyDown}
              maxLength={4000}
              rows={2}
              placeholder="올해 대학별 지원자는 몇 명이야?"
              disabled={mutation.isPending}
            />
            <button type="submit" disabled={!question.trim() || mutation.isPending} aria-label="질문 보내기">
              전송
            </button>
          </div>
          <small>Enter로 전송 · Shift+Enter로 줄바꿈</small>
        </form>
        {messages.length === 0 && (
          <div className="assistant-suggestions">
            <h2>예시 질문</h2>
            {suggestions.map((suggestion) => (
              <button key={suggestion} type="button" onClick={() => submit(suggestion)} disabled={mutation.isPending}>
                {suggestion}
              </button>
            ))}
          </div>
        )}
        <details className="query-limits">
          <summary>조회 범위와 제한</summary>
          <p>
            Claude Haiku는 입학 자료를 한 번에 최대 100행까지 조회하며, 원본은 수정하지 않습니다.
            조회 시간이 길어지면 작업을 중단합니다. 비밀번호, 키, 접속 정보에 관한 질문은 차단합니다.
          </p>
        </details>
      </section>
    </main>
  );
}
