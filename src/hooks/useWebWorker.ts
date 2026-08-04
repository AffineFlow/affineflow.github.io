import { useEffect, useState } from 'react';

// Declare global constructor provided by vite-plugin-comlink
declare global {
    var ComlinkWorker: {
        new(scriptURL: URL | string, options?: WorkerOptions): any;
    };
}

export function useWebWorker() {
    const [worker, setWorker] = useState<any>(null);
    const [isReady, setIsReady] = useState(false);
    const [status, setStatus] = useState("Initializing WebAssembly engine...");

    useEffect(() => {
        let active = true;

        async function init() {
            try {
                const workerInstance = new ComlinkWorker(
                    new URL('../worker.ts', import.meta.url),
                    { type: 'module' }
                );

                setStatus("Booting Pyodide and mounting Python packages...");
                await workerInstance.initEngine();

                if (active) {
                    setWorker(() => workerInstance);
                    setIsReady(true);
                }
            } catch (err: any) {
                if (active) {
                    setStatus(`Engine initialization failed: ${err.message}`);
                    console.error("[Worker Init Error]", err);
                }
            }
        }

        init();

        return () => {
            active = false;
        };
    }, []);

    return { worker, isReady, status };
}