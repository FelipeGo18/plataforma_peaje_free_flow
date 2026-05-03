import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router'
import { authService } from '@/lib/auth'
import type { ProfileResponseDto } from '@/lib/auth'
import { User, Mail, Shield, LogOut, ArrowLeft, Save, Loader2 } from 'lucide-react'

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
        if (data.apellido) localStorage.setItem('user_apellido', data.apellido)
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
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto px-4 py-12">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-8 transition-colors"
        >
          <ArrowLeft className="size-4" />
          Volver
        </button>

        <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-br from-primary/10 via-primary/5 to-transparent px-6 py-8">
            <div className="flex items-center gap-4">
              <div className="size-16 rounded-full bg-primary/20 flex items-center justify-center">
                <User className="size-8 text-primary" />
              </div>
              <div>
                <h1 className="text-xl font-semibold text-foreground">Mi Perfil</h1>
                <p className="text-sm text-muted-foreground">{ROLES[perfil?.rol ?? ''] ?? 'Usuario'}</p>
              </div>
            </div>
          </div>

          {/* Info */}
          <div className="px-6 py-6 space-y-5">
            {/* Email (readonly) */}
            <div className="flex items-center gap-3">
              <Mail className="size-5 text-muted-foreground shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-xs text-muted-foreground">Correo electrónico</p>
                <p className="text-sm font-medium text-foreground truncate">{perfil?.email}</p>
              </div>
            </div>

            {/* Rol (readonly) */}
            <div className="flex items-center gap-3">
              <Shield className="size-5 text-muted-foreground shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground">Rol</p>
                <p className="text-sm font-medium text-foreground capitalize">{ROLES[perfil?.rol ?? ''] ?? 'Sin rol'}</p>
              </div>
            </div>

            <hr className="border-border" />

            {/* Nombre */}
            <div>
              <label className="text-xs text-muted-foreground block mb-1">Nombre</label>
              <input
                type="text"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors"
                placeholder="Tu nombre"
              />
            </div>

            {/* Apellido */}
            <div>
              <label className="text-xs text-muted-foreground block mb-1">Apellido</label>
              <input
                type="text"
                value={apellido}
                onChange={(e) => setApellido(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors"
                placeholder="Tu apellido"
              />
            </div>

            {/* Messages */}
            {error && (
              <p className="text-sm text-destructive">{error}</p>
            )}
            {success && (
              <p className="text-sm text-emerald-600">{success}</p>
            )}

            {/* Save button */}
            <button
              onClick={handleSave}
              disabled={saving}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors text-sm font-medium disabled:opacity-50"
            >
              {saving ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Save className="size-4" />
              )}
              Guardar cambios
            </button>

            {/* Logout */}
            <button
              onClick={() => authService.logout()}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-destructive/10 text-destructive hover:bg-destructive/20 transition-colors text-sm font-medium"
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
