import { Link } from 'react-router-dom';

export default function Home() {
  const projects = [
    {
      title: 'Digit Classifier',
      description:
        'Train a custom CNN on a subset of MNIST locally inside your browser via Pyodide and WebAssembly, then draw and classify handwritten digits interactively.',
      path: '/projects/digit-classifier',
      badge: 'Deep Learning',
      status: 'Active',
      tech: ['Pyodide', 'CNN', 'MNIST', 'WASM'],
      icon: (
        <svg className="w-6 h-6 text-primary-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
        </svg>
      ),
    },
  ];

  const features = [
    {
      title: 'Zero-Latency WASM',
      desc: 'Compiles C/C++ engine wheels and Pyodide directly to WebAssembly for native-like browser execution.',
      icon: (
        <svg className="w-5 h-5 text-primary-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
          <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
      ),
    },
    {
      title: 'PyTorch-Style API',
      desc: 'Write Python modules using AffineFlow (`af.nn.Module`), complete with autograd, Conv2D, and Adam optimizers.',
      icon: (
        <svg className="w-5 h-5 text-secondary-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
          <path strokeLinecap="round" strokeLinejoin="round" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
        </svg>
      ),
    },
    {
      title: '100% Client-Side Privacy',
      desc: 'All training data and user drawings stay isolated inside your browser thread. No backend required.',
      icon: (
        <svg className="w-5 h-5 text-accent-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
        </svg>
      ),
    },
  ];

  return (
    <div className="relative min-h-[calc(100vh-4rem)] bg-grid-pattern py-12 px-4 sm:px-6 lg:px-8">
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[300px] bg-primary-500/10 dark:bg-primary-500/15 rounded-full blur-3xl pointer-events-none"></div>

      <div className="max-w-6xl mx-auto space-y-16 animate-in fade-in duration-500">
        <div className="text-center max-w-3xl mx-auto space-y-6 pt-4">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-primary-500/10 border border-primary-500/20 text-primary-700 dark:text-primary-400 text-xs font-medium">
            <span className="w-2 h-2 rounded-full bg-primary-500 animate-pulse"></span>
            <span>Next-Gen Machine Learning Environment</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-slate-900 dark:text-white tracking-tight leading-tight">
            High-Performance ML <br className="hidden sm:inline" />
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-primary-600 via-secondary-500 to-accent-500">
              Inside Your Browser
            </span>
          </h1>

          <p className="text-slate-600 dark:text-slate-400 text-base sm:text-lg leading-relaxed max-w-2xl mx-auto font-normal">
            Build, train, and test neural network architectures entirely client-side using Python, WebAssembly, and interactive canvas components.
          </p>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/projects/digit-classifier"
              className="inline-flex items-center space-x-2 bg-gradient-to-r from-primary-600 to-secondary-600 hover:from-primary-500 hover:to-secondary-500 text-white px-6 py-3 rounded-xl text-sm font-bold uppercase tracking-wide shadow-lg shadow-primary-500/25 transition-all hover:scale-[1.02] active:scale-95"
            >
              <span>Launch Playground</span>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
            </Link>
            <a
              href="https://github.com/AffineFlow/AffineFlow"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center space-x-2 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 px-6 py-3 rounded-xl text-sm font-bold uppercase tracking-wide border border-slate-200 dark:border-slate-800 transition-all shadow-sm"
            >
              <span>View Source</span>
            </a>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {features.map((f, i) => (
            <div
              key={i}
              className="bg-white/70 dark:bg-slate-900/60 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all duration-300"
            >
              <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
                {f.icon}
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white mb-2">
                {f.title}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {f.desc}
              </p>
            </div>
          ))}
        </div>

        <div className="space-y-6">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <span>Interactive Benchmarks &amp; Visualizers</span>
            </h2>
            <span className="text-xs text-slate-500 font-mono">
              1 Project Available
            </span>
          </div>

          <div className="grid grid-cols-1 gap-6">
            {projects.map((project) => (
              <div
                key={project.path}
                className="group relative bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-lg hover:border-primary-500/50 transition-all duration-300"
              >
                <div className="space-y-3 flex-1">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 rounded-xl bg-primary-500/10 border border-primary-500/20">
                      {project.icon}
                    </div>
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-primary-500/10 text-primary-600 dark:text-primary-400 border border-primary-500/20">
                          {project.badge}
                        </span>
                        <span className="text-xs text-slate-400 font-mono">&bull; {project.status}</span>
                      </div>
                      <h3 className="text-2xl font-bold text-slate-900 dark:text-white group-hover:text-primary-500 transition-colors mt-0.5">
                        {project.title}
                      </h3>
                    </div>
                  </div>

                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
                    {project.description}
                  </p>

                  <div className="flex flex-wrap gap-2 pt-1">
                    {project.tech.map((t) => (
                      <span
                        key={t}
                        className="text-[11px] font-mono px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="w-full md:w-auto">
                  <Link
                    to={project.path}
                    className="inline-flex items-center justify-center w-full md:w-auto bg-slate-900 dark:bg-slate-800 hover:bg-primary-600 dark:hover:bg-primary-600 text-white px-6 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all shadow-md active:scale-95"
                  >
                    <span>Launch Classifier</span>
                    <svg className="w-4 h-4 ml-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                    </svg>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}