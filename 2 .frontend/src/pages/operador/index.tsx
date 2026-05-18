import { OperadorHero } from '@/pages/operador/operador-hero';
import { MonitoreoVivo } from '@/pages/operador/monitoreo-vivo';
import { Transacciones } from '@/pages/operador/transacciones';
import { Infracciones } from '@/pages/operador/infracciones';
import { Reportes } from '@/pages/operador/reportes';
import { TarifasV2 as Tarifas } from '@/pages/operador/tarifas';
import { Hardware } from '@/pages/operador/hardware';

export default function OperadorPage() {
  return (
    <div className="flex flex-col min-h-screen">
      <div className="w-full flex-none">
         <OperadorHero />
      </div>

      <div className="w-full divide-y divide-border">
        <div className="p-8"><MonitoreoVivo /></div>
        <div className="p-8"><Transacciones /></div>
        <div className="p-8"><Infracciones /></div>
        <div className="p-8"><Reportes /></div>
        <div className="p-8"><Tarifas /></div>
        <div className="p-8"><Hardware /></div>
      </div>
    </div>
  );
}
