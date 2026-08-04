interface TerminalOutputProps {
  error: string | null;
  loss?: string;
}

export default function TerminalOutput({ error, loss }: TerminalOutputProps) {
  if (!error && !loss) return null;

  return (
    <div className="mt-4 flex flex-col gap-3 animate-in slide-in-from-top-2 duration-300">
      {loss && !error && (
        <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-4 py-3 text-xs text-emerald-700 dark:text-emerald-300 flex items-center justify-between shadow-sm">
          <div className="flex items-center space-x-2">
            <span className="relative flex h-2 w-2">
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span className="font-semibold">Training Metric:</span>
          </div>
          <div className="flex items-center space-x-2 font-mono">
            <span className="text-slate-500 dark:text-slate-400">Final Loss =</span>
            <span className="text-emerald-600 dark:text-emerald-400 font-bold bg-white dark:bg-slate-900 px-2.5 py-0.5 rounded border border-emerald-500/20">
              {loss}
            </span>
          </div>
        </div>
      )}

      {error && (
        <div className="bg-rose-50 dark:bg-rose-950/40 rounded-xl border border-rose-200 dark:border-rose-900/60 p-4 text-rose-800 dark:text-rose-200 text-xs font-mono whitespace-pre-wrap max-h-52 overflow-y-auto shadow-md">
          <div className="flex items-center space-x-2 text-rose-600 dark:text-rose-400 font-bold mb-2 uppercase tracking-wider text-[10px]">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>Execution Halted</span>
          </div>
          <div className="leading-relaxed text-slate-700 dark:text-rose-200/90">{error}</div>
        </div>
      )}
    </div>
  );
}