import Chat from '@/components/chat';

export default function Home() {
  return (
    <main className="flex flex-col h-screen pitch-bg">
      {/* Header */}
      <header className="flex-shrink-0 border-b border-green-900 bg-pitch-900/90 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="text-2xl">⚽</div>
            <div>
              <h1 className="text-white font-bold text-lg leading-tight">Mundial 2026 Analyst</h1>
              <p className="text-green-500 text-xs">FIFA World Cup · Live Analysis</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
            </span>
            <span className="text-green-400 text-xs font-medium">LIVE</span>
          </div>
        </div>
      </header>

      {/* Chat */}
      <div className="flex-1 overflow-hidden">
        <Chat />
      </div>
    </main>
  );
}
