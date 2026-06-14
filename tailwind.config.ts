import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/app/**/*.{js,ts,jsx,tsx,mdx}', './src/components/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eefbf7',
          100: '#d5f4ea',
          500: '#16a085',
          600: '#0f806b',
          900: '#134238',
        },
      },
    },
  },
  plugins: [],
};

export default config;
