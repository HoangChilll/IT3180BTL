import React, { useState } from 'react';
import { authApi } from '@/features/staff/api';
import { AppApiError } from '@/lib/axios';
import { useRole } from '@/features/staff/RoleContext';
import { Modal } from '@/components/ui/Modal';
import { Field } from '@/components/ui/Field';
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
      await authApi.changePassword(session?.username ?? 'admin.quan', {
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
      title="Đổi mật khẩu"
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
          <div className="rounded-lg border border-bad-200 bg-bad-50 p-2.5 text-xs text-bad-800">
            {error}
          </div>
        )}
        <Field label="Mật khẩu hiện tại *">
          <input
            type="password"
            value={oldPassword}
            onChange={(e) => setOldPassword(e.target.value)}
            className="bm-input"
            required
          />
        </Field>
        <Field label="Mật khẩu mới *">
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="bm-input"
            placeholder="Ít nhất 8 ký tự gồm chữ và số"
            required
          />
        </Field>
        <Field label="Xác nhận mật khẩu mới *">
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="bm-input"
            required
          />
        </Field>
      </form>
    </Modal>
  );
};
