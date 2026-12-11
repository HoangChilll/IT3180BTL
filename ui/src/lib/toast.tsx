import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';

export type ToastVariant = 'success' | 'error' | 'info' | 'warning';

export interface ToastItem {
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

const STYLE_MAP: Record<ToastVariant, string> = {
  success: 'border-emerald-200 bg-emerald-50 text-emerald-900',
  error: 'border-rose-200 bg-rose-50 text-rose-900',
  info: 'border-indigo-200 bg-indigo-50 text-indigo-900',
  warning: 'border-amber-200 bg-amber-50 text-amber-900',
};

const ICON_COLOR_MAP: Record<ToastVariant, string> = {
  success: 'text-emerald-600',
  error: 'text-rose-600',
  info: 'text-indigo-600',
  warning: 'text-amber-600',
};

export const ToastContainer: React.FC = () => {
  const [items, setItems] = useState<ToastItem[]>([]);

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

  if (items.length === 0) return null;

  return (
    <div className="pointer-events-none fixed inset-x-3 top-[4.5rem] z-50 flex flex-col gap-2 sm:inset-x-auto sm:right-5 sm:w-full sm:max-w-sm" role="status" aria-live="polite">
      {items.map((item) => {
        const Icon = ICON_MAP[item.variant];
        return (
          <div
            key={item.id}
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border bg-white/95 p-3.5 shadow-xl shadow-slate-900/10 backdrop-blur transition-all ${STYLE_MAP[item.variant]}`}
          >
            <Icon className={`h-5 w-5 shrink-0 mt-0.5 ${ICON_COLOR_MAP[item.variant]}`} />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold leading-snug">{item.title}</p>
              {item.description && (
                <p className="mt-0.5 text-xs opacity-90 leading-relaxed break-words">
                  {item.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setItems((prev) => prev.filter((x) => x.id !== item.id))}
              className="opacity-60 hover:opacity-100 transition"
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
