import { useRef, useState, useEffect } from 'react';
import { proxy } from 'comlink';
import defaultCodeTemplate from './model.template.py?raw';

interface DigitClassifierProps {
  worker: any;
}

export default function DigitClassifier({ worker }: DigitClassifierProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [prediction, setPrediction] = useState<string | null>(null);
  const [isModelReady, setIsModelReady] = useState(false);
  const [statusText, setStatusText] = useState("Initializing training...");
  const [code, setCode] = useState<string>(defaultCodeTemplate);
  const [compilationError, setCompilationError] = useState<string | null>(null);
  const [trainingProgress, setTrainingProgress] = useState(0);
  const [trainingLoss, setTrainingLoss] = useState<string>("");
  const [epochs, setEpochs] = useState<number>(30);
  
  const hasInitializedRef = useRef(false);

  const compileAndTrain = async (userModelCode: string, targetEpochs: number) => {
    if (!worker) return;
    setIsModelReady(false);
    setCompilationError(null);
    setStatusText("Resetting engine state...");
    setPrediction(null);
    setTrainingProgress(0);
    setTrainingLoss("");

    try {
      // Clear out previous python global variables to prevent WASM pointer mismatch
      await worker.runPython(`
import sys
if 'model' in globals():
    del model
if 'optimizer' in globals():
    del optimizer
if 'criterion' in globals():
    del criterion
`);

      const defineModelCode = `
import numpy as np
import affineflow as af
from sklearn.datasets import load_digits

${userModelCode}
`;

      let logs = "";
      const stdoutProxy = proxy((msg: string) => { 
        logs += msg;
        console.log("[Training]", msg.trim());
      });
      
      setStatusText("Compiling model definition...");
      const defineResult = await worker.runPython(defineModelCode, stdoutProxy);
      
      if (defineResult && defineResult.includes("Error:")) {
        setCompilationError(defineResult);
        setStatusText("Model definition failed.");
        return;
      }

      const checkModelCode = `
try:
    model
    "OK"
except NameError:
    "ERROR: model not defined"
`;
      
      logs = "";
      await worker.runPython(checkModelCode, stdoutProxy);
      
      if (logs.includes("ERROR")) {
        setCompilationError("Model class not instantiated. Make sure you have 'model = UserDigitCNN()' at the end.");
        setStatusText("Training failed. Check class syntax.");
        return;
      }

      setStatusText("Loading dataset...");
      const loadDataCode = `
import numpy as np
from sklearn.datasets import load_digits

digits = load_digits()
X_raw = digits.data.astype(np.float32) / 16.0
y_raw = digits.target.astype(np.int64)

subset_size = len(X_raw)
X_reshaped = np.zeros((subset_size, 1, 32, 32), dtype=np.float32)
for i in range(subset_size):
    img_8x8 = X_raw[i].reshape(8, 8)
    X_reshaped[i, 0, 12:20, 12:20] = img_8x8

Y_onehot = np.eye(10, dtype=np.float32)[y_raw]
print(f"Dataset: {X_reshaped.shape}, Labels: {Y_onehot.shape}")
"OK"
`;

      logs = "";
      await worker.runPython(loadDataCode, stdoutProxy);

      setStatusText("Initializing optimizer and loss function...");
      const initOptCode = `
import affineflow as af

optimizer = af.nn.Adam(learning_rate=0.0005)
optimizer.set_parameters(model.parameters())
criterion = af.nn.SoftmaxCrossEntropyLoss()
print("Optimizer (Adam, lr=0.0005) and SoftmaxCrossEntropy loss initialized")
"OK"
`;

      logs = "";
      await worker.runPython(initOptCode, stdoutProxy);

      setStatusText(`Training model (${targetEpochs} epochs)...`);
      setTrainingProgress(1);
      
      const trainingCode = `
import numpy as np

batch_size = 32
epochs = ${targetEpochs}
total_batches = (subset_size // batch_size) * epochs

for epoch in range(epochs):
    epoch_loss = 0.0
    num_batches = subset_size // batch_size
    
    for b in range(num_batches):
        start_idx = b * batch_size
        end_idx = start_idx + batch_size
        
        bx = af.nn.Tensor(X_reshaped[start_idx:end_idx])
        by = af.nn.Tensor(Y_onehot[start_idx:end_idx])
        
        optimizer.zero_grad()
        preds = model(bx)
        loss = criterion.forward(preds, by)
        loss_val = loss.data if hasattr(loss, 'data') else loss
        epoch_loss += float(loss_val[0]) if hasattr(loss_val, '__len__') else float(loss_val)
        criterion.backward()
        optimizer.step()
    
    avg_loss = epoch_loss / num_batches
    progress = ((epoch + 1) / epochs) * 100
    print(f"Epoch {epoch + 1}/{epochs} - Loss: {avg_loss:.6f} - Progress: {progress:.0f}%")

print("Training complete!")
"OK"
`;

      logs = "";
      const trainingResult = await worker.runPython(trainingCode, stdoutProxy);
      
      const lossMatches = logs.match(/Loss: ([\d.]+)/g);
      if (lossMatches && lossMatches.length > 0) {
        const lastLoss = lossMatches[lossMatches.length - 1];
        setTrainingLoss(lastLoss);
      }
      
      const progressMatch = logs.match(/Progress: (\d+)/);
      if (progressMatch) {
        setTrainingProgress(parseInt(progressMatch[1]));
      }
      
      if (trainingResult && trainingResult.includes("Error:")) {
        setCompilationError(trainingResult);
        setStatusText("Training failed. Check model implementation.");
      } else {
        setIsModelReady(true);
        setStatusText("✓ Model trained! Draw a digit below.");
        setTrainingProgress(100);
      }
    } catch (err: any) {
      console.error("Training error:", err);
      setCompilationError(err.message || String(err));
      setStatusText("Error during training.");
    }
  };

  useEffect(() => {
    if (worker && !hasInitializedRef.current) {
      hasInitializedRef.current = true;
      compileAndTrain(defaultCodeTemplate, epochs);
    }
  }, [worker]);

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    setIsDrawing(true);
    draw(e);
  };

  const stopDrawing = () => {
    setIsDrawing(false);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.beginPath();
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    let x = 0;
    let y = 0;

    if ('clientX' in e) {
      x = e.clientX - rect.left;
      y = e.clientY - rect.top;
    } else if (e.touches && e.touches[0]) {
      x = e.touches[0].clientX - rect.left;
      y = e.touches[0].clientY - rect.top;
    }

    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'white';

    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = 'black';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    setPrediction(null);
  };

  useEffect(() => {
    clearCanvas();
  }, []);

  const handlePredict = async () => {
    if (!isModelReady) {
      alert("Model is still training. Please wait.");
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    setStatusText("Running inference...");

    try {
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imgData.data;

      let minX = canvas.width, minY = canvas.height, maxX = 0, maxY = 0;
      let hasContent = false;

      for (let y = 0; y < canvas.height; y++) {
        for (let x = 0; x < canvas.width; x++) {
          const idx = (y * canvas.width + x) * 4;
          if (data[idx] > 30) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
            hasContent = true;
          }
        }
      }

      const smallCanvas = document.createElement('canvas');
      smallCanvas.width = 8;
      smallCanvas.height = 8;
      const smallCtx = smallCanvas.getContext('2d', { willReadFrequently: true });
      if (!smallCtx) return;

      smallCtx.fillStyle = 'black';
      smallCtx.fillRect(0, 0, 8, 8);

      if (hasContent) {
        const boundWidth = maxX - minX + 1;
        const boundHeight = maxY - minY + 1;
        smallCtx.drawImage(canvas, minX, minY, boundWidth, boundHeight, 0, 0, 8, 8);
      }

      const smallImgData = smallCtx.getImageData(0, 0, 8, 8);
      const pixels8x8 = new Float32Array(64);
      for (let i = 0; i < 64; i++) {
        pixels8x8[i] = (smallImgData.data[i * 4] / 255.0) * 16.0;
      }

      const pixelListStr = Array.from(pixels8x8).join(',');
      const pythonCode = `
import numpy as np

raw_8x8 = np.array([${pixelListStr}], dtype=np.float32)
X_reshaped = np.zeros((1, 1, 32, 32), dtype=np.float32)
X_reshaped[0, 0, 12:20, 12:20] = raw_8x8.reshape(8, 8)

tensor_in = af.nn.Tensor(X_reshaped)
logits = model(tensor_in)
pred_class = int(np.argmax(logits.data, axis=1)[0])
print(f"Predicted digit: {pred_class}")
pred_class
`;

      let logs = "";
      const stdoutProxy = proxy((msg: string) => { logs += msg; });
      
      await worker.runPython(pythonCode, stdoutProxy);
      const lines = logs.trim().split('\n');
      const lastLine = lines[lines.length - 1];
      
      setPrediction(lastLine ? lastLine.trim() : "0");
      setStatusText("Ready! Draw another digit.");
    } catch (err: any) {
      console.error("Prediction error:", err);
      setStatusText("Prediction failed. Check console.");
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="bg-slate-800 rounded-xl shadow-xl overflow-hidden border border-slate-700 flex flex-col">
        <div className="bg-slate-950 px-4 py-3 text-xs text-slate-400 border-b border-slate-700 flex justify-between items-center">
          <span className="font-mono text-emerald-400">projects/digit-classifier/model.template.py</span>
          <div className="flex items-center space-x-2">
            <label className="text-slate-300 font-medium">Epochs:</label>
            <input 
              type="number" 
              min="1" 
              max="100" 
              value={epochs} 
              onChange={(e) => setEpochs(Math.max(1, parseInt(e.target.value) || 1))}
              className="w-14 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white text-center font-mono focus:outline-none focus:border-emerald-500"
            />
            <button
              onClick={() => compileAndTrain(code, epochs)}
              disabled={!isModelReady && statusText.includes("Training")}
              className="bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 text-white px-3 py-1.5 rounded-md text-xs font-semibold transition-colors shadow-sm ml-2"
            >
              Apply & Train
            </button>
          </div>
        </div>
        
        <textarea
          value={code}
          onChange={(e) => setCode(e.target.value)}
          className="w-full h-[280px] bg-slate-900 text-emerald-300 font-mono p-4 focus:outline-none resize-none text-xs leading-relaxed"
          spellCheck="false"
        />

        {trainingLoss && (
          <div className="bg-slate-700/50 border-t border-slate-700 px-4 py-2 text-xs text-slate-300">
            Final Loss: <span className="text-emerald-400 font-mono">{trainingLoss}</span>
          </div>
        )}

        {compilationError && (
          <div className="bg-rose-950/80 border-t border-rose-800 p-3 text-rose-200 text-xs font-mono whitespace-pre-wrap max-h-24 overflow-y-auto">
            {compilationError}
          </div>
        )}
      </div>

      <div className="bg-slate-800 rounded-xl shadow-xl overflow-hidden border border-slate-700 p-6 flex flex-col justify-between space-y-6">
        <div className="border-b border-slate-700 pb-3">
          <div className="flex justify-between items-center mb-2">
            <h2 className="text-xl font-bold text-emerald-400">Interactive Canvas</h2>
            <span className="text-xs text-slate-300 font-medium">{statusText}</span>
          </div>
          
          {trainingProgress > 0 && trainingProgress < 100 && (
            <div className="w-full bg-slate-700 rounded-full h-1.5 mt-2">
              <div 
                className="bg-emerald-500 h-1.5 rounded-full transition-all duration-300"
                style={{ width: `${trainingProgress}%` }}
              />
            </div>
          )}
        </div>

        <div className="flex flex-col items-center space-y-4">
          <div className="border-4 border-slate-700 rounded-lg overflow-hidden bg-black cursor-crosshair shadow-md">
            <canvas
              ref={canvasRef}
              width={180}
              height={180}
              onMouseDown={startDrawing}
              onMouseUp={stopDrawing}
              onMouseMove={draw}
              onTouchStart={startDrawing}
              onTouchEnd={stopDrawing}
              onTouchMove={draw}
            />
          </div>
          <div className="flex space-x-3">
            <button
              onClick={clearCanvas}
              className="bg-slate-700 hover:bg-slate-600 text-slate-200 px-4 py-2 rounded-lg text-sm font-medium transition-colors"
            >
              Clear Canvas
            </button>
            <button
              onClick={handlePredict}
              disabled={!isModelReady}
              className="bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 disabled:text-slate-500 text-white px-6 py-2 rounded-lg text-sm font-semibold transition-colors shadow-md"
            >
              Predict Digit
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between bg-slate-900 border border-slate-700 rounded-xl px-6 py-4">
          <span className="text-xs uppercase tracking-wider text-slate-400">Prediction Result</span>
          <div className="text-4xl font-extrabold text-emerald-400">
            {prediction !== null ? prediction : '—'}
          </div>
        </div>
      </div>
    </div>
  );
}