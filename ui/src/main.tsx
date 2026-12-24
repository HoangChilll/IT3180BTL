import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import '@fontsource-variable/archivo/wdth.css';
import './index.css';

// Sau mỗi lần deploy, tab đang mở vẫn trỏ tới file của bản cũ đã bị gỡ. Tải lại trang để nhận bản mới;
// chỉ thử một lần mỗi 10 giây để không tải lại mãi khi mất mạng.
window.addEventListener('vite:preloadError', (event) => {
  const last = Number(sessionStorage.getItem('bluemoon_reloaded_at'));
  if (Date.now() - last < 10_000) return;
  sessionStorage.setItem('bluemoon_reloaded_at', String(Date.now()));
  event.preventDefault();
  window.location.reload();
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
