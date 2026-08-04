import { useRef, useState } from 'react';
import { proxy } from 'comlink';
import { Link } from 'react-router-dom';
import defaultCodeTemplate from './model.template.py?raw';

import CodeEditor from '../../../components/ui/CodeEditor';
import TerminalOutput from '../../../components/ui/TerminalOutput';
import DataDisplay from '../../../components/ui/DataDisplay';
import InteractiveCanvas from '../../../components/canvas/InteractiveCanvas';

interface DigitClassifierPageProps {
  worker: any;
}

export default function DigitClassifierPage({ worker }: DigitClassifierPageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [code, setCode] = useState<string>(defaultCodeTemplate);
  const [prediction, setPrediction] = useState<string | null>(null);

  const [isModelReady, setIsModelReady] = useState(false);
  const [isWorking, setIsWorking] = useState(false);
  const [statusText, setStatusText] = useState("Ready. Click 'Apply & Train' to start.");
  const [trainingProgress, setTrainingProgress] = useState(0);

  const [compilationError, setCompilationError] = useState<string | null>(null);
  const [trainingLoss, setTrainingLoss] = useState<string>('');
  const [epochs, setEpochs] = useState<number>(15);

  const isError = (res: any) =>
    typeof res === 'string' &&
    (res.includes('Error:') || res.includes('Traceback') || res.includes('NameError'));

  const compileAndTrain = async () => {
    if (!worker) {
      console.error('[DigitClassifier]: Worker instance not available');
      return;
    }

    setIsWorking(true);
    setIsModelReady(false);
    setCompilationError(null);
    setPrediction(null);
    setTrainingProgress(0);
    setTrainingLoss('');

    try {
      console.log('[Train]: Cleaning global Python scope...');
      await worker.runPython(`
import sys
if 'model' in globals(): del model
if 'optimizer' in globals(): del optimizer
if 'criterion' in globals(): del criterion
`);

      const defineModelCode = `
import numpy as np
import affineflow as af
${code}
"SUCCESS"
`;

      const stdoutProxy = proxy((msg: string) => {
        try {
          if (!msg || typeof msg !== 'string') return;
          console.log('[Pyodide Stdout]:', msg.trim());

          const progressMatch = msg.match(/Progress:\s*(\d+)/);
          if (progressMatch && progressMatch[1]) {
            const val = parseInt(progressMatch[1], 10);
            if (!isNaN(val)) {
              console.log('[Progress Parsed]:', val);
              setTrainingProgress(Math.min(100, Math.max(0, val)));
            }
          }

          const lossMatch = msg.match(/Loss:\s*([\d.]+)/);
          if (lossMatch && lossMatch[1]) {
            console.log('[Loss Parsed]:', lossMatch[1].trim());
            setTrainingLoss(lossMatch[1].trim());
          }
        } catch (err) {
          console.error('[stdoutProxy Handler Error]:', err);
        }
      });

      console.log('[Train Step 1]: Compiling model definition...');
      setStatusText('Compiling model definition...');
      const defineResult = await worker.runPython(defineModelCode, stdoutProxy);
      console.log('[Train Step 1 Result]:', defineResult);
      if (defineResult !== 'SUCCESS' || isError(defineResult)) {
        throw new Error(`Model definition failed:\n${defineResult}`);
      }

      console.log('[Train Step 2]: Checking model instantiation...');
      const checkResult = await worker.runPython(
        `
if 'model' not in globals():
    raise NameError("Model class not instantiated. Did you forget 'model = UserDigitCNN()'?")
"SUCCESS"
`,
        stdoutProxy
      );
      console.log('[Train Step 2 Result]:', checkResult);
      if (checkResult !== 'SUCCESS' || isError(checkResult)) {
        throw new Error("Model class not instantiated. Did you forget 'model = UserDigitCNN()'?");
      }

      console.log('[Train Step 3]: Loading MNIST dataset...');
      setStatusText('Loading local MNIST dataset...');
      const loadDataCode = `
import numpy as np
import __main__, io, js
from pyodide.http import pyfetch

url = f"{js.location.origin}/mnist.npz"
response = await pyfetch(url)
if response.status != 200:
    raise Exception(f"Failed to fetch mnist.npz from {url} (HTTP status: {response.status}). Please verify mnist.npz is in the public folder and accessible.")

data = await response.bytes()

try:
    with np.load(io.BytesIO(data), allow_pickle=True) as f:
        x_train, y_train = f['x_train'], f['y_train']
except Exception as e:
    raise Exception(f"Failed to parse mnist.npz: {str(e)}. The file may be corrupted or not a valid numpy .npz archive.")

np.random.seed(42)
indices = np.random.permutation(len(x_train))[:2500]
X_raw = x_train[indices].astype(np.float32) / 255.0
y_raw = y_train[indices].astype(np.int64)

sz = len(X_raw)
X_res = np.zeros((sz, 1, 32, 32), dtype=np.float32)
for i in range(sz): X_res[i, 0, 2:30, 2:30] = X_raw[i]

__main__.subset_size = sz
__main__.X_reshaped = X_res
__main__.Y_onehot = np.eye(10, dtype=np.float32)[y_raw]
"SUCCESS"
`;
      const loadDataResult = await worker.runPython(loadDataCode, stdoutProxy);
      console.log('[Train Step 3 Result]:', loadDataResult);
      if (loadDataResult !== 'SUCCESS') throw new Error(`Dataset loading failed:\n${loadDataResult}`);

      console.log('[Train Step 4]: Initializing optimizer and criterion...');
      setStatusText('Initializing optimizer...');
      const initResult = await worker.runPython(
        `
import affineflow as af
optimizer = af.nn.Adam(learning_rate=0.0005)
optimizer.set_parameters(model.parameters())
criterion = af.nn.SoftmaxCrossEntropyLoss()
"SUCCESS"
`,
        stdoutProxy
      );
      console.log('[Train Step 4 Result]:', initResult);
      if (initResult !== 'SUCCESS') throw new Error('Failed to initialize optimizer.');

      console.log(`[Train Step 5]: Starting training loop (${epochs} epochs)...`);
      setStatusText(`Training model (${epochs} epochs)...`);
      setTrainingProgress(1);

      const trainingCode = `
batch_size, epochs = 32, ${epochs}
for epoch in range(epochs):
    epoch_loss = 0.0
    num_batches = subset_size // batch_size
    
    for b in range(num_batches):
        start_idx = b * batch_size
        end_idx = start_idx + batch_size
        bx, by = af.nn.Tensor(X_reshaped[start_idx:end_idx]), af.nn.Tensor(Y_onehot[start_idx:end_idx])
        
        optimizer.zero_grad()
        preds = model(bx)
        loss = criterion.forward(preds, by)
        loss_val = loss.data if hasattr(loss, 'data') else loss
        epoch_loss += float(loss_val[0]) if hasattr(loss_val, '__len__') else float(loss_val)
        criterion.backward()
        optimizer.step()
    
    print(f"Epoch {epoch + 1}/{epochs} - Loss: {epoch_loss / num_batches:.6f} - Progress: {((epoch + 1) / epochs) * 100:.0f}%")
"SUCCESS"
`;
      const trainingResult = await worker.runPython(trainingCode, stdoutProxy);
      console.log('[Train Step 5 Result]:', trainingResult);
      if (trainingResult !== 'SUCCESS') throw new Error(`Training loop failed:\n${trainingResult}`);

      setIsModelReady(true);
      setStatusText('Model trained! Draw a digit below.');
      setTrainingProgress(100);
      console.log('[Train]: Completed successfully!');
    } catch (err: any) {
      console.error('[Train Error]:', err);
      setCompilationError(err.message || 'An unknown error occurred.');
      setStatusText('Execution halted due to an error.');
      setIsModelReady(false);
    } finally {
      setIsWorking(false);
    }
  };

  const handlePredict = async () => {
    if (!isModelReady || !canvasRef.current) return;
    setIsWorking(true);
    setStatusText('Running inference...');

    try {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;

      const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
      let minX = canvas.width,
        minY = canvas.height,
        maxX = 0,
        maxY = 0;
      let hasContent = false;

      for (let y = 0; y < canvas.height; y++) {
        for (let x = 0; x < canvas.width; x++) {
          if (data[(y * canvas.width + x) * 4] > 30) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
            hasContent = true;
          }
        }
      }

      const smallCanvas = document.createElement('canvas');
      smallCanvas.width = 28;
      smallCanvas.height = 28;
      const smallCtx = smallCanvas.getContext('2d', { willReadFrequently: true });
      if (!smallCtx) return;
      smallCtx.fillStyle = 'black';
      smallCtx.fillRect(0, 0, 28, 28);

      if (hasContent) {
        const bw = maxX - minX + 1,
          bh = maxY - minY + 1;
        const scale = 20 / Math.max(bw, bh);
        const dw = bw * scale,
          dh = bh * scale;
        smallCtx.drawImage(canvas, minX, minY, bw, bh, (28 - dw) / 2, (28 - dh) / 2, dw, dh);
      }

      const smallImgData = smallCtx.getImageData(0, 0, 28, 28);
      const pixels28x28 = new Float32Array(784);
      for (let i = 0; i < 784; i++) pixels28x28[i] = smallImgData.data[i * 4] / 255.0;

      const pythonCode = `
import numpy as np, affineflow as af
X_res = np.zeros((1, 1, 32, 32), dtype=np.float32)
X_res[0, 0, 2:30, 2:30] = np.array([${Array.from(pixels28x28).join(',')}], dtype=np.float32).reshape(28, 28)
int(np.argmax(model(af.nn.Tensor(X_res)).data, axis=1)[0])
`;

      const stdoutProxy = proxy((_msg: string) => {});
      const result = await worker.runPython(pythonCode, stdoutProxy);

      if (isError(result)) {
        throw new Error(result);
      }

      setPrediction(String(result));
      setStatusText('Ready! Draw another digit.');
    } catch (err: any) {
      console.error('[Prediction Error]:', err);
      setStatusText('Prediction failed.');
    } finally {
      setIsWorking(false);
    }
  };

  const resetCode = () => {
    setCode(defaultCodeTemplate);
  };

  const codeActions = (
    <div className="flex items-center space-x-2">
      <label className="text-slate-500 dark:text-slate-400 font-mono text-[11px]">Epochs:</label>
      <input
        type="number"
        min="1"
        max="100"
        value={epochs}
        onChange={(e) => setEpochs(Math.max(1, parseInt(e.target.value) || 1))}
        className="w-12 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-1.5 py-0.5 text-slate-900 dark:text-white text-center font-mono focus:outline-none focus:border-primary-500 text-xs"
      />
      <button
        onClick={compileAndTrain}
        disabled={isWorking}
        className="inline-flex items-center space-x-1.5 bg-gradient-to-r from-primary-600 to-secondary-600 hover:from-primary-500 hover:to-secondary-500 disabled:from-slate-700 disabled:to-slate-700 text-white px-3.5 py-1 rounded-lg text-xs font-bold uppercase tracking-wider transition-all shadow-sm active:scale-95 disabled:cursor-not-allowed"
      >
        {isWorking && !isModelReady ? (
          <>
            <svg className="animate-spin w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <span>Training...</span>
          </>
        ) : (
          <>
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>Apply &amp; Train</span>
          </>
        )}
      </button>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <nav className="flex items-center space-x-2 text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
            <Link to="/" className="hover:text-primary-500 transition-colors">
              Home
            </Link>
            <span>/</span>
            <span>Projects</span>
            <span>/</span>
            <span className="text-slate-900 dark:text-white font-semibold">Digit Classifier</span>
          </nav>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            CNN Digit Classifier
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
            Custom Convolutional Neural Network trained locally on MNIST via Pyodide.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300">
            <span className="font-semibold text-slate-500 dark:text-slate-400">Dataset:</span>
            <span className="font-mono text-primary-600 dark:text-primary-400">2,500 MNIST Samples</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 flex flex-col space-y-4">
          <CodeEditor
            title="projects/digit-classifier/model.template.py"
            code={code}
            onChange={setCode}
            actions={codeActions}
            onReset={resetCode}
          />
          <TerminalOutput error={compilationError} loss={trainingLoss} />
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between space-y-6 transition-colors duration-300">
          <div className="border-b border-slate-200 dark:border-slate-800 pb-4 space-y-3">
            <div className="flex justify-between items-center">
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>Interactive Canvas</span>
              </h2>
              <span
                className={`text-[11px] font-semibold px-2.5 py-1 rounded-full transition-colors ${
                  isWorking
                    ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                    : isModelReady
                    ? 'bg-primary-500/10 text-primary-600 dark:text-primary-400 border border-primary-500/20'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                {statusText}
              </span>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
                <span>Training Progress</span>
                <span>{trainingProgress}%</span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-950 rounded-full h-2.5 overflow-hidden shadow-inner border border-slate-200 dark:border-slate-800">
                <div
                  className="bg-gradient-to-r from-primary-500 to-secondary-400 h-full transition-all duration-300 ease-out rounded-full"
                  style={{ width: `${trainingProgress}%` }}
                />
              </div>
            </div>
          </div>

          <div className="flex-grow flex flex-col items-center justify-center space-y-4 py-2">
            <InteractiveCanvas canvasRef={canvasRef} onClear={() => setPrediction(null)} />

            <button
              onClick={handlePredict}
              disabled={!isModelReady || isWorking}
              className="w-full max-w-[200px] bg-gradient-to-r from-primary-600 to-secondary-600 hover:from-primary-500 hover:to-secondary-500 disabled:from-slate-300 disabled:to-slate-300 dark:disabled:from-slate-800 dark:disabled:to-slate-800 disabled:text-slate-500 text-white px-6 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all shadow-md active:scale-95 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
            >
              {isWorking && isModelReady ? (
                <>
                  <svg className="animate-spin w-4 h-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span>Classifying...</span>
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                  <span>Predict Digit</span>
                </>
              )}
            </button>
          </div>

          <DataDisplay label="Model Prediction" value={prediction} />
        </div>
      </div>
    </div>
  );
}