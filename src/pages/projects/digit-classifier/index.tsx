import { useRef, useState } from 'react';
import { proxy } from 'comlink';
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
  const [trainingLoss, setTrainingLoss] = useState<string>("");
  const [epochs, setEpochs] = useState<number>(15);

  const isError = (res: any) => typeof res === 'string' && (res.includes("Error:") || res.includes("Traceback") || res.includes("NameError"));

  const compileAndTrain = async () => {
    if (!worker) return;
    
    setIsWorking(true);
    setIsModelReady(false);
    setCompilationError(null);
    setPrediction(null);
    setTrainingProgress(0);
    setTrainingLoss("");

    try {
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
        const progressMatch = msg.match(/Progress: (\d+)/);
        if (progressMatch) setTrainingProgress(parseInt(progressMatch[1], 10));
        
        const lossMatch = msg.match(/Loss: ([\d.]+)/);
        if (lossMatch) setTrainingLoss(lossMatch[1]);
      });

      setStatusText("Compiling model definition...");
      const defineResult = await worker.runPython(defineModelCode, stdoutProxy);
      if (defineResult !== "SUCCESS" || isError(defineResult)) {
        throw new Error(`Model definition failed:\n${defineResult}`);
      }

      const checkResult = await worker.runPython(`
if 'model' not in globals():
    raise NameError("Model class not instantiated. Did you forget 'model = UserDigitCNN()'?")
"SUCCESS"
`, stdoutProxy);
      if (checkResult !== "SUCCESS" || isError(checkResult)) {
        throw new Error("Model class not instantiated. Did you forget 'model = UserDigitCNN()'?");
      }

      setStatusText("Loading local MNIST dataset...");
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
      if (loadDataResult !== "SUCCESS") throw new Error(`Dataset loading failed:\n${loadDataResult}`);

      setStatusText("Initializing optimizer...");
      const initResult = await worker.runPython(`
import affineflow as af
optimizer = af.nn.Adam(learning_rate=0.0005)
optimizer.set_parameters(model.parameters())
criterion = af.nn.SoftmaxCrossEntropyLoss()
"SUCCESS"
`, stdoutProxy);
      if (initResult !== "SUCCESS") throw new Error("Failed to initialize optimizer.");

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
      if (trainingResult !== "SUCCESS") throw new Error(`Training loop failed:\n${trainingResult}`);

      setIsModelReady(true);
      setStatusText("Model trained! Draw a digit below.");
      setTrainingProgress(100);
      
    } catch (err: any) {
      setCompilationError(err.message || "An unknown error occurred.");
      setStatusText("Execution halted due to an error.");
      setIsModelReady(false);
    } finally {
      setIsWorking(false);
    }
  };

  const handlePredict = async () => {
    if (!isModelReady || !canvasRef.current) return;
    setIsWorking(true);
    setStatusText("Running inference...");

    try {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      
      const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
      let minX = canvas.width, minY = canvas.height, maxX = 0, maxY = 0;
      let hasContent = false;

      for (let y = 0; y < canvas.height; y++) {
        for (let x = 0; x < canvas.width; x++) {
          if (data[(y * canvas.width + x) * 4] > 30) {
            if (x < minX) minX = x; if (x > maxX) maxX = x;
            if (y < minY) minY = y; if (y > maxY) maxY = y;
            hasContent = true;
          }
        }
      }

      const smallCanvas = document.createElement('canvas');
      smallCanvas.width = 28; smallCanvas.height = 28;
      const smallCtx = smallCanvas.getContext('2d', { willReadFrequently: true });
      if (!smallCtx) return;
      smallCtx.fillStyle = 'black'; smallCtx.fillRect(0, 0, 28, 28);

      if (hasContent) {
        const bw = maxX - minX + 1, bh = maxY - minY + 1;
        const scale = 20 / Math.max(bw, bh); 
        const dw = bw * scale, dh = bh * scale;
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
      setStatusText("Ready! Draw another digit.");
    } catch (err: any) {
      console.error("[Prediction Error]:", err);
      setStatusText("Prediction failed.");
    } finally {
      setIsWorking(false);
    }
  };

  const codeActions = (
    <>
      <label className="text-slate-300 font-medium">Epochs:</label>
      <input 
        type="number" min="1" max="100" value={epochs} 
        onChange={(e) => setEpochs(Math.max(1, parseInt(e.target.value) || 1))}
        className="w-14 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white text-center font-mono focus:outline-none focus:border-emerald-500"
      />
      <button
        onClick={compileAndTrain}
        disabled={isWorking}
        className="bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 text-white px-4 py-1.5 rounded-md text-xs font-bold uppercase tracking-wide transition-all shadow-sm ml-2"
      >
        {isWorking && !isModelReady ? "Processing..." : "Apply & Train"}
      </button>
    </>
  );

  return (
    <div className="max-w-7xl mx-auto p-6 grid grid-cols-1 xl:grid-cols-2 gap-8 animate-in fade-in duration-500">
      
      {/* Left Column: Code & Terminal */}
      <div className="flex flex-col">
        <CodeEditor 
          title="projects/digit-classifier/model.template.py" 
          code={code} 
          onChange={setCode} 
          actions={codeActions} 
        />
        <TerminalOutput error={compilationError} loss={trainingLoss} />
      </div>

      {/* Right Column: Canvas & Results */}
      <div className="bg-slate-800 rounded-xl shadow-xl border border-slate-700 p-6 flex flex-col justify-between space-y-8">
        
        {/* Header & Progress */}
        <div className="border-b border-slate-700 pb-4">
          <div className="flex justify-between items-center mb-3">
            <h2 className="text-xl font-bold text-emerald-400 tracking-tight">Interactive Playground</h2>
            <span className={`text-xs font-semibold px-3 py-1 rounded-full ${isWorking ? 'bg-amber-500/20 text-amber-400' : 'bg-slate-700 text-slate-300'}`}>
              {statusText}
            </span>
          </div>
          <div className="w-full bg-slate-900 rounded-full h-2 shadow-inner overflow-hidden">
            <div 
              className="bg-emerald-500 h-full transition-all duration-300 ease-out"
              style={{ width: `${trainingProgress}%` }}
            />
          </div>
        </div>

        {/* Canvas Area */}
        <div className="flex-grow flex flex-col items-center justify-center">
          <InteractiveCanvas 
            canvasRef={canvasRef} 
            onClear={() => setPrediction(null)} 
          />
          <button
            onClick={handlePredict}
            disabled={!isModelReady || isWorking}
            className="mt-6 w-full max-w-[180px] bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 disabled:text-slate-500 text-white px-6 py-3 rounded-xl text-sm font-bold uppercase tracking-wide transition-all shadow-lg active:scale-95"
          >
            Predict Digit
          </button>
        </div>

        {/* Result Area */}
        <DataDisplay label="Network Prediction" value={prediction} />
      </div>
    </div>
  );
}