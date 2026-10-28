import { OperadorHero } from '@/pages/operador/operador-hero';
import { MonitoreoVivo } from '@/pages/operador/monitoreo-vivo';
import { Transacciones } from '@/pages/operador/transacciones';
import { Infracciones } from '@/pages/operador/infracciones';
import { Reportes } from '@/pages/operador/reportes';
import { TarifasV2 as Tarifas } from '@/pages/operador/tarifas';
import { Hardware } from '@/pages/operador/hardware';
import { VerificacionVehiculos } from '@/pages/operador/verificacion-vehiculos';

export default function OperadorPage() {
  return (
    <div className="flex flex-col min-h-screen">
      <div className="w-full flex-none">
         <OperadorHero />
      </div>

      <div className="w-full">
        <div className="p-8"><h2 className="text-4xl font-bold mb-8">Monitoreo en Vivo</h2><MonitoreoVivo /></div>
        <div className="p-8 bg-muted/20"><h2 className="text-4xl font-bold mb-8">Transacciones</h2><Transacciones /></div>
        <div className="p-8"><h2 className="text-4xl font-bold mb-8">Infracciones</h2><Infracciones /></div>
        <div className="p-8 bg-muted/20"><h2 className="text-4xl font-bold mb-8">Reportes</h2><Reportes /></div>
        <div className="p-8"><h2 className="text-4xl font-bold mb-8">Tarifas</h2><Tarifas /></div>
        <div className="p-8"><h2 className="text-4xl font-bold mb-8">Categorías por verificar</h2><VerificacionVehiculos /></div>
        <div className="p-8 bg-muted/20"><h2 className="text-4xl font-bold mb-8">Hardware</h2><Hardware /></div>
      </div>
    </div>
  );
}
