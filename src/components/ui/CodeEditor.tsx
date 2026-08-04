import React, { useRef } from 'react';

interface CodeEditorProps {
  title: string;
  code: string;
  onChange: (code: string) => void;
  actions?: React.ReactNode;
  onReset?: () => void;
}

export default function CodeEditor({ title, code, onChange, actions, onReset }: CodeEditorProps) {
  const lineCount = Math.max(1, code.split('\n').length);
  const lineNumbers = Array.from({ length: lineCount }, (_, i) => i + 1);

  const gutterRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const handleScroll = () => {
    if (textareaRef.current && gutterRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl overflow-hidden border border-slate-200 dark:border-slate-800 flex flex-col transition-colors duration-300">
      
      {/* Header Bar */}
      <div className="bg-slate-50 dark:bg-slate-950 px-4 py-3 text-xs border-b border-slate-200 dark:border-slate-800 flex flex-wrap gap-2 items-center justify-between">
        <div className="flex items-center space-x-2.5">
          <div className="flex items-center space-x-1.5">
            <div className="w-3 h-3 rounded-full bg-rose-500/80"></div>
            <div className="w-3 h-3 rounded-full bg-amber-500/80"></div>
            <div className="w-3 h-3 rounded-full bg-emerald-500/80"></div>
          </div>
          <span className="h-4 w-[1px] bg-slate-200 dark:bg-slate-800 mx-1"></span>
          <span className="font-mono text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1.5">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
            </svg>
            {title}
          </span>
        </div>

        <div className="flex items-center space-x-3">
          {onReset && (
            <button
              onClick={onReset}
              title="Reset Code Template"
              className="text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 transition-colors p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </button>
          )}
          {actions && <div className="flex items-center space-x-2">{actions}</div>}
        </div>
      </div>

      {/* Editor Body with Synchronized Line Numbers */}
      <div className="relative flex-grow flex bg-slate-900 text-emerald-300 font-mono text-xs leading-6 overflow-hidden h-[360px]">
        <div
          ref={gutterRef}
          className="select-none py-4 px-3 bg-slate-950/60 text-slate-600 text-right border-r border-slate-800/60 min-w-[3rem] overflow-hidden leading-6"
        >
          {lineNumbers.map((num) => (
            <div key={num} className="h-6">
              {num}
            </div>
          ))}
        </div>

        <textarea
          ref={textareaRef}
          value={code}
          onChange={(e) => onChange(e.target.value)}
          onScroll={handleScroll}
          wrap="off"
          className="w-full h-full bg-transparent text-emerald-300 font-mono p-4 focus:outline-none resize-none text-xs leading-6 whitespace-pre overflow-x-auto overflow-y-auto selection:bg-emerald-500/30 selection:text-white"
          spellCheck="false"
        />
      </div>
    </div>
  );
}