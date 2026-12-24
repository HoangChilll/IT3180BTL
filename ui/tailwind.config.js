/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Chữ, viền và nền: xám ngả xanh
        ink: {
          50: '#f4f6f7',
          100: '#e9edef',
          200: '#d8dfe3',
          300: '#bcc7cd',
          400: '#84939d',
          500: '#5d6d78',
          600: '#465661',
          700: '#33424c',
          800: '#23303a',
          900: '#17232c',
        },
        // Xanh đêm: nút chính, liên kết, tường nhà trên sơ đồ
        brand: {
          50: '#eaf1f6',
          100: '#d5e3ed',
          200: '#adc7d9',
          300: '#7ba4c0',
          400: '#4a7ea2',
          500: '#2c6389',
          600: '#1d4f73',
          700: '#17405e',
          800: '#12334b',
          900: '#0d2639',
        },
        // Đèn cửa sổ: căn đã nộp đủ trên sơ đồ, vầng trăng trong logo
        lamp: { 100: '#fdf0cf', 300: '#f7d27a', 400: '#f0b93a', 600: '#a87710' },
        ok: { 50: '#e9f4ee', 100: '#d3e9dc', 200: '#a9d3ba', 300: '#7dbb96', 400: '#4a9a6c', 600: '#2b7a4f', 700: '#22633f', 800: '#1b4f33', 900: '#153d28' },
        warn: { 50: '#fdf5e3', 100: '#faeac5', 200: '#f0d391', 300: '#e4b954', 400: '#c8952a', 600: '#96690f', 700: '#79540c', 800: '#60430b', 900: '#4b350a' },
        bad: { 50: '#fcefed', 100: '#f8dcd8', 200: '#efb7b0', 300: '#e2897f', 500: '#c44a3d', 600: '#ab3528', 700: '#8e2b20', 800: '#72241b', 900: '#591d16' },
      },
      fontFamily: {
        sans: ['"Archivo Variable"', 'Archivo', 'Arial', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
