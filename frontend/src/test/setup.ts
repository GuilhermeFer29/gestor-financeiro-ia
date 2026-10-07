import '@testing-library/jest-dom/vitest'

/**
 * jsdom nao implementa ResizeObserver, mas o Recharts (ResponsiveContainer)
 * instancia um ao montar. Sem esse polyfill, qualquer teste que renderize um
 * grafico do dashboard quebra com "ResizeObserver is not defined".
 */
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = ResizeObserverStub as unknown as typeof ResizeObserver
}
