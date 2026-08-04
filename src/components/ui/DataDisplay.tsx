interface DataDisplayProps {
    label: string;
    value: string | number | null;
  }
  
  export default function DataDisplay({ label, value }: DataDisplayProps) {
    return (
      <div className="flex items-center justify-between bg-slate-900 border border-slate-700 rounded-xl px-6 py-4 shadow-inner">
        <span className="text-xs uppercase tracking-wider text-slate-400 font-semibold">{label}</span>
        <div className="text-4xl font-extrabold text-emerald-400 drop-shadow-md">
          {value !== null ? value : '-'}
        </div>
      </div>
    );
  }