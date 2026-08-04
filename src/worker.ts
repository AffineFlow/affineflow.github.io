import { loadPyodide } from 'pyodide';

let pyodide: any;
let currentManifest: string[] = [];
let updateCallback: (() => void) | null = null;
let isInitialized = false;
let initPromise: Promise<void> | null = null;

export async function initEngine(): Promise<void> {
    if (isInitialized) return;

    if (!initPromise) {
        initPromise = (async () => {
            console.log("Starting engine initialization...");

            pyodide = await loadPyodide({
                indexURL: "https://cdn.jsdelivr.net/pyodide/v314.0.3/full/"
            });

            console.log("Pyodide loaded, loading micropip...");
            await pyodide.loadPackage("micropip");
            const micropip = pyodide.pyimport("micropip");

            console.log("Installing numpy and scikit-learn...");
            await micropip.install("numpy");
            await micropip.install("scikit-learn");

            const origin = self.location.origin;
            console.log("Fetching manifest from:", `${origin}/wheels/manifest.txt`);

            const manifestResponse = await fetch(`${origin}/wheels/manifest.txt?t=${Date.now()}`);
            if (!manifestResponse.ok) {
                throw new Error(`Failed to fetch manifest: ${manifestResponse.status}`);
            }

            const manifestText = await manifestResponse.text();
            currentManifest = manifestText.split('\n').filter((name: string) => name.trim() !== '');

            // Install engine wheels
            const engineWheels = currentManifest.filter(w => w.includes('engine_core') || w.includes('_core'));
            for (const wheel of engineWheels) {
                const wheelUrl = `${origin}/wheels/${wheel.trim()}`;
                await micropip.install(wheelUrl, { deps: false });
            }

            // Install affineflow wrapper
            const wrapperWheel = currentManifest.find(w => (w.includes('affineflow') || w.includes('AffineFlow')) && !w.includes('_core'));
            if (wrapperWheel) {
                const wheelUrl = `${origin}/wheels/${wrapperWheel.trim()}`;
                await micropip.install(wheelUrl, { deps: false });
            } else {
                throw new Error("AffineFlow wrapper wheel not found in manifest");
            }

            await pyodide.runPythonAsync(`import affineflow as af`);
            setInterval(checkForUpdates, 300000);
            isInitialized = true;
        })();
    }

    return initPromise;
}

export function onUpdateAvailable(callback: () => void) {
    updateCallback = callback;
}

export async function checkForUpdates() {
    try {
        const origin = self.location.origin;
        const res = await fetch(`${origin}/wheels/manifest.txt?t=${Date.now()}`);
        const newText = await res.text();
        const newManifest = newText.split('\n').filter((name: string) => name.trim() !== '');
        const hasChanged = JSON.stringify(currentManifest) !== JSON.stringify(newManifest);

        if (hasChanged && updateCallback) {
            updateCallback();
        }
    } catch (e) {
        console.error("Failed to check for updates", e);
    }
}

export async function runPython(code: string, onStdout?: (msg: string) => void) {
    if (!pyodide) throw new Error("Engine not initialized.");

    pyodide.setStdout({
        batched: (msg: string) => {
            if (onStdout) {
                onStdout(msg + "\n");
            }
        }
    });

    try {
        const res = await pyodide.runPythonAsync(code);
        return res !== undefined ? res : "Execution completed successfully.";
    } catch (err: any) {
        console.error("Python execution error:", err);
        return `Error: \n${err.message}`;
    }
}

export function setGlobalVariable(name: string, value: any) {
    if (!pyodide) throw new Error("Engine not initialized.");
    pyodide.globals.set(name, value);
}