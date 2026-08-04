import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { useWebWorker } from './hooks/useWebWorker';
import Home from './pages/Home';
import DigitClassifierPage from './pages/projects/digit-classifier/index';

export default function App() {
  const { worker, isReady, status } = useWebWorker();

  if (!isReady) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center text-emerald-400 font-mono text-sm space-y-3">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-400"></div>
        <span>{status}</span>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-slate-900 text-slate-200 font-sans flex flex-col justify-between">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route 
            path="/projects/digit-classifier" 
            element={<DigitClassifierPage worker={worker} />} 
          />
        </Routes>
        
        <footer className="py-6 text-center text-xs text-slate-500 border-t border-slate-800/50">
          AffineFlow &copy; {new Date().getFullYear()} &bull; Client-Side WASM ML Environment
        </footer>
      </div>
    </BrowserRouter>
  );
}