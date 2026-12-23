import React, { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import { residencyService } from '@/services/residencyService';
import type { StaffRow } from '@/types/api';
import { Modal } from '@/components/ui/Modal';
import { toast } from '@/lib/toast';

const LETTERS = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ';
const DIGITS = '23456789';

/** 12 ký tự, bỏ các ký tự dễ nhầm khi đọc cho nhau (0/O, 1/l/I); luôn có cả chữ và số. */
function randomPassword(): string {
  const all = LETTERS + DIGITS;
  for (;;) {
    const bytes = crypto.getRandomValues(new Uint32Array(12));
    const value = Array.from(bytes, (n) => all[n % all.length]).join('');
    if (isValid(value)) return value;
  }
}

const isValid = (value: string) => value.length >= 8 && /[A-Za-z]/.test(value) && /[0-9]/.test(value);

interface ResetPasswordModalProps {
  staff: StaffRow | null;
  onClose: () => void;
}

export const ResetPasswordModal: React.FC<ResetPasswordModalProps> = ({ staff, onClose }) => {
  const [password, setPassword] = useState('');

  useEffect(() => setPassword(''), [staff]);

  const mutation = useMutation({
    mutationFn: (target: StaffRow) => residencyService.resetStaffPassword(target.id, password),
    onSuccess: (_, target) => {
      toast.success('Đã đặt lại mật khẩu', `Báo mật khẩu mới cho ${target.fullName}.`);
      onClose();
    },
  });

  return (
    <Modal
      open={!!staff}
      onClose={onClose}
      title={`Đặt lại mật khẩu · ${staff?.username ?? ''}`}
      size="sm"
      footer={
        <>
          <button type="button" onClick={onClose} className="bm-btn-secondary">
            Hủy
          </button>
          <button
            type="submit"
            form="reset-pw-form"
            disabled={mutation.isPending || !isValid(password)}
            className="bm-btn-primary"
          >
            {mutation.isPending ? 'Đang lưu...' : 'Đặt lại mật khẩu'}
          </button>
        </>
      }
    >
      <form
        id="reset-pw-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (staff) mutation.mutate(staff);
        }}
        className="space-y-3"
      >
        <div>
          <label htmlFor="reset-pw" className="bm-label">
            Mật khẩu mới *
          </label>
          <div className="flex gap-2">
            <input
              id="reset-pw"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="bm-input font-mono"
              placeholder="Ít nhất 8 ký tự gồm chữ & số"
              maxLength={128}
              autoComplete="off"
              spellCheck={false}
            />
            <button
              type="button"
              onClick={() => setPassword(randomPassword())}
              className="bm-btn-secondary shrink-0"
            >
              <RefreshCw className="h-4 w-4" />
              Tạo ngẫu nhiên
            </button>
          </div>
        </div>
        <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          Ghi lại mật khẩu trước khi lưu, hệ thống không hiển thị lại. Cán bộ sẽ bị đăng xuất khỏi mọi thiết bị và nên
          đổi mật khẩu sau khi đăng nhập.
        </p>
        {staff?.status === 'LOCKED' && (
          <p className="text-xs text-rose-700">
            Tài khoản đang bị khóa. Cần mở khóa thì cán bộ mới đăng nhập được.
          </p>
        )}
      </form>
    </Modal>
  );
};
