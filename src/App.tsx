import { useState, useEffect, useRef } from 'react';
import { wrap, proxy } from 'comlink';
import Worker from './worker?worker';
import DigitClassifier from './projects/digit-classifier/DigitClassifier';

function App() {
  const [status, setStatus] = useState<string>("Initializing Engine...");
  const [updateAvailable, setUpdateAvailable] = useState<boolean>(false);

  const workerRef = useRef<any>(null);
  const rawWorkerRef = useRef<Worker | null>(null);

  const initWorkerInstance = async () => {
    if (rawWorkerRef.current) {
      rawWorkerRef.current.terminate();
    }
    const newRawWorker = new Worker();
    rawWorkerRef.current = newRawWorker;
    workerRef.current = wrap<any>(newRawWorker);

    try {
      await workerRef.current.onUpdateAvailable(proxy(() => setUpdateAvailable(true)));
      const msg = await workerRef.current.initEngine();
      setStatus(msg);
    } catch (err) {
      setStatus("Failed to load engine.");
      console.error(err);
    }
  };

  useEffect(() => {
    initWorkerInstance();
    return () => {
      rawWorkerRef.current?.terminate();
    };
  }, []);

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
              {status.includes("Ready") && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>}
              <span className={`relative inline-flex rounded-full h-3 w-3 ${status.includes("Ready") ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
            </span>
            <span className="text-sm text-slate-300">{status}</span>
          </div>
        </div>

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
        {status.includes("Ready") ? (
          <DigitClassifier worker={workerRef.current} />
        ) : (
          <div className="bg-slate-800 rounded-xl p-12 text-center text-slate-400 border border-slate-700">
            Loading WebAssembly C++ Engines and Pyodide Runtime...
          </div>
        )}

      </div>
    </div>
  );
}

export default App;