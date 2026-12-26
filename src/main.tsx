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
        <div className="flex min-h-screen w-full items-center justify-center bg-[#EEF3FA] p-6 text-center dark:bg-[#0D1424]">
          <div className="gcard w-full max-w-sm p-6">
            <h1 className="font-game text-lg font-extrabold text-[#1E293B] dark:text-white">
              حدث خلل مؤقت في العرض
            </h1>
            <p className="mt-2 text-xs font-medium leading-relaxed text-[#52627A] dark:text-[#9EB0CE]">
              يمكنك إعادة تحميل التطبيق لتحديث الصفحة واستعادة عمل اللعبة بشكل طبيعي.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="gbtn gbtn-blue mt-5 min-h-[48px] w-full rounded-2xl px-4 py-2.5 text-sm font-extrabold"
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
