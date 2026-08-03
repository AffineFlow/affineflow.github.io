import { useRef, useState, useEffect } from 'react';
import { wrap, proxy } from 'comlink';
import Worker from './worker?worker';
import DigitClassifier from './projects/digit-classifier/DigitClassifier';

function App() {
  const [status, setStatus] = useState<string>("Initializing Engine...");
  const [updateAvailable, setUpdateAvailable] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const workerRef = useRef<any>(null);
  const rawWorkerRef = useRef<Worker | null>(null);

  const initWorkerInstance = async () => {
    try {
      setError(null);
      
      if (rawWorkerRef.current) {
        rawWorkerRef.current.terminate();
      }
      
      const newRawWorker = new Worker();
      rawWorkerRef.current = newRawWorker;
      workerRef.current = wrap<any>(newRawWorker);

      await workerRef.current.onUpdateAvailable(proxy(() => setUpdateAvailable(true)));
      const msg = await workerRef.current.initEngine();
      setStatus(msg);
      console.log("Engine initialization complete:", msg);
    } catch (err: any) {
      const errorMsg = err?.message || String(err);
      console.error("Engine initialization error:", err);
      setStatus("Failed to load engine.");
      setError(errorMsg);
    }
  };

  useEffect(() => {
    initWorkerInstance();
    
    return () => {
      rawWorkerRef.current?.terminate();
    };
  }, []);

  const isReady = status.includes("Ready");

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 p-8 font-sans">
      <div className="max-w-5xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="flex justify-between items-center border-b border-slate-700 pb-4">
          <div>
            <h1 className="text-3xl font-bold text-emerald-400">AffineFlow Projects</h1>
            <p className="text-xs text-slate-400 mt-1">Project 01: Native WebAssembly Digit Recognition CNN</p>
          </div>
          <div className="flex items-center space-x-3">
            <span className="relative flex h-3 w-3">
              {isReady && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>}
              <span className={`relative inline-flex rounded-full h-3 w-3 ${isReady ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
            </span>
            <span className="text-sm text-slate-300">{status}</span>
          </div>
        </div>

        {/* Error Banner */}
        {error && (
          <div className="bg-rose-900/30 border border-rose-700 text-rose-200 px-4 py-3 rounded-lg">
            <p className="font-semibold mb-1">Initialization Error:</p>
            <p className="text-sm font-mono">{error}</p>
          </div>
        )}

        {/* Update Banner */}
        {updateAvailable && (
          <div className="bg-blue-600/20 border border-blue-500 text-blue-200 px-4 py-3 rounded-lg flex justify-between items-center">
            <span>A new AffineFlow engine wheel was deployed! Refresh the page to load it.</span>
            <button 
              onClick={() => window.location.reload()}
              className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded text-sm transition-colors"
            >
              Reload Page
            </button>
          </div>
        )}

        {/* Project View */}
        {isReady && workerRef.current ? (
          <DigitClassifier worker={workerRef.current} />
        ) : (
          <div className="bg-slate-800 rounded-xl p-12 text-center text-slate-400 border border-slate-700">
            {error ? "Failed to load engine. Check console for details." : "Loading WebAssembly C++ Engines and Pyodide Runtime..."}
          </div>
        )}

      </div>
    </div>
  );
}

export default App;