/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          canvas: '#E8DDD0',
          cream: '#F3E9DC',
          shell: '#FAF6F0',
          panel: '#F4EDE4',
          card: '#FFFFFF',
          coral: '#EE5D6C',
          'coral-hover': '#DF4B5A',
          purple: '#877CE0',
          'purple-deep': '#7165D4',
          'purple-soft': '#ECE9FA',
          ink: '#2D2926',
          muted: '#7A716A',
          border: '#E8DFD3',
          success: '#3FA87B',
          warning: '#E59A3C',
        },
      },
      fontFamily: {
        sans: ['Nunito', 'Poppins', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        shell: '28px',
        card: '22px',
        pill: '9999px',
      },
      boxShadow: {
        shell: '0 24px 60px -18px rgba(74, 58, 43, 0.16)',
        card: '0 8px 24px -8px rgba(74, 58, 43, 0.08)',
        book: '0 14px 24px -10px rgba(45, 41, 38, 0.25)',
      },
    },
  },
  plugins: [],
};
