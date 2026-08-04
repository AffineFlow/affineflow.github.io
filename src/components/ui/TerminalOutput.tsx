interface TerminalOutputProps {
    error: string | null;
    loss?: string;
  }
  
  export default function TerminalOutput({ error, loss }: TerminalOutputProps) {
    if (!error && !loss) return null;
  
    return (
      <div className="mt-4 flex flex-col gap-4">
        {loss && !error && (
          <div className="bg-slate-800 rounded-xl border border-slate-700 px-4 py-3 text-sm text-slate-300 flex items-center shadow-md">
            <span className="font-semibold mr-2">Final Training Loss:</span>
            <span className="text-emerald-400 font-mono">{loss}</span>
          </div>
        )}
  
        {error && (
          <div className="bg-rose-950/50 rounded-xl border border-rose-800/50 p-4 text-rose-200 text-xs font-mono whitespace-pre-wrap max-h-48 overflow-y-auto shadow-md">
            <div className="font-bold text-rose-400 mb-2 uppercase tracking-wider text-[10px]">Execution Halted</div>
            {error}
          </div>
        )}
      </div>
    );
  }