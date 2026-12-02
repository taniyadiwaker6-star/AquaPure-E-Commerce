export interface AppTheme {
  navy: string;
  navyLight: string;
  aqua: string;
  aquaDark: string;
  aquaSoft: string;
  bg: string;
  card: string;
  surface: string;
  text: string;
  textSecondary: string;
  border: string;
  success: string;
  warning: string;
  danger: string;
  isDark: boolean;
}

export const lightTheme: AppTheme = {
  navy: '#0A2540',
  navyLight: '#0F3D6E',
  aqua: '#00B4D8',
  aquaDark: '#0077B6',
  aquaSoft: '#E0F7FA',
  bg: '#F4F8FB',
  card: '#FFFFFF',
  surface: '#EEF5FA',
  text: '#0A2540',
  textSecondary: '#52667A',
  border: '#DCE6F0',
  success: '#10B981',
  warning: '#F59E0B',
  danger: '#EF4444',
  isDark: false,
};

export const darkTheme: AppTheme = {
  navy: '#061628',
  navyLight: '#0F3D6E',
  aqua: '#38BDF8',
  aquaDark: '#00B4D8',
  aquaSoft: '#0D3354',
  bg: '#06111E',
  card: '#0D1E32',
  surface: '#132842',
  text: '#F1F5F9',
  textSecondary: '#94A3B8',
  border: '#1E3A5F',
  success: '#34D399',
  warning: '#FBBF24',
  danger: '#F87171',
  isDark: true,
};
