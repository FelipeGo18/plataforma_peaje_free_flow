import { ClienteHero } from '@/pages/cliente/cliente-hero';
import { PagosPendientes } from '@/pages/cliente/pagos-pendientes';
import { Vehiculos } from '@/pages/cliente/vehiculos';
import { MetodosPago } from '@/pages/cliente/metodos-pago';
import { Historial } from '@/pages/cliente/historial';
import { Pqr } from '@/pages/cliente/pqr';

export default function ClientePage() {
  return (
    <div className="flex flex-col min-h-screen">
      <div className="w-full flex-none">
         <ClienteHero />
      </div>

      <div className="w-full">
        <div className="p-8"><h2 className="text-4xl font-bold mb-8">Vehículos</h2><Vehiculos /></div>
        <div className="p-8 bg-muted/20"><h2 className="text-4xl font-bold mb-8">Pagos Pendientes</h2><PagosPendientes /></div>
        <div className="p-8"><h2 className="text-4xl font-bold mb-8">Métodos de Pago</h2><MetodosPago /></div>
        <div className="p-8 bg-muted/20"><h2 className="text-4xl font-bold mb-8">Historial</h2><Historial /></div>
        <div className="p-8"><h2 className="text-4xl font-bold mb-8">PQR</h2><Pqr /></div>
      </div>
    </div>
  );
}
