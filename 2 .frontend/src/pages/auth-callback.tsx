import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { Loader2 } from 'lucide-react'
import { authService } from '@/lib/auth'

export function AuthCallbackPage() {
  const navigate = useNavigate()
  const [error, setError] = useState('')

  useEffect(() => {
    const handleCallback = async () => {
      try {
        const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''))
        const queryParams = new URLSearchParams(window.location.search)
        const accessToken = hashParams.get('access_token') ?? queryParams.get('access_token')
        const refreshToken = hashParams.get('refresh_token') ?? queryParams.get('refresh_token')
        const errorDescription = hashParams.get('error_description') ?? queryParams.get('error_description')

        if (errorDescription) throw new Error(errorDescription)
        if (!accessToken) throw new Error('No se recibió token de autenticación de Google.')

        const data = await authService.oauthCallback(accessToken, refreshToken)
        const destination = authService.getRedirectByRol(data?.rol ?? authService.getRol())
        navigate(destination, { replace: true })
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error al iniciar sesión con Google')
      }
    }

    handleCallback()
  }, [navigate])

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="w-full max-w-md border border-border bg-card rounded-xl p-8 text-center space-y-4">
        {!error ? (
          <>
            <Loader2 className="size-8 animate-spin mx-auto text-primary" />
            <h1 className="text-xl font-semibold text-foreground">Iniciando sesión con Google...</h1>
            <p className="text-sm text-muted-foreground">Espera un momento mientras validamos tu cuenta.</p>
          </>
        ) : (
          <>
            <h1 className="text-xl font-semibold text-destructive">No se pudo iniciar sesión</h1>
            <p className="text-sm text-muted-foreground">{error}</p>
            <button
              onClick={() => navigate('/login', { replace: true })}
              className="w-full px-4 py-2 rounded-lg bg-primary text-primary-foreground font-medium"
            >
              Volver al login
            </button>
          </>
        )}
      </div>
    </div>
  )
}
