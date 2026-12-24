// Kiểm tra vercel.ts cho từng kiểu BACKEND_URL mà không cần tài khoản Vercel. Chạy: npm run check:vercel
import assert from 'node:assert/strict';

let run = 0;
async function load(backendUrl) {
  if (backendUrl === undefined) delete process.env.BACKEND_URL;
  else process.env.BACKEND_URL = backendUrl;
  // Đổi query để Node chạy lại file thay vì dùng bản đã nạp
  return (await import(`./vercel.ts?run=${++run}`)).config;
}
const apiRewrite = (config) => config.rewrites.find((r) => r.source.startsWith('/api/'));

const demo = await load(undefined);
assert.match(demo.buildCommand, /VITE_USE_MOCK=true/);
assert.equal(apiRewrite(demo), undefined);

const live = await load('https://api.example.com/');
assert.match(live.buildCommand, /VITE_USE_MOCK=false/);
assert.equal(apiRewrite(live).destination, 'https://api.example.com/api/:path*');

for (const invalid of ['http://api.example.com', 'https://api.example.com/api/v1', 'api.example.com']) {
  await assert.rejects(load(invalid), /BACKEND_URL/, invalid);
}

console.log('vercel.ts: đạt');
