import { motion } from 'framer-motion';
import { Gavel, FileText, CreditCard, Car, Bell, Shield, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router';

export function TermsOfServicePage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background pt-24 pb-20">
      <div className="max-w-4xl mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="mb-8"
        >
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-muted-foreground hover:text-primary transition-colors group"
          >
            <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
            Volver atrás
          </button>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-12"
        >
          {/* Header */}
          <div className="text-center space-y-4">
            <div className="inline-flex items-center justify-center p-3 rounded-full bg-primary/10 text-primary mb-2">
              <Gavel size={32} />
            </div>
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight">
              Términos y Condiciones de Uso
            </h1>
            <p className="text-muted-foreground text-lg">
              Contrato de Prestación de Servicios de Peaje Electrónico
            </p>
            <div className="text-xs font-mono text-muted-foreground uppercase tracking-widest pt-4">
              Vigente desde: Mayo 2026
            </div>
          </div>

          {/* Content */}
          <div className="prose prose-neutral dark:prose-invert max-w-none space-y-8">
            <section className="space-y-4">
              <div className="flex items-center gap-3 text-primary">
                <FileText size={20} />
                <h2 className="text-2xl font-bold m-0 uppercase tracking-tight">1. Aceptación de los Términos</h2>
              </div>
              <p>
                Al registrarse, acceder o utilizar la plataforma de <strong>Free-Flow</strong>, el usuario acepta de manera expresa e incondicional los presentes Términos y Condiciones. Si no está de acuerdo con ellos, deberá abstenerse de utilizar el servicio.
              </p>
            </section>

            <section className="space-y-4">
              <div className="flex items-center gap-3 text-primary">
                <Car size={20} />
                <h2 className="text-2xl font-bold m-0 uppercase tracking-tight">2. Descripción del Servicio</h2>
              </div>
              <p>
                Free-Flow proporciona un sistema de identificación automática de vehículos para el pago de peajes sin detención, utilizando tecnología de reconocimiento de placas (OCR) y/o etiquetas RFID UHF, vinculadas a una cuenta de usuario y un método de pago.
              </p>
            </section>

            <section className="space-y-4">
              <div className="flex items-center gap-3 text-primary">
                <CreditCard size={20} />
                <h2 className="text-2xl font-bold m-0 uppercase tracking-tight">3. Obligaciones de Pago</h2>
              </div>
              <ul className="list-disc pl-6 space-y-2">
                <li>El usuario es responsable de mantener un método de pago válido y con fondos suficientes.</li>
                <li>Los tránsitos detectados serán cargados automáticamente de acuerdo con la tarifa vigente establecida por el Ministerio de Transporte de Colombia.</li>
                <li>El incumplimiento en el pago generará el bloqueo temporal del servicio y podrá dar lugar a las sanciones legales establecidas por las autoridades de tránsito colombianas por evasión de peaje.</li>
              </ul>
            </section>

            <section className="space-y-4">
              <div className="flex items-center gap-3 text-primary">
                <Shield size={20} />
                <h2 className="text-2xl font-bold m-0 uppercase tracking-tight">4. Responsabilidad del Usuario</h2>
              </div>
              <p>
                El usuario declara que la información proporcionada sobre los vehículos (placas, marca, modelo) es verídica y que cuenta con la autorización legal para vincular dichos vehículos a su cuenta de Free-Flow.
              </p>
            </section>

            <section className="space-y-4">
              <div className="flex items-center gap-3 text-primary">
                <Bell size={20} />
                <h2 className="text-2xl font-bold m-0 uppercase tracking-tight">5. Notificaciones</h2>
              </div>
              <p>
                El usuario acepta recibir notificaciones electrónicas (correo, SMS o push) relacionadas con sus tránsitos, pagos y actualizaciones del servicio, las cuales se considerarán como comunicaciones oficiales legales.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-2xl font-bold uppercase tracking-tight">6. Ley Aplicable y Jurisdicción</h2>
              <p>
                Estos términos se rigen por las leyes de la República de Colombia. Cualquier controversia será resuelta ante los jueces competentes de Colombia, bajo los procedimientos establecidos en el Código de Comercio y demás normas concordantes.
              </p>
            </section>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
