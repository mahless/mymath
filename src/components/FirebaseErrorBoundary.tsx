import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class FirebaseErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'حدث خطأ غير متوقع.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen w-full items-center justify-center bg-[#EEF3FA] p-4 text-center dark:bg-[#0D1424]">
          <div className="gcard w-full max-w-md p-6">
            <h2 className="font-game text-lg font-extrabold text-[#1E293B] dark:text-white">
              حدث خطأ في الاتصال
            </h2>
            <p className="mt-2 text-sm font-medium text-[#52627A] dark:text-[#9EB0CE]">
              يرجى إعادة تحميل الصفحة والمحاولة مرة أخرى.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="gbtn gbtn-blue mt-5 min-h-[46px] w-full rounded-2xl px-4 py-2.5 text-sm font-extrabold"
            >
              إعادة تحميل
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
