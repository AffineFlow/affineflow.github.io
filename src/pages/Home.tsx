import { Link } from 'react-router-dom';

export default function Home() {
  const projects = [
    {
      title: "Digit Classifier",
      description: "Train a custom CNN on a subset of MNIST locally inside your browser via Pyodide and WebAssembly, then draw and classify handwritten digits interactively.",
      path: "/projects/digit-classifier",
      badge: "Deep Learning",
      status: "Active"
    },
    // Future projects can easily be appended here:
    // {
    //   title: "KNN Visualizer",
    //   description: "Explore K-Nearest Neighbors decision boundaries with interactive spatial data points.",
    //   path: "/projects/knn-visualizer",
    //   badge: "Machine Learning",
    //   status: "Coming Soon"
    // }
  ];

  return (
    <div className="max-w-6xl mx-auto px-6 py-16 animate-in fade-in duration-500">
      <div className="text-center max-w-2xl mx-auto mb-16">
        <h1 className="text-4xl font-extrabold text-white tracking-tight mb-4">
          AffineFlow Engine
        </h1>
        <p className="text-slate-400 text-sm leading-relaxed">
          High-performance machine learning models and interactive visualizers running completely client-side via Python, WebAssembly, and React.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {projects.map((project) => (
          <div 
            key={project.path}
            className="bg-slate-800/80 border border-slate-700 rounded-2xl p-6 flex flex-col justify-between shadow-xl transition-all hover:border-emerald-500/50 hover:shadow-2xl group"
          >
            <div>
              <div className="flex justify-between items-center mb-4">
                <span className="text-xs font-semibold px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  {project.badge}
                </span>
                <span className="text-xs text-slate-500 font-mono">
                  {project.status}
                </span>
              </div>
              <h2 className="text-xl font-bold text-white mb-2 group-hover:text-emerald-400 transition-colors">
                {project.title}
              </h2>
              <p className="text-slate-400 text-xs leading-relaxed mb-6">
                {project.description}
              </p>
            </div>

            <Link
              to={project.path}
              className="inline-flex items-center justify-center w-full bg-slate-900 hover:bg-emerald-600 text-slate-200 hover:text-white py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all border border-slate-700 hover:border-transparent shadow-inner"
            >
              Launch Project &rarr;
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}