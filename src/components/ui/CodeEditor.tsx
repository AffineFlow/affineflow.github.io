import React from 'react';

interface CodeEditorProps {
  title: string;
  code: string;
  onChange: (code: string) => void;
  actions?: React.ReactNode;
}

export default function CodeEditor({ title, code, onChange, actions }: CodeEditorProps) {
  return (
    <div className="bg-slate-800 rounded-xl shadow-xl overflow-hidden border border-slate-700 flex flex-col">
      <div className="bg-slate-950 px-4 py-3 text-xs text-slate-400 border-b border-slate-700 flex justify-between items-center">
        <span className="font-mono text-emerald-400">{title}</span>
        {actions && <div className="flex items-center space-x-2">{actions}</div>}
      </div>
      <textarea
        value={code}
        onChange={(e) => onChange(e.target.value)}
        className="w-full h-[280px] bg-slate-900 text-emerald-300 font-mono p-4 focus:outline-none resize-none text-xs leading-relaxed"
        spellCheck="false"
      />
    </div>
  );
}