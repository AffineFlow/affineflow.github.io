import { expose } from 'comlink';
import { loadPyodide } from 'pyodide';

let pyodide: any;
let currentManifest: string[] = [];
let updateCallback: (() => void) | null = null;
let initPromise: Promise<string> | null = null;

const api = {
    async initEngine() {
        if (initPromise) return initPromise;

        initPromise = (async () => {
            pyodide = await loadPyodide({
                indexURL: "https://cdn.jsdelivr.net/pyodide/v314.0.3/full/"
            });

            await pyodide.loadPackage("micropip");
            const micropip = pyodide.pyimport("micropip");

            await micropip.install("numpy");
            await micropip.install("scikit-learn");

            const origin = self.location.origin;
            const manifestResponse = await fetch(`${origin}/wheels/manifest.txt?t=${Date.now()}`);
            const manifestText = await manifestResponse.text();
            currentManifest = manifestText.split('\n').filter((name: string) => name.trim() !== '');

            const engineWheels = currentManifest.filter(w => w.includes('engine_core'));
            for (const wheel of engineWheels) {
                await micropip.install(`${origin}/wheels/${wheel.trim()}`);
            }

            const wrapperWheel = currentManifest.find(w => w.includes('AffineFlow') || w.includes('affineflow'));
            if (wrapperWheel) {
                await micropip.install(`${origin}/wheels/${wrapperWheel.trim()}`, { deps: false });
            }

            await pyodide.runPythonAsync(`import affineflow as af`);
            setInterval(api.checkForUpdates, 300000);

            return "AffineFlow Native WASM Engine Ready!";
        })();

        return initPromise;
    },

    onUpdateAvailable(callback: () => void) {
        updateCallback = callback;
    },

    async checkForUpdates() {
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
    },

    async runPython(code: string, onStdout: (msg: string) => void) {
        if (!pyodide) throw new Error("Engine not initialized.");

        pyodide.setStdout({
            batched: (msg: string) => {
                onStdout(msg + "\n");
            }
        });

        try {
            await pyodide.runPythonAsync(code);
            return "Execution completed successfully.";
        } catch (err: any) {
            return `Error: \n${err.message}`;
        }
    },

    setGlobalVariable(name: string, value: any) {
        if (!pyodide) throw new Error("Engine not initialized.");
        pyodide.globals.set(name, value);
    }
};

expose(api);