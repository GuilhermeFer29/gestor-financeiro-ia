import { useThemeStore } from '@/stores/themeStore'

/** Cores de eixo/grade compartilhadas por todos os graficos Recharts,
 * reagindo ao tema claro/escuro. */
export function useChartColors() {
  const tema = useThemeStore((s) => s.tema)
  const isDark = tema === 'dark'
  return {
    isDark,
    grid: isDark ? '#1f2937' : '#e5e7eb',
    axis: isDark ? '#9ca3af' : '#6b7280',
    tooltipBg: isDark ? '#111827' : '#ffffff',
    tooltipBorder: isDark ? '#374151' : '#e5e7eb',
    tooltipText: isDark ? '#f3f4f6' : '#111827',
  }
}

export const CHART_HEIGHT = 300
