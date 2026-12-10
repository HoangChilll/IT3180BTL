import React, { useState } from 'react';
import { authService } from '@/services/authService';
import { AppApiError } from '@/lib/axios';
import { useRole } from '@/context/RoleContext';
import { Modal } from '@/components/ui/Modal';
import { toast } from '@/lib/toast';

interface ChangePasswordModalProps {
  open: boolean;
  onClose: () => void;
}

export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({ open, onClose }) => {
  const { session } = useRole();
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword !== confirmPassword) {
      setError('Mật khẩu xác nhận không khớp.');
      return;
    }
    if (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
      setError('Mật khẩu mới phải có ít nhất 8 ký tự gồm cả chữ cái và chữ số.');
      return;
    }

    setSubmitting(true);
    try {
      await authService.changePassword(session?.username ?? 'admin.quan', {
        oldPassword,
        newPassword,
      });
      toast.success('Đổi mật khẩu thành công', 'Vui lòng sử dụng mật khẩu mới cho lần đăng nhập sau.');
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
      onClose();
    } catch (err) {
      if (err instanceof AppApiError) {
        setError(err.message);
      } else {
        setError('Không thể đổi mật khẩu.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Đổi mật khẩu tài khoản (UC001 / US-02)"
      subtitle={`Tài khoản: ${session?.username ?? ''}`}
      size="sm"
      footer={
        <>
          <button type="button" onClick={onClose} className="bm-btn-secondary">
            Hủy
          </button>
          <button
            type="submit"
            form="change-pw-form"
            disabled={submitting || !oldPassword || !newPassword}
            className="bm-btn-primary"
          >
            {submitting ? 'Đang cập nhật...' : 'Lưu mật khẩu mới'}
          </button>
        </>
      }
    >
      <form id="change-pw-form" onSubmit={handleSubmit} className="space-y-3.5">
        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-800">
            {error}
          </div>
        )}
        <div>
          <label className="bm-label">Mật khẩu hiện tại *</label>
          <input
            type="password"
            value={oldPassword}
            onChange={(e) => setOldPassword(e.target.value)}
            className="bm-input"
            required
          />
        </div>
        <div>
          <label className="bm-label">Mật khẩu mới *</label>
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="bm-input"
            placeholder="Ít nhất 8 ký tự gồm chữ & số"
            required
          />
        </div>
        <div>
          <label className="bm-label">Xác nhận mật khẩu mới *</label>
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="bm-input"
            required
          />
        </div>
      </form>
    </Modal>
  );
};
