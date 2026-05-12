import { CommandHub } from '@/pages/hub/command-hub';
import { UsuariosStaff } from '@/pages/sysadmin/usuarios-staff';
import { Integraciones } from '@/pages/sysadmin/integraciones';
import { Auditoria } from '@/pages/sysadmin/auditoria';
import { Parametros } from '@/pages/sysadmin/parametros';

export default function SysadminPage() {
  return (
    <div className="flex flex-col min-h-screen">
      <div className="w-full flex-none">
         <CommandHub />
      </div>

      <div className="w-full">
        <div className="p-8"><h2 className="text-4xl font-bold mb-8">Usuarios Staff</h2><UsuariosStaff /></div>
        <div className="p-8 bg-muted/20"><h2 className="text-4xl font-bold mb-8">Parámetros</h2><Parametros /></div>
        <div className="p-8"><h2 className="text-4xl font-bold mb-8">Integraciones</h2><Integraciones /></div>
        <div className="p-8 bg-muted/20"><h2 className="text-4xl font-bold mb-8">Auditoría</h2><Auditoria /></div>
      </div>
    </div>
  );
}
