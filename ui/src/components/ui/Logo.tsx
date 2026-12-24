import React from 'react';

/** Biểu trưng BlueMoon: trăng trên hai khối nhà. Cùng hình với public/favicon.svg. */
export const Logo: React.FC<{ className?: string }> = ({ className = 'h-8 w-8' }) => (
  <img src="/favicon.svg" alt="" className={`shrink-0 ${className}`} />
);
