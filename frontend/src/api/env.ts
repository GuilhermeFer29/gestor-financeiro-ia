/** Flag de desenvolvimento: usa a camada de mocks em memoria (ver
 * src/api/mocks) em vez de chamar a API real. So pode vir habilitada pelo
 * .env.development (o `npm run build` usa modo "production" e nunca le esse
 * arquivo), entao o bundle de producao nunca sai com mocks ligados. */
export const USE_MOCKS = import.meta.env.VITE_USE_MOCKS === 'true'

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'
