import React from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
}

class AppErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.error('AppErrorBoundary caught error:', error);
  }

  private handleReload = () => {
    const win = window as unknown as { __mathcrossResetCache?: () => void };
    if (win.__mathcrossResetCache) {
      win.__mathcrossResetCache();
    } else {
      window.location.reload();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen w-full items-center justify-center bg-[#f6f8fb] p-6 text-center dark:bg-[#0b1120]">
          <div className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              حدث خلل مؤقت في العرض
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              يمكنك إعادة تحميل التطبيق لتحديث الصفحة واستعادة عمل اللعبة بشكل طبيعي.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="mt-5 min-h-[46px] w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-700"
            >
              إعادة تحميل التطبيق
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

if (!import.meta.env.DEV) {
  try {
    registerSW({
      immediate: true,
      onRegisterError(err) {
        console.warn('SW registration skipped:', err);
      },
    });
  } catch {
    // Ignore SW registration issues in restricted contexts
  }
}

// Clear one-time boot recovery guard after successful script evaluation
try {
  sessionStorage.removeItem('mathcross_cache_recover');
  sessionStorage.removeItem('mathcross_devsw_cleaned');
} catch {
  // ignore
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);

try {
  (window as unknown as { __mathcrossMounted?: boolean }).__mathcrossMounted = true;
} catch {
  // ignore
}
