import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Tema = 'light' | 'dark'

interface ThemeState {
  tema: Tema
  toggleTema: () => void
  setTema: (tema: Tema) => void
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set, get) => ({
      tema: 'light',
      toggleTema: () => set({ tema: get().tema === 'light' ? 'dark' : 'light' }),
      setTema: (tema) => set({ tema }),
    }),
    { name: 'gfi-tema' },
  ),
)
