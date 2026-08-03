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

  const compileAndTrain = async (userModelCode: string) => {
    if (!worker) return;
    setIsModelReady(false);
    setCompilationError(null);
    setStatusText("Training model on actual digit dataset...");
    setPrediction(null);

    try {
      const hiddenTrainingScript = `
import numpy as np
import affineflow as af
from sklearn.datasets import load_digits

${userModelCode}

# Load built-in scikit-learn digit dataset natively (guaranteed available offline)
digits = load_digits()
X_raw = digits.data.astype(np.float32) / 16.0
y_raw = digits.target.astype(np.int64)

subset_size = len(X_raw)
X_reshaped = np.zeros((subset_size, 1, 32, 32), dtype=np.float32)
for i in range(subset_size):
    img_8x8 = X_raw[i].reshape(8, 8)
    # Upscale and pad 8x8 digits into the 32x32 input canvas
    X_reshaped[i, 0, 12:20, 12:20] = img_8x8

Y_onehot = np.eye(10, dtype=np.float32)[y_raw]

optimizer = af.nn.Adam(learning_rate=0.001)
optimizer.set_parameters(model.parameters())
criterion = af.nn.SoftmaxCrossEntropyLoss()

batch_size = 32
epochs = 5

for epoch in range(epochs):
    num_batches = subset_size // batch_size
    for b in range(num_batches):
        start_idx = b * batch_size
        end_idx = start_idx + batch_size
        
        bx = af.nn.Tensor(X_reshaped[start_idx:end_idx])
        by = af.nn.Tensor(Y_onehot[start_idx:end_idx])
        
        optimizer.zero_grad()
        preds = model(bx)
        loss = criterion.forward(preds, by)
        criterion.backward()
        optimizer.step()
`;

      const res = await worker.runPython(hiddenTrainingScript, proxy(() => {}));
      if (res && res.includes("Error:")) {
        setCompilationError(res);
        setStatusText("Training failed. Check class syntax.");
      } else {
        setIsModelReady(true);
        setStatusText("Model trained! Draw a digit below.");
      }
    } catch (err: any) {
      setCompilationError(err.message);
      setStatusText("Error compiling training loop.");
    }
  };

  useEffect(() => {
    if (worker) {
      compileAndTrain(defaultCodeTemplate);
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

    ctx.lineWidth = 20;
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
    const canvas = canvasRef.current;
    if (!canvas) return;

    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = 32;
    tempCanvas.height = 32;
    const tempCtx = tempCanvas.getContext('2d');
    if (!tempCtx) return;

    tempCtx.fillStyle = 'black';
    tempCtx.fillRect(0, 0, 32, 32);
    tempCtx.drawImage(canvas, 2, 2, 28, 28);
    const imgData = tempCtx.getImageData(0, 0, 32, 32);
    
    const pixels = new Float32Array(32 * 32);
    for (let i = 0; i < imgData.data.length / 4; i++) {
      pixels[i] = imgData.data[i * 4] / 255.0; 
    }

    const pixelListStr = Array.from(pixels).join(',');
    const pythonCode = `
import numpy as np
import affineflow as af

arr = np.array([${pixelListStr}], dtype=np.float32).reshape(1, 1, 32, 32)
tensor_in = af.nn.Tensor(arr)
logits = model.predict(tensor_in)
pred_class = int(np.argmax(logits.data, axis=1)[0])
pred_class
`;

    setStatusText("Running C++ inference...");
    let logs = "";
    const stdoutProxy = proxy((msg: string) => { logs += msg; });
    
    await worker.runPython(pythonCode, stdoutProxy);
    const lines = logs.trim().split('\n');
    const lastLine = lines[lines.length - 1];
    
    setPrediction(lastLine ? lastLine.trim() : "0");
    setStatusText("Ready! Draw another digit.");
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="bg-slate-800 rounded-xl shadow-xl overflow-hidden border border-slate-700 flex flex-col">
        <div className="bg-slate-950 px-4 py-3 text-xs text-slate-400 border-b border-slate-700 flex justify-between items-center">
          <span className="font-mono text-emerald-400">projects/digit-classifier/model.template.py</span>
          <button
            onClick={() => compileAndTrain(code)}
            disabled={!isModelReady && statusText.includes("Training")}
            className="bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 text-white px-3 py-1.5 rounded-md text-xs font-semibold transition-colors shadow-sm"
          >
            Apply & Train
          </button>
        </div>
        
        <textarea
          value={code}
          onChange={(e) => setCode(e.target.value)}
          className="w-full h-[320px] bg-slate-900 text-emerald-300 font-mono p-4 focus:outline-none resize-none text-xs leading-relaxed"
          spellCheck="false"
        />

        {compilationError && (
          <div className="bg-rose-950/80 border-t border-rose-800 p-3 text-rose-200 text-xs font-mono whitespace-pre-wrap max-h-32 overflow-y-auto">
            {compilationError}
          </div>
        )}
      </div>

      <div className="bg-slate-800 rounded-xl shadow-xl overflow-hidden border border-slate-700 p-6 flex flex-col justify-between space-y-6">
        <div className="border-b border-slate-700 pb-3 flex justify-between items-center">
          <h2 className="text-xl font-bold text-emerald-400">Interactive Canvas</h2>
          <span className="text-xs text-slate-300 font-medium">{statusText}</span>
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