// Cấu hình deploy giao diện lên Vercel (Root Directory: ui). Hướng dẫn: README, mục "Deploy giao diện lên Vercel".
//
// Biến môi trường BACKEND_URL trên Vercel quyết định nguồn dữ liệu:
//   - Có, ví dụ https://api.example.com: gọi backend thật, Vercel chuyển tiếp /api sang đó.
//   - Trống: bản dùng thử với dữ liệu mẫu trong trình duyệt, không cần backend.
// File chạy lúc build nên đổi biến xong phải Redeploy.

function readBackendOrigin(): string | null {
  const value = process.env.BACKEND_URL?.trim();
  if (!value) return null;
  const url = URL.canParse(value) ? new URL(value) : null;
  if (url?.protocol !== 'https:' || url.pathname !== '/' || url.search || url.hash) {
    throw new Error(`BACKEND_URL phải có dạng https://ten-mien, không kèm /api/v1. Đang là: ${value}`);
  }
  return url.origin;
}

const backend = readBackendOrigin();

export const config = {
  framework: 'vite',
  installCommand: 'npm ci',
  buildCommand: `VITE_API_BASE_URL=/api/v1 VITE_USE_MOCK=${backend === null} npm run build`,
  outputDirectory: 'dist',
  rewrites: [
    // Trình duyệt chỉ thấy một địa chỉ, nên cookie phiên SameSite=Strict vẫn dùng được và không cần CORS.
    ...(backend ? [{ source: '/api/:path*', destination: `${backend}/api/:path*` }] : []),
    // Ứng dụng một trang: đường dẫn khác trả index.html, trừ API và file tĩnh.
    { source: '/((?!api/|assets/).*)', destination: '/index.html' },
  ],
  // Giữ cùng các header bảo mật với nginx.conf.
  headers: [
    {
      source: '/(.*)',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      ],
    },
    {
      source: '/assets/(.*)',
      headers: [{ key: 'Cache-Control', value: 'public, max-age=2592000, immutable' }],
    },
    {
      // Dữ liệu theo phiên đăng nhập: không cho CDN lưu lại.
      source: '/api/(.*)',
      headers: [{ key: 'x-vercel-enable-rewrite-caching', value: '0' }],
    },
  ],
};
