interface DataDisplayProps {
  label: string;
  value: string | number | null;
}

export default function DataDisplay({ label, value }: DataDisplayProps) {
  return (
    <div className="relative overflow-hidden bg-slate-100 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-inner transition-all duration-300">
      <div className="flex items-center justify-between">
        <div className="flex flex-col">
          <span className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 font-bold">
            {label}
          </span>
          <span className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
            Model inference result
          </span>
        </div>

        <div className="relative flex items-center justify-center">
          {value !== null ? (
            <div className="flex items-center space-x-3">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-primary-500 to-secondary-400 p-0.5 shadow-lg shadow-primary-500/20">
                <div className="w-full h-full bg-white dark:bg-slate-950 rounded-[14px] flex items-center justify-center">
                  <span className="text-3xl font-black text-primary-600 dark:text-primary-400 animate-in zoom-in-50 duration-300">
                    {value}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="w-14 h-14 rounded-2xl bg-slate-200/60 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-700 flex items-center justify-center text-slate-400 dark:text-slate-600 font-mono text-xl">
              -
            </div>
          )}
        </div>
      </div>
    </div>
  );
}