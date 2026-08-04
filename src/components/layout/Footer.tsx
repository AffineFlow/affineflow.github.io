export default function Footer() {
    return (
      <footer className="w-full border-t border-slate-200 dark:border-slate-800/80 bg-white/50 dark:bg-slate-950/50 backdrop-blur-sm py-8 transition-colors duration-300 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 rounded-full bg-primary-500"></div>
            <span className="font-medium text-slate-700 dark:text-slate-300">AffineFlow</span>
            <span>&copy; {new Date().getFullYear()}</span>
            <span>&bull;</span>
            <span>Client-Side WASM Machine Learning</span>
          </div>
  
          <div className="flex items-center space-x-6">
            <a
              href="https://github.com/AffineFlow/AffineFlow"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
            >
              GitHub
            </a>
            <a
              href="https://pyodide.org/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
            >
              Pyodide WASM
            </a>
            <a
              href="https://react.dev/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
            >
              React 19
            </a>
          </div>
        </div>
      </footer>
    );
  }