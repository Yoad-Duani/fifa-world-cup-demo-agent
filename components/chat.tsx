'use client';

import { useChat } from '@ai-sdk/react';
import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import ToolCallBadge from './tool-call-badge';

const SUGGESTIONS = [
  'Who are the top scorers?',
  'Show current group standings',
  'Analyze Brazil vs Argentina',
  'What does Polymarket say about tonight?',
  'Who will win Group A?',
  'Give me the full match briefing',
];

const markdownComponents: React.ComponentProps<typeof ReactMarkdown>['components'] = {
  h1: ({ children }) => (
    <h1 className="text-gold-400 font-bold text-base mt-3 mb-1 first:mt-0">{children}</h1>
  ),
  h2: ({ children }) => (
    <h2 className="text-gold-400 font-semibold text-sm mt-3 mb-1 first:mt-0">{children}</h2>
  ),
  h3: ({ children }) => (
    <h3 className="text-green-400 font-semibold text-xs uppercase tracking-wide mt-2 mb-1">{children}</h3>
  ),
  p: ({ children }) => <p className="text-sm leading-relaxed mb-1">{children}</p>,
  strong: ({ children }) => <strong className="text-gold-400 font-semibold">{children}</strong>,
  em: ({ children }) => <em className="text-green-300 italic">{children}</em>,
  ul: ({ children }) => <ul className="list-disc list-inside space-y-0.5 my-1 text-sm">{children}</ul>,
  ol: ({ children }) => <ol className="list-decimal list-inside space-y-0.5 my-1 text-sm">{children}</ol>,
  li: ({ children }) => <li className="leading-relaxed">{children}</li>,
  code: ({ children }) => (
    <code className="bg-black/40 border border-green-900 px-1.5 py-0.5 rounded text-green-300 text-xs font-mono">
      {children}
    </code>
  ),
  pre: ({ children }) => (
    <pre className="bg-black/40 border border-green-900 p-3 rounded-xl overflow-x-auto my-2 text-xs font-mono whitespace-pre-wrap">
      {children}
    </pre>
  ),
  table: ({ children }) => (
    <div className="overflow-x-auto my-2">
      <table className="text-xs w-full border-collapse">{children}</table>
    </div>
  ),
  th: ({ children }) => (
    <th className="border border-green-900 px-2 py-1 text-gold-400 font-semibold text-left bg-black/30">
      {children}
    </th>
  ),
  td: ({ children }) => (
    <td className="border border-green-900 px-2 py-1 text-sm">{children}</td>
  ),
  hr: () => <hr className="border-green-900 my-3" />,
  blockquote: ({ children }) => (
    <blockquote className="border-l-2 border-green-700 pl-3 my-2 text-green-300 italic text-sm">
      {children}
    </blockquote>
  ),
};

export default function Chat() {
  const { messages, input, handleInputChange, handleSubmit, isLoading, error } = useChat({
    api: '/api/chat',
  });

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [showSuggestions, setShowSuggestions] = useState(true);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  function handleSuggestion(text: string) {
    setShowSuggestions(false);
    handleInputChange({ target: { value: text } } as React.ChangeEvent<HTMLInputElement>);
    setTimeout(() => {
      inputRef.current?.closest('form')?.requestSubmit();
    }, 50);
  }

  function onSubmit(e: React.FormEvent) {
    setShowSuggestions(false);
    handleSubmit(e);
  }

  const hasMessages = messages.length > 0;

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto px-4 py-6">
        {!hasMessages && (
          <div className="flex flex-col items-center justify-center h-full text-center pb-20 animate-fade-in">
            <div className="text-6xl mb-4">⚽</div>
            <h2 className="text-2xl font-bold text-white mb-2">Ask me anything about</h2>
            <h3 className="text-2xl font-bold text-gold-400 mb-6">World Cup 2026</h3>
            <p className="text-green-400 text-sm max-w-xs mb-8">
              Live standings · Real scores · Polymarket odds · Tactical analysis
            </p>
          </div>
        )}

        <div className="max-w-3xl mx-auto space-y-6">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex gap-3 animate-slide-up ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {message.role === 'assistant' && (
                <div className="w-8 h-8 rounded-full bg-pitch-700 border border-green-800 flex items-center justify-center text-base flex-shrink-0 mt-1">
                  ⚽
                </div>
              )}

              <div className={`max-w-[85%] ${message.role === 'user' ? 'order-first' : ''}`}>
                {message.toolInvocations && message.toolInvocations.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-3">
                    {message.toolInvocations.map((inv) => (
                      <ToolCallBadge key={inv.toolCallId} toolName={inv.toolName} state={inv.state} />
                    ))}
                  </div>
                )}

                {message.content && (
                  <div
                    className={`rounded-2xl px-4 py-3 ${
                      message.role === 'user'
                        ? 'bg-green-800 text-white rounded-tr-sm'
                        : 'bg-pitch-800 border border-green-900 text-gray-100 rounded-tl-sm'
                    }`}
                  >
                    {message.role === 'user' ? (
                      <p className="text-sm">{message.content}</p>
                    ) : (
                      <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
                        {message.content}
                      </ReactMarkdown>
                    )}
                  </div>
                )}
              </div>

              {message.role === 'user' && (
                <div className="w-8 h-8 rounded-full bg-green-700 flex items-center justify-center text-sm font-bold flex-shrink-0 mt-1">
                  U
                </div>
              )}
            </div>
          ))}

          {isLoading && messages[messages.length - 1]?.role === 'user' && (
            <div className="flex gap-3 justify-start animate-fade-in">
              <div className="w-8 h-8 rounded-full bg-pitch-700 border border-green-800 flex items-center justify-center text-base flex-shrink-0">
                ⚽
              </div>
              <div className="bg-pitch-800 border border-green-900 rounded-2xl rounded-tl-sm px-4 py-3">
                <div className="flex gap-1 items-center h-5">
                  <span className="typing-dot w-2 h-2 bg-green-400 rounded-full" />
                  <span className="typing-dot w-2 h-2 bg-green-400 rounded-full" />
                  <span className="typing-dot w-2 h-2 bg-green-400 rounded-full" />
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="bg-red-950 border border-red-800 text-red-300 rounded-xl px-4 py-3 text-sm">
              Error: {error.message}
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      </div>

      {showSuggestions && !hasMessages && (
        <div className="px-4 pb-4">
          <div className="max-w-3xl mx-auto grid grid-cols-2 sm:grid-cols-3 gap-2">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                onClick={() => handleSuggestion(s)}
                className="text-left px-3 py-2.5 bg-pitch-800 hover:bg-pitch-700 border border-green-900 hover:border-green-700 rounded-xl text-xs text-green-300 hover:text-white transition-all duration-200"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="border-t border-green-900 bg-pitch-900 px-4 py-4">
        <div className="max-w-3xl mx-auto">
          <form onSubmit={onSubmit} className="flex gap-3 items-center">
            <input
              ref={inputRef}
              value={input}
              onChange={handleInputChange}
              placeholder="Ask about standings, scores, predictions..."
              disabled={isLoading}
              className="flex-1 bg-pitch-800 border border-green-900 focus:border-green-600 focus:outline-none rounded-xl px-4 py-3 text-sm text-white placeholder:text-green-800 transition-colors disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              className="bg-gold-500 hover:bg-gold-400 disabled:opacity-40 disabled:cursor-not-allowed text-black font-semibold rounded-xl px-4 py-3 text-sm transition-colors flex-shrink-0"
            >
              {isLoading ? '…' : 'Send'}
            </button>
          </form>
          <p className="text-center text-green-900 text-xs mt-2">
            gpt-5.4-mini · football-data.org · Polymarket
          </p>
        </div>
      </div>
    </div>
  );
}
