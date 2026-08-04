import React, { useRef } from 'react';

interface CodeEditorProps {
  title: string;
  code: string;
  onChange: (code: string) => void;
  actions?: React.ReactNode;
  onReset?: () => void;
}

// Single-pass safe Python syntax highlighter
const highlightPython = (text: string) => {
  const safeText = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // Unified regex matching comments, strings, keywords, built-ins, decorators, and numbers in one pass
  const pattern = /(#.*)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|\b(def|class|import|from|return|if|else|elif|for|while|in|and|or|not|is|as|pass|break|continue|super|yield|with|try|except|finally|raise)\b|\b(print|len|range|int|float|str|list|dict|set|tuple|self|type|True|False|None)\b|(@\w+)\b|\b(\d+(?:\.\d+)?)\b/g;

  return safeText.replace(pattern, (match, comment, str, kw, builtin, decorator, num) => {
    if (comment) return `<span class="text-slate-500 italic">${comment}</span>`;
    if (str) return `<span class="text-amber-300">${str}</span>`;
    if (kw) return `<span class="text-primary-400 font-bold">${kw}</span>`;
    if (builtin) return `<span class="text-secondary-400">${builtin}</span>`;
    if (decorator) return `<span class="text-accent-400">${decorator}</span>`;
    if (num) return `<span class="text-rose-400">${num}</span>`;
    return match;
  });
};

export default function CodeEditor({ title, code, onChange, actions, onReset }: CodeEditorProps) {
  const lineCount = Math.max(1, code.split('\n').length);
  const lineNumbers = Array.from({ length: lineCount }, (_, i) => i + 1);

  const gutterRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const highlightRef = useRef<HTMLPreElement | null>(null);

  // Synchronize scrolling between textarea, highlight layer, and line numbers gutter
  const handleScroll = () => {
    if (textareaRef.current) {
      if (gutterRef.current) {
        gutterRef.current.scrollTop = textareaRef.current.scrollTop;
      }
      if (highlightRef.current) {
        highlightRef.current.scrollTop = textareaRef.current.scrollTop;
        highlightRef.current.scrollLeft = textareaRef.current.scrollLeft;
      }
    }
  };

  // Intercept the Tab key to insert 4 spaces instead of shifting focus
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.target as HTMLTextAreaElement;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      
      const newValue = code.substring(0, start) + '    ' + code.substring(end);
      onChange(newValue);
      
      setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = textareaRef.current.selectionEnd = start + 4;
        }
      }, 0);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl overflow-hidden border border-slate-200 dark:border-slate-800 flex flex-col transition-colors duration-300 h-[540px] w-full">
      
      {/* Header Bar */}
      <div className="bg-slate-50 dark:bg-slate-950 px-4 py-3 text-xs border-b border-slate-200 dark:border-slate-800 flex flex-wrap gap-2 items-center justify-between shrink-0">
        <div className="flex items-center space-x-2.5">
          <div className="flex items-center space-x-1.5">
            <div className="w-3 h-3 rounded-full bg-rose-500/80"></div>
            <div className="w-3 h-3 rounded-full bg-amber-500/80"></div>
            <div className="w-3 h-3 rounded-full bg-primary-500/80"></div>
          </div>
          <span className="h-4 w-[1px] bg-slate-200 dark:bg-slate-800 mx-1"></span>
          <span className="font-mono text-primary-600 dark:text-primary-400 font-semibold flex items-center gap-1.5">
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

      {/* Editor Body */}
      <div className="relative flex-grow flex bg-slate-900 text-slate-300 font-mono text-xs leading-6 overflow-hidden">
        
        {/* Line Numbers Gutter */}
        <div
          ref={gutterRef}
          className="select-none py-4 px-3 bg-slate-950/60 text-slate-600 text-right border-r border-slate-800/60 min-w-[3rem] overflow-hidden leading-6 z-10 shrink-0"
        >
          {lineNumbers.map((num) => (
            <div key={num} className="h-6">
              {num}
            </div>
          ))}
        </div>

        {/* Text Area & Highlighting Viewport Container */}
        <div className="relative flex-grow overflow-hidden bg-slate-900">
          {/* Highlighted code background layer */}
          <pre 
            ref={highlightRef}
            className="absolute inset-0 m-0 p-4 font-mono text-xs leading-6 whitespace-pre overflow-hidden text-slate-300 pointer-events-none box-border"
            aria-hidden="true"
          >
            <code dangerouslySetInnerHTML={{ __html: highlightPython(code) + '\n' }} />
          </pre>
          
          {/* Transparent textarea layer with matched box model and cursor alignment */}
          <textarea
            ref={textareaRef}
            value={code}
            onChange={(e) => onChange(e.target.value)}
            onScroll={handleScroll}
            onKeyDown={handleKeyDown}
            wrap="off"
            className="absolute inset-0 w-full h-full m-0 p-4 bg-transparent text-transparent caret-white font-mono focus:outline-none resize-none text-xs leading-6 whitespace-pre overflow-auto box-border selection:bg-primary-500/30 selection:text-transparent"
            spellCheck="false"
          />
        </div>
      </div>
    </div>
  );
}