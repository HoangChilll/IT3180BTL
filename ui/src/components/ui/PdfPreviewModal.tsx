import React, { useEffect, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { triggerBlobDownload } from '@/lib/format';

interface PdfPreviewModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  filename: string;
  blob: Blob | null;
}

export const PdfPreviewModal: React.FC<PdfPreviewModalProps> = ({
  open,
  onClose,
  title,
  filename,
  blob,
}) => {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!blob || !open) {
      setUrl(null);
      return;
    }
    const objUrl = URL.createObjectURL(blob);
    setUrl(objUrl);
    return () => URL.revokeObjectURL(objUrl);
  }, [blob, open]);

  const handlePrint = () => {
    if (!url) return;
    const win = window.open(url, '_blank');
    if (win) {
      win.focus();
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      subtitle="Xem trước & in / in lại biên nhận độc lập (lỗi in không hủy giao dịch đã lưu)"
      size="xl"
      footer={
        <>
          <button type="button" onClick={onClose} className="bm-btn-secondary">
            Đóng
          </button>
          <button
            type="button"
            disabled={!blob}
            onClick={() => blob && triggerBlobDownload(blob, filename)}
            className="bm-btn-secondary"
          >
            <Download className="h-4 w-4" />
            Tải xuống PDF
          </button>
          <button type="button" disabled={!url} onClick={handlePrint} className="bm-btn-primary">
            <Printer className="h-4 w-4" />
            Mở tab in
          </button>
        </>
      }
    >
      {url ? (
        <iframe
          src={url}
          title={title}
          className="w-full h-[65vh] rounded-lg border border-slate-200 bg-slate-100"
        />
      ) : (
        <div className="flex items-center justify-center h-64 text-slate-400">
          Đang tải tài liệu PDF...
        </div>
      )}
    </Modal>
  );
};
