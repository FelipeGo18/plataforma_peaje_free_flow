import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router'
import { authService } from '@/lib/auth'
import type { ProfileResponseDto } from '@/lib/auth'
import { User, Mail, Shield, LogOut, Save, Loader2 } from 'lucide-react'

const ROLES: Record<string, string> = {
  cliente: 'Cliente',
  operador: 'Operador',
  sysadmin: 'Administrador',
}

export function PerfilPage() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [perfil, setPerfil] = useState<ProfileResponseDto | null>(null)
  const [nombre, setNombre] = useState('')
  const [apellido, setApellido] = useState('')
  const rol = perfil?.rol || localStorage.getItem('user_rol') || ''

  useEffect(() => {
    // Verificar si hay sesión activa
    if (!authService.isAuthenticated()) {
      navigate('/login')
      return
    }

    const cargarPerfil = async () => {
      try {
        const data = await authService.getProfile()
        setPerfil(data)
        setNombre(data.nombre || '')
        setApellido(data.apellido || '')
        
        // Guardar en localStorage para persistencia
        if (data.nombre) localStorage.setItem('user_nombre', data.nombre)
        else localStorage.removeItem('user_nombre')
        if (data.apellido) localStorage.setItem('user_apellido', data.apellido)
        else localStorage.removeItem('user_apellido')
      } catch (err: any) {
        // Si el error es de autenticación, redirigir al login
        if (err.message.includes('sesión') || err.message.includes('autorización')) {
          navigate('/login')
        } else {
          setError(err.message)
          // Intentar cargar desde localStorage como fallback
          setNombre(localStorage.getItem('user_nombre') || '')
          setApellido(localStorage.getItem('user_apellido') || '')
        }
      } finally {
        setLoading(false)
      }
    }
    cargarPerfil()
  }, [navigate])

  const handleSave = async () => {
    setSaving(true)
    setError('')
    setSuccess('')
    try {
      const data = await authService.updateProfile(nombre, apellido)
      setPerfil(data)
      setSuccess('Perfil actualizado correctamente')
      // Guardar en localStorage
      localStorage.setItem('user_nombre', nombre)
      localStorage.setItem('user_apellido', apellido)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6 w-full max-w-4xl mx-auto">
      <div className="text-center">
        <h1 className="text-2xl font-bold tracking-tight">Mi Perfil</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Consulta y actualiza los datos básicos de tu cuenta.
        </p>
      </div>

      <div className="bg-card border border-border overflow-hidden">
        <div className="border-b border-border px-6 py-6">
          <div className="flex flex-col items-center text-center gap-3">
            <div className="size-16 bg-primary text-primary-foreground flex items-center justify-center">
              <User className="size-8" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Cuenta autenticada</p>
              <h2 className="text-xl font-bold text-foreground">Datos del usuario</h2>
              <p className="text-sm text-muted-foreground font-mono truncate">{perfil?.email}</p>
            </div>
          </div>
        </div>

        <div className="px-6 py-6 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="border border-border px-4 py-3">
                <div className="flex items-start gap-3">
                  <Mail className="size-4 text-muted-foreground mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Correo</p>
                    <p className="text-sm font-mono text-foreground truncate">{perfil?.email}</p>
                  </div>
                </div>
              </div>
              <div className="border border-border px-4 py-3">
                <div className="flex items-start gap-3">
                  <Shield className="size-4 text-muted-foreground mt-0.5 shrink-0" />
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Rol</p>
                    <p className="text-sm font-bold text-foreground">{ROLES[rol] ?? (rol || 'Sin rol')}</p>
                  </div>
                </div>
              </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <label className="block">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-2">Nombre</span>
              <input type="text" value={nombre} onChange={(e) => setNombre(e.target.value)} className="w-full h-11 px-3 border border-border bg-background text-foreground text-sm focus:outline-none focus:border-primary transition-colors" placeholder="Tu nombre" />
            </label>

            <label className="block">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-2">Apellido</span>
              <input type="text" value={apellido} onChange={(e) => setApellido(e.target.value)} className="w-full h-11 px-3 border border-border bg-background text-foreground text-sm focus:outline-none focus:border-primary transition-colors" placeholder="Tu apellido" />
            </label>
          </div>

          <div className="space-y-4">
            {error && (
              <p className="border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>
            )}
            {success && (
              <p className="border border-success/30 bg-success/10 px-3 py-2 text-sm text-success">{success}</p>
            )}

            <button
              onClick={handleSave}
              disabled={saving}
              className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-primary text-primary-foreground hover:opacity-90 transition-opacity text-sm font-bold disabled:opacity-50"
            >
              {saving ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Save className="size-4" />
              )}
              Guardar cambios
            </button>

            <button
              onClick={() => authService.logout()}
              className="w-full flex items-center justify-center gap-2 px-6 py-3 border border-destructive/40 text-destructive hover:bg-destructive/10 transition-colors text-sm font-bold"
            >
              <LogOut className="size-4" />
              Cerrar sesión
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
