import { X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';

export function ToastStack() {
  const { toasts, dismissToast } = useStore();
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2.5rem)]"
    >
      {toasts.map((toast) => {
        const toneClasses =
          toast.tone === 'error'
            ? 'bg-[#7F1D1D] text-white border-[#991B1B]'
            : toast.tone === 'success'
            ? 'bg-[#141413] text-[#F7F6F3] dark:bg-[#F2F0EC] dark:text-[#0F0F0E] border-[#2A2926] dark:border-[#E3DFD8]'
            : 'bg-[#141413] text-[#F7F6F3] dark:bg-[#232220] dark:text-[#F2F0EC] border-[#2A2926] dark:border-[#3A3835]';

        return (
          <div
            key={toast.id}
            className={`animate-soft-fade flex items-center justify-between gap-3 px-4 py-3 text-sm border shadow-lg ${toneClasses}`}
          >
            <span className="leading-snug">{toast.text}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="opacity-75 hover:opacity-100 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
