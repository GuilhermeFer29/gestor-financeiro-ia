import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLogin } from '@/hooks/useAuth'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { ApiError } from '@/api/client'
import { USE_MOCKS } from '@/api/env'

export default function LoginPage() {
  const [email, setEmail] = useState(USE_MOCKS ? 'demo@empresa.com' : '')
  const [senha, setSenha] = useState(USE_MOCKS ? 'demo123' : '')
  const [erro, setErro] = useState<string | null>(null)
  const login = useLogin()
  const navigate = useNavigate()

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setErro(null)
    try {
      await login.mutateAsync({ email, senha })
      navigate('/', { replace: true })
    } catch (err) {
      if (err instanceof ApiError || (err as { status?: number })?.status === 401) {
        setErro('E-mail ou senha invalidos.')
      } else {
        setErro('Nao foi possivel entrar. Verifique sua conexao e tente novamente.')
      }
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 dark:bg-gray-950">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-600 text-2xl text-white">
            💼
          </div>
          <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Gestor Financeiro IA</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Entre para acessar seu dashboard</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          {USE_MOCKS && (
            <div className="rounded-lg bg-sky-50 px-3 py-2 text-xs text-sky-700 dark:bg-sky-950/40 dark:text-sky-300">
              O acesso de demonstração já está preenchido. É só clicar em <strong>Entrar</strong>.
            </div>
          )}

          <div>
            <label htmlFor="email" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
              E-mail
            </label>
            <Input
              id="email"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="voce@empresa.com"
            />
          </div>

          <div>
            <label htmlFor="senha" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Senha
            </label>
            <Input
              id="senha"
              type="password"
              autoComplete="current-password"
              required
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          {erro && <p className="text-sm text-red-600 dark:text-red-400">{erro}</p>}

          <Button type="submit" className="w-full" loading={login.isPending}>
            Entrar
          </Button>
        </form>
      </div>
    </div>
  )
}
