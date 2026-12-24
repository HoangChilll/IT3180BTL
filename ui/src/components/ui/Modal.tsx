import React, { useId, useLayoutEffect, useRef } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  children: React.ReactNode;
  footer?: React.ReactNode;
}

const SIZE_MAP = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

/** Hộp thoại dựng trên thẻ dialog: trình duyệt lo giữ tiêu điểm bên trong, phím Esc và trả tiêu điểm khi đóng. */
export const Modal: React.FC<ModalProps> = (props) => (props.open ? <OpenModal {...props} /> : null);

const OpenModal: React.FC<ModalProps> = ({ onClose, title, subtitle, size = 'md', children, footer }) => {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  // Dùng layout effect để dialog đóng trước khi bị gỡ khỏi trang, nhờ đó tiêu điểm về đúng nút đã mở nó
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    dialog.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      dialog.close();
      document.body.style.overflow = overflow;
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        // Đóng qua state của trang để hai bên không lệch nhau
        e.preventDefault();
        onClose();
      }}
      className={`m-auto max-h-[90vh] w-[calc(100%-2rem)] ${SIZE_MAP[size]} overflow-hidden rounded-lg bg-white p-0 text-ink-800 shadow-2xl backdrop:bg-brand-900/50`}
    >
      <div className="flex max-h-[90vh] flex-col">
        <div className="flex items-start justify-between gap-4 border-b border-ink-200 px-5 py-4">
          <div>
            <h2 id={titleId} className="text-base font-semibold text-ink-900">{title}</h2>
            {subtitle && <p className="mt-0.5 text-[13px] text-ink-500">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="-mr-1 rounded p-1 text-ink-500 hover:bg-ink-100 hover:text-ink-900"
            aria-label="Đóng hộp thoại"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-ink-200 px-5 py-3">{footer}</div>
        )}
      </div>
    </dialog>
  );
};
