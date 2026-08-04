interface EngineLoaderProps {
    status: string;
  }
  
  export default function EngineLoader({ status }: EngineLoaderProps) {
    return (
      <div className="min-h-[75vh] flex flex-col items-center justify-center p-6 text-center animate-in fade-in duration-700">
        <div className="relative mb-8 flex items-center justify-center">
          <div className="absolute w-40 h-40 bg-gradient-to-r from-primary-500/20 via-secondary-500/20 to-accent-500/20 rounded-full blur-2xl animate-pulse"></div>
          
          <div className="relative w-28 h-28 flex items-center justify-center">
            <svg className="absolute w-28 h-28 animate-spin text-primary-500/30" style={{ animationDuration: '8s' }} viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="20 10 5 10" />
            </svg>
  
            <svg className="absolute w-28 h-28 animate-spin text-secondary-400" style={{ animationDuration: '4s', animationDirection: 'reverse' }} viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="38" fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray="60 30 10 10" strokeLinecap="round" />
            </svg>
  
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-primary-600 to-secondary-400 p-0.5 shadow-lg shadow-primary-500/30 animate-pulse">
              <div className="w-full h-full bg-slate-900 rounded-[14px] flex items-center justify-center">
                <svg className="w-7 h-7 text-primary-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
            </div>
          </div>
        </div>
  
        <div className="max-w-md space-y-3">
          <h3 className="text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Booting WASM Neural Engine
          </h3>
          
          <div className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-sm backdrop-blur-sm">
            <div className="w-2 h-2 rounded-full bg-primary-500 animate-ping"></div>
            <p className="text-xs font-mono text-primary-600 dark:text-primary-400 font-medium">
              {status}
            </p>
          </div>
        </div>
  
        <div className="mt-8 flex flex-wrap items-center justify-center gap-2 text-[11px] font-mono text-slate-500 dark:text-slate-400">
          <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <span className="w-1.5 h-1.5 rounded-full bg-primary-500"></span> Pyodide v314
          </span>
          <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <span className="w-1.5 h-1.5 rounded-full bg-secondary-500"></span> NumPy &amp; SciKit
          </span>
          <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <span className="w-1.5 h-1.5 rounded-full bg-accent-500"></span> AffineFlow Core
          </span>
        </div>
      </div>
    );
  }