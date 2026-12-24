import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';

type ToastVariant = 'success' | 'error' | 'info' | 'warning';

interface ToastItem {
  id: string;
  variant: ToastVariant;
  title: string;
  description?: string;
}

type Listener = (item: ToastItem) => void;
const listeners = new Set<Listener>();

function emit(variant: ToastVariant, title: string, description?: string) {
  const item: ToastItem = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    variant,
    title,
    description,
  };
  listeners.forEach((fn) => fn(item));
}

export const toast = {
  success: (title: string, description?: string) => emit('success', title, description),
  error: (title: string, description?: string) => emit('error', title, description),
  info: (title: string, description?: string) => emit('info', title, description),
  warning: (title: string, description?: string) => emit('warning', title, description),
};

const ICON_MAP = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
  warning: AlertTriangle,
};

const ICON_COLOR_MAP: Record<ToastVariant, string> = {
  success: 'text-ok-600',
  error: 'text-bad-600',
  info: 'text-brand-600',
  warning: 'text-warn-600',
};

export const ToastContainer: React.FC = () => {
  const [items, setItems] = useState<ToastItem[]>([]);
  const ref = useRef<HTMLDivElement>(null);

  // Hộp thoại đang mở nằm ở lớp trên cùng của trình duyệt; popover đưa thông báo lên trên nó
  useEffect(() => {
    const box = ref.current;
    if (!box?.showPopover) return;
    box.setAttribute('popover', 'manual');
    box.hidePopover();
    if (items.length > 0) box.showPopover();
  }, [items]);

  useEffect(() => {
    const handler: Listener = (item) => {
      setItems((prev) => {
        // Bỏ thông báo trùng đang hiển thị (nhiều request lỗi cùng lúc) và giữ tối đa 4 cái mới nhất
        if (prev.some((x) => x.variant === item.variant && x.title === item.title && x.description === item.description)) {
          return prev;
        }
        return [...prev, item].slice(-4);
      });
      setTimeout(() => {
        setItems((prev) => prev.filter((x) => x.id !== item.id));
      }, 4800);
    };
    listeners.add(handler);
    return () => {
      listeners.delete(handler);
    };
  }, []);

  return (
    <div
      ref={ref}
      className={`pointer-events-none fixed inset-auto right-0 top-14 m-0 w-full max-w-sm flex-col gap-2 border-0 bg-transparent p-3 ${items.length > 0 ? 'flex' : 'hidden'}`}
      role="status"
      aria-live="polite"
    >
      {items.map((item) => {
        const Icon = ICON_MAP[item.variant];
        return (
          <div
            key={item.id}
            className="pointer-events-auto flex items-start gap-3 rounded-md border border-ink-200 bg-white p-3 text-ink-900 shadow-lg"
          >
            <Icon className={`h-5 w-5 shrink-0 mt-0.5 ${ICON_COLOR_MAP[item.variant]}`} />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold leading-snug">{item.title}</p>
              {item.description && (
                <p className="mt-0.5 text-[13px] leading-relaxed text-ink-600 break-words">
                  {item.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setItems((prev) => prev.filter((x) => x.id !== item.id))}
              className="text-ink-400 hover:text-ink-800"
              aria-label="Đóng thông báo"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
