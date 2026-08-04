import React, { useState, useEffect } from 'react';
import type { RefObject } from 'react';

interface InteractiveCanvasProps {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  onClear: () => void;
}

export default function InteractiveCanvas({ canvasRef, onClear }: InteractiveCanvasProps) {
  const [isDrawing, setIsDrawing] = useState(false);

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = 'black';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    onClear();
  };

  useEffect(() => {
    clearCanvas();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    setIsDrawing(true);
    draw(e);
  };

  const stopDrawing = () => {
    setIsDrawing(false);
    const canvas = canvasRef.current;
    if (canvas) canvas.getContext('2d')?.beginPath();
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const rect = canvas.getBoundingClientRect();
    let x = 0, y = 0;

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

  return (
    <div className="flex flex-col items-center space-y-5">
      <div className="border-4 border-slate-700 rounded-xl overflow-hidden bg-black cursor-crosshair shadow-2xl transition-transform hover:scale-[1.02] duration-300">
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
      <button
        onClick={clearCanvas}
        className="text-slate-400 hover:text-white text-xs font-medium uppercase tracking-wider transition-colors px-4 py-2 hover:bg-slate-700 rounded-lg"
      >
        Clear Canvas
      </button>
    </div>
  );
}