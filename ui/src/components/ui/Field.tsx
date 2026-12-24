import React, { useId } from 'react';

interface FieldProps {
  label: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

/** Nhãn gắn với ô nhập đầu tiên bên trong, để bấm vào nhãn và trình đọc màn hình đều tới đúng ô. */
export const Field: React.FC<FieldProps> = ({ label, children, className }) => {
  const id = useId();
  let bound = false;
  return (
    <div className={className}>
      <label htmlFor={id} className="bm-label">
        {label}
      </label>
      {React.Children.map(children, (child) => {
        if (bound || !React.isValidElement<{ id?: string }>(child)) return child;
        bound = true;
        return React.cloneElement(child, { id });
      })}
    </div>
  );
};
