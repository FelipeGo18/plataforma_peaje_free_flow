import { useState, useEffect } from 'react';
import { 
  Search, 
  UserPlus, 
  Shield, 
  User, 
  Trash2, 
  Edit2,
  Loader2,
  Mail,
  Filter,
  MoreVertical
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';

import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogFooter
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { staffService, type StaffRole, type StaffRoleName, type StaffUser } from '@/lib/staff';
import { motion, AnimatePresence } from 'framer-motion';

const ALLOWED_ROLES: StaffRoleName[] = ['admin', 'sysadmin', 'operador', 'cliente'];
const ROLE_LABELS: Record<StaffRoleName, string> = {
  admin: 'Admin',
  sysadmin: 'Sysadmin',
  operador: 'Operador',
  cliente: 'Cliente',
};

export function UsuariosStaff() {
  const [users, setUsers] = useState<StaffUser[]>([]);
  const [roles, setRoles] = useState<StaffRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<Partial<StaffUser>>({});
  const [newUserPassword, setNewUserPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filterValues, setFilterValues] = useState({
    nombre: '',
    estado: '',
    rolId: '',
    fechaDesde: '',
    fechaHasta: '',
  });

  useEffect(() => {
    fetchUsers();
    fetchRoles();
  }, []);

  const validRoles = roles.filter((role) =>
    ALLOWED_ROLES.includes(role.nombre.toLowerCase() as StaffRoleName)
  );

  const defaultRolId = validRoles.find((role) => role.nombre.toLowerCase() === 'cliente')?.id ?? validRoles[0]?.id ?? '';
  const getRoleLabel = (rol?: string, rolId?: string) => {
    if (rol) {
      const normalized = rol.toLowerCase() as StaffRoleName | undefined;
      if (normalized && ROLE_LABELS[normalized]) return ROLE_LABELS[normalized];
    }
    if (rolId) {
      const role = roles.find((r) => r.id === rolId);
      if (role) {
        const normalized = role.nombre.toLowerCase() as StaffRoleName | undefined;
        if (normalized && ROLE_LABELS[normalized]) return ROLE_LABELS[normalized];
        return role.nombre;
      }
    }
    return 'Sin rol';
  };

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const data = await staffService.getUsers();
      setUsers(data);
    } catch (error) {
      console.error('Error al cargar usuarios:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchRoles = async () => {
    try {
      const data = await staffService.getRoles();
      setRoles(data);
    } catch (error) {
      console.error('Error al cargar roles:', error);
    }
  };

  const handleAddUser = async () => {
    if (!currentUser.nombre || !currentUser.email || !currentUser.rolId || !newUserPassword) return;
    
    setIsSubmitting(true);
    try {
      await staffService.createUser({
        nombre: currentUser.nombre,
        apellido: currentUser.apellido || '',
        email: currentUser.email,
        password: newUserPassword,
        rolId: currentUser.rolId,
      });
      setIsAddDialogOpen(false);
      setCurrentUser({});
      setNewUserPassword('');
      fetchUsers();
    } catch (error) {
      console.error('Error al crear usuario:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateUser = async () => {
    if (!currentUser.id) return;

    const payload: any = {};
    if (currentUser.nombre) payload.nombre = currentUser.nombre;
    if (currentUser.apellido !== undefined) payload.apellido = currentUser.apellido;
    
    // Solo enviar rolId si es un UUID válido
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (currentUser.rolId && uuidRegex.test(currentUser.rolId)) {
      payload.rolId = currentUser.rolId;
    }
    
    if (currentUser.estado) payload.estado = currentUser.estado;

    setIsSubmitting(true);
    try {
      await staffService.updateUser(currentUser.id, payload);
      setIsEditDialogOpen(false);
      setCurrentUser({});
      fetchUsers();
    } catch (error: any) {
      console.error('Error al actualizar usuario:', error);
      alert('Error al actualizar el usuario. Revisa la consola o los datos ingresados.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteUser = async (id: string) => {
    if (!confirm('¿Estás seguro de que deseas eliminar este usuario?')) return;
    
    try {
      await staffService.deleteUser(id);
      fetchUsers();
    } catch (error) {
      console.error('Error al eliminar usuario:', error);
    }
  };

  const filteredUsers = users.filter(user => 
    user.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleApplyFilters = async () => {
    setLoading(true);
    try {
      // Limpiar filtros vacíos
      const activeFilters = Object.fromEntries(
        Object.entries(filterValues).filter(([_, v]) => v !== '')
      );
      const data = await staffService.getFilteredUsers(activeFilters);
      setUsers(data);
    } catch (error) {
      console.error('Error al filtrar usuarios:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleResetFilters = () => {
    setFilterValues({
      nombre: '',
      estado: '',
      rolId: '',
      fechaDesde: '',
      fechaHasta: '',
    });
    fetchUsers();
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Usuarios Staff</h1>
          <p className="text-muted-foreground">Gestiona los accesos de administradores y operadores del sistema.</p>
        </div>
        <Button onClick={() => {
          // Calcular el rol cliente en el momento del click (roles ya cargados)
          const clienteRolId = validRoles.find((r) => r.nombre.toLowerCase() === 'cliente')?.id ?? validRoles[0]?.id ?? '';
          setCurrentUser({ rolId: clienteRolId });
          setNewUserPassword('');
          setIsAddDialogOpen(true);
        }}>
          <UserPlus className="mr-2 h-4 w-4" />
          Nuevo Usuario
        </Button>
      </div>

      <Card className="p-1 overflow-hidden border-border/50 bg-background/50 backdrop-blur-sm">
        <div className="p-4 flex items-center gap-4 border-b border-border/50">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Buscar por nombre o email..." 
              className="pl-9 bg-background/50"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <Button 
            variant={isFilterOpen ? "default" : "outline"} 
            size="icon"
            onClick={() => setIsFilterOpen(!isFilterOpen)}
          >
            <Filter className="h-4 w-4" />
          </Button>
        </div>

        <AnimatePresence>
          {isFilterOpen && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-b border-border/50 bg-muted/20"
            >
              <div className="p-4 grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-bold text-muted-foreground">Nombre</Label>
                  <Input 
                    placeholder="Filtrar por nombre..." 
                    className="h-8 text-xs bg-background"
                    value={filterValues.nombre}
                    onChange={(e) => setFilterValues({...filterValues, nombre: e.target.value})}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-bold text-muted-foreground">Estado</Label>
                  <select 
                    className="flex h-8 w-full rounded-md border border-input bg-background px-3 py-1 text-xs ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                    value={filterValues.estado}
                    onChange={(e) => setFilterValues({...filterValues, estado: e.target.value})}
                  >
                    <option value="">Todos</option>
                    <option value="activo">Activo</option>
                    <option value="bloqueado">Bloqueado</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-bold text-muted-foreground">Rol</Label>
                  <select 
                    className="flex h-8 w-full rounded-md border border-input bg-background px-3 py-1 text-xs ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                    value={filterValues.rolId}
                    onChange={(e) => setFilterValues({...filterValues, rolId: e.target.value})}
                  >
                    <option value="">Cualquiera</option>
                    {validRoles.map((role) => (
                      <option key={role.id} value={role.id}>{role.nombre}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-bold text-muted-foreground">Desde</Label>
                  <Input 
                    type="date" 
                    className="h-8 text-xs bg-background"
                    value={filterValues.fechaDesde}
                    onChange={(e) => setFilterValues({...filterValues, fechaDesde: e.target.value})}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-bold text-muted-foreground">Hasta</Label>
                  <Input 
                    type="date" 
                    className="h-8 text-xs bg-background"
                    value={filterValues.fechaHasta}
                    onChange={(e) => setFilterValues({...filterValues, fechaHasta: e.target.value})}
                  />
                </div>
                <div className="flex items-end gap-2">
                  <Button size="sm" className="h-8 flex-1" onClick={handleApplyFilters}>
                    Aplicar
                  </Button>
                  <Button size="sm" variant="ghost" className="h-8 px-2" onClick={handleResetFilters}>
                    Limpiar
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs uppercase bg-muted/50 text-muted-foreground font-medium">
              <tr>
                <th className="px-6 py-4">Usuario</th>
                <th className="px-6 py-4">Rol</th>
                <th className="px-6 py-4">Estado</th>
                <th className="px-6 py-4">Fecha Registro</th>
                <th className="px-6 py-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              <AnimatePresence mode="popLayout">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center">
                      <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary mb-2" />
                      <p className="text-muted-foreground">Cargando usuarios...</p>
                    </td>
                  </tr>
                ) : filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center">
                      <User className="h-8 w-8 mx-auto text-muted-foreground mb-2 opacity-20" />
                      <p className="text-muted-foreground">No se encontraron usuarios.</p>
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((user) => (
                    <motion.tr 
                      key={user.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="group hover:bg-muted/30 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                            {user.nombre.charAt(0)}
                          </div>
                          <div>
                            <div className="font-medium">{user.nombre}</div>
                            <div className="text-xs text-muted-foreground flex items-center gap-1">
                              <Mail className="h-3 w-3" />
                              {user.email}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          {user.rol === 'admin' ? (
                            <Shield className="h-4 w-4 text-primary" />
                          ) : (
                            <User className="h-4 w-4 text-muted-foreground" />
                          )}
                          <span>{getRoleLabel(user.rol, user.rolId)}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2.5">
                          <div className={`size-1.5 rounded-full ${
                            user.estado === 'activo' 
                              ? 'bg-primary shadow-[0_0_6px_rgba(234,68,0,0.4)]' 
                              : 'bg-muted-foreground/30'
                          }`} />
                          <span className="text-xs font-medium uppercase tracking-wider">
                            {user.estado}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-muted-foreground">
                        {new Date(user.fechaCreacion).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8"
                            onClick={() => { setCurrentUser(user); setIsEditDialogOpen(true); }}
                          >
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                            onClick={() => handleDeleteUser(user.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                        <Button variant="ghost" size="icon" className="h-8 w-8 md:hidden">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </td>
                    </motion.tr>
                  ))
                )}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      </Card>

      {/* Dialog para Agregar */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Nuevo Usuario Staff</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Nombre Completo</Label>
              <Input 
                id="name" 
                placeholder="Ej. Juan Pérez" 
                value={currentUser.nombre || ''}
                onChange={(e) => setCurrentUser({...currentUser, nombre: e.target.value})}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="email">Correo Electrónico</Label>
              <Input 
                id="email" 
                type="email" 
                placeholder="usuario@peaje.com" 
                value={currentUser.email || ''}
                onChange={(e) => setCurrentUser({...currentUser, email: e.target.value})}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="password">Contraseña temporal</Label>
              <Input 
                id="password" 
                type="password" 
                placeholder="Mínimo 6 caracteres" 
                value={newUserPassword}
                onChange={(e) => setNewUserPassword(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="role">Rol</Label>
              <select 
                id="role"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                value={currentUser.rolId || defaultRolId}
                onChange={(e) => setCurrentUser({...currentUser, rolId: e.target.value})}
              >
                {validRoles.map((role) => {
                  const roleName = role.nombre.toLowerCase() as StaffRoleName;
                  return <option key={role.id} value={role.id}>{ROLE_LABELS[roleName]}</option>;
                })}
              </select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>Cancelar</Button>
            <Button onClick={handleAddUser} disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Crear Usuario
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog para Editar */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Editar Usuario</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="edit-name">Nombre Completo</Label>
              <Input 
                id="edit-name" 
                value={currentUser.nombre || ''}
                onChange={(e) => setCurrentUser({...currentUser, nombre: e.target.value})}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-role">Rol</Label>
              <select 
                id="edit-role"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                value={currentUser.rolId || ''}
                onChange={(e) => setCurrentUser({...currentUser, rolId: e.target.value})}
              >
                {validRoles.map((role) => {
                  const roleName = role.nombre.toLowerCase() as StaffRoleName;
                  return <option key={role.id} value={role.id}>{ROLE_LABELS[roleName]}</option>;
                })}
              </select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-status">Estado</Label>
              <select 
                id="edit-status"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                value={currentUser.estado || 'activo'}
                onChange={(e) => setCurrentUser({...currentUser, estado: e.target.value as any})}
              >
                <option value="activo">Activo</option>
                <option value="bloqueado">Bloqueado</option>
              </select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>Cancelar</Button>
            <Button onClick={handleUpdateUser} disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Guardar Cambios
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
