import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { useWebWorker } from './hooks/useWebWorker';
import { ThemeProvider } from './context/ThemeContext';
import Header from './components/layout/Header';
import Footer from './components/layout/Footer';
import EngineLoader from './components/ui/EngineLoader';
import Home from './pages/Home';
import DigitClassifierPage from './pages/projects/digit-classifier/index';

export default function App() {
  const { worker, isReady, status } = useWebWorker();

  return (
    <ThemeProvider>
      <BrowserRouter>
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans flex flex-col transition-colors duration-300">
          <Header isEngineReady={isReady} engineStatus={status} />

          <main className="flex-grow">
            {!isReady ? (
              <EngineLoader status={status} />
            ) : (
              <Routes>
                <Route path="/" element={<Home />} />
                <Route
                  path="/projects/digit-classifier"
                  element={<DigitClassifierPage worker={worker} />}
                />
              </Routes>
            )}
          </main>

          <Footer />
        </div>
      </BrowserRouter>
    </ThemeProvider>
  );
}