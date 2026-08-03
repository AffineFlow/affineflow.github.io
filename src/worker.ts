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
            console.log("Manifest wheels:", currentManifest);

            // Install engine wheels
            const engineWheels = currentManifest.filter(w => w.includes('engine_core') || w.includes('_core'));
            console.log("Engine wheels to install:", engineWheels);

            for (const wheel of engineWheels) {
                const wheelUrl = `${origin}/wheels/${wheel.trim()}`;
                console.log(`Installing engine wheel: ${wheelUrl}`);
                try {
                    await micropip.install(wheelUrl, { deps: false });
                    console.log(`✓ Installed: ${wheel}`);
                } catch (e: any) {
                    console.error(`✗ Failed to install ${wheel}:`, e);
                    throw e;
                }
            }

            // Install affineflow wrapper
            const wrapperWheel = currentManifest.find(w => (w.includes('affineflow') || w.includes('AffineFlow')) && !w.includes('_core'));
            console.log("Wrapper wheel to install:", wrapperWheel);

            if (wrapperWheel) {
                const wheelUrl = `${origin}/wheels/${wrapperWheel.trim()}`;
                console.log(`Installing wrapper wheel: ${wheelUrl}`);
                try {
                    await micropip.install(wheelUrl, { deps: false });
                    console.log(`✓ Installed: ${wrapperWheel}`);
                } catch (e: any) {
                    console.error(`✗ Failed to install ${wrapperWheel}:`, e);
                    throw e;
                }
            } else {
                throw new Error("AffineFlow wrapper wheel not found in manifest");
            }

            console.log("Importing affineflow...");
            await pyodide.runPythonAsync(`import affineflow as af`);
            console.log("✓ AffineFlow imported successfully");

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
            console.error("Python execution error:", err);
            return `Error: \n${err.message}`;
        }
    },

    setGlobalVariable(name: string, value: any) {
        if (!pyodide) throw new Error("Engine not initialized.");
        pyodide.globals.set(name, value);
    }
};

expose(api);