/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        cream: '#FFF8F4',
        surface: '#FFFFFF',
        ink: {
          DEFAULT: '#1E1326',
          soft: '#3C2E47',
        },
        muted: '#6F627A',
        line: '#EEE4EA',
        brand: {
          DEFAULT: '#E5336F',
          dark: '#A61E4D',
          soft: '#FFE8F0',
        },
        violet: {
          DEFAULT: '#7C5CFC',
          dark: '#5B3FD6',
          soft: '#F0ECFF',
        },
        peach: {
          DEFAULT: '#FF8A5B',
          soft: '#FFF0E8',
        },
        success: {
          DEFAULT: '#0F8A65',
          soft: '#DDF7EE',
        },
        warning: {
          DEFAULT: '#B45309',
          soft: '#FEF3C7',
        },
        danger: {
          DEFAULT: '#BE123C',
          soft: '#FFE4E8',
        },
      },
      fontFamily: {
        jakarta: ['PlusJakartaSans_400Regular'],
        'jakarta-medium': ['PlusJakartaSans_500Medium'],
        'jakarta-semibold': ['PlusJakartaSans_600SemiBold'],
        'jakarta-bold': ['PlusJakartaSans_700Bold'],
        'jakarta-extrabold': ['PlusJakartaSans_800ExtraBold'],
      },
      borderRadius: {
        '4xl': '28px',
      },
    },
  },
  plugins: [],
};
