'use client';

import { useChat } from '@ai-sdk/react';
import { useEffect, useRef, useState } from 'react';
import ToolCallBadge from './tool-call-badge';

const SUGGESTIONS = [
  'Who are the top scorers so far?',
  'Show me the current group standings',
  'Which upcoming matches should I watch?',
  'Analyze Argentina\'s performance',
  'Who will win Group A?',
  'Predict the knockout round favorites',
];

function MessageContent({ content }: { content: string }) {
  // Simple markdown-like rendering
  const lines = content.split('\n');
  return (
    <div className="prose-football space-y-1">
      {lines.map((line, i) => {
        if (line.startsWith('===') && line.endsWith('===')) {
          return (
            <div key={i} className="text-gold-400 font-semibold text-sm mt-2 mb-1">
              {line.replace(/===/g, '').trim()}
            </div>
          );
        }
        if (line.startsWith('[') && line.endsWith(']')) {
          return (
            <div key={i} className="text-green-400 font-semibold text-xs uppercase tracking-wider mt-3 mb-1">
              {line.slice(1, -1)}
            </div>
          );
        }
        if (line.trim() === '') {
          return <div key={i} className="h-2" />;
        }
        // Bold **text**
        const parts = line.split(/(\*\*[^*]+\*\*)/g);
        return (
          <p key={i} className="text-sm leading-relaxed">
            {parts.map((part, j) =>
              part.startsWith('**') && part.endsWith('**') ? (
                <strong key={j} className="text-gold-400 font-semibold">
                  {part.slice(2, -2)}
                </strong>
              ) : (
                <span key={j}>{part}</span>
              )
            )}
          </p>
        );
      })}
    </div>
  );
}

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
      const form = inputRef.current?.closest('form');
      form?.requestSubmit();
    }, 50);
  }

  function onSubmit(e: React.FormEvent) {
    setShowSuggestions(false);
    handleSubmit(e);
  }

  const hasMessages = messages.length > 0;

  return (
    <div className="flex flex-col h-full">
      {/* Messages area */}
      <div className="flex-1 overflow-y-auto px-4 py-6">
        {!hasMessages && (
          <div className="flex flex-col items-center justify-center h-full text-center pb-20 animate-fade-in">
            <div className="text-6xl mb-4">⚽</div>
            <h2 className="text-2xl font-bold text-white mb-2">Ask me anything about</h2>
            <h3 className="text-2xl font-bold text-gold-400 mb-6">World Cup 2026</h3>
            <p className="text-green-400 text-sm max-w-xs mb-8">
              Live standings, match results, top scorers, tactical analysis, and predictions — all powered by real data.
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
                {/* Tool call badges */}
                {message.toolInvocations && message.toolInvocations.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-3">
                    {message.toolInvocations.map((inv) => (
                      <ToolCallBadge
                        key={inv.toolCallId}
                        toolName={inv.toolName}
                        state={inv.state}
                      />
                    ))}
                  </div>
                )}

                {/* Message bubble */}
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
                      <MessageContent content={message.content} />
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

          {/* Loading indicator */}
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

      {/* Suggestions */}
      {showSuggestions && !hasMessages && (
        <div className="px-4 pb-4">
          <div className="max-w-3xl mx-auto">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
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
        </div>
      )}

      {/* Input bar */}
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
              {isLoading ? '...' : 'Send'}
            </button>
          </form>
          <p className="text-center text-green-900 text-xs mt-2">
            Powered by GPT-4o · Live data from football-data.org
          </p>
        </div>
      </div>
    </div>
  );
}
