import { motion } from 'framer-motion';
import { ShieldCheck, Lock, Eye, FileText, Scale, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router';

export function PrivacyPolicyPage() {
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
              <ShieldCheck size={32} />
            </div>
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight">
              Política de Tratamiento de Datos Personales
            </h1>
            <p className="text-muted-foreground text-lg">
              Cumplimiento Ley 1581 de 2012 y Decreto 1377 de 2013
            </p>
            <div className="text-xs font-mono text-muted-foreground uppercase tracking-widest pt-4">
              Última actualización: Mayo 2026
            </div>
          </div>

          {/* Content */}
          <div className="prose prose-neutral dark:prose-invert max-w-none space-y-8">
            <section className="space-y-4">
              <div className="flex items-center gap-3 text-primary">
                <FileText size={20} />
                <h2 className="text-2xl font-bold m-0 uppercase tracking-tight">1. Identificación del Responsable</h2>
              </div>
              <p>
                <strong>Free-Flow S.A.S.</strong> (en adelante "LA EMPRESA"), identificada con NIT [INSERTAR NIT], con domicilio principal en la ciudad de [CIUDAD], Colombia, es la responsable del tratamiento de sus datos personales recolectados a través de la plataforma de peaje electrónico.
              </p>
            </section>

            <section className="space-y-4">
              <div className="flex items-center gap-3 text-primary">
                <Scale size={20} />
                <h2 className="text-2xl font-bold m-0 uppercase tracking-tight">2. Marco Legal</h2>
              </div>
              <p>
                Esta política se rige por la <strong>Ley 1581 de 2012</strong>, el <strong>Decreto 1377 de 2013</strong> y demás normas que las modifiquen o adicionen, garantizando el derecho constitucional de Habeas Data que tienen todas las personas para conocer, actualizar y rectificar la información que se haya recogido sobre ellas.
              </p>
            </section>

            <section className="space-y-4">
              <div className="flex items-center gap-3 text-primary">
                <Eye size={20} />
                <h2 className="text-2xl font-bold m-0 uppercase tracking-tight">3. Finalidades del Tratamiento</h2>
              </div>
              <p>
                Los datos personales recolectados (incluyendo nombres, identificación, correo electrónico, teléfono, datos de vehículos, placas y registros fotográficos de detección) serán utilizados para:
              </p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Gestión y cobro de peajes electrónicos en el territorio nacional.</li>
                <li>Validación de identidad ante las autoridades de tránsito (RUNT).</li>
                <li>Procesamiento de pagos y facturación electrónica.</li>
                <li>Envío de notificaciones sobre tránsitos, estados de cuenta y alertas de saldo.</li>
                <li>Atención de peticiones, quejas y reclamos (PQR).</li>
                <li>Análisis estadístico y mejora de la seguridad vial.</li>
              </ul>
            </section>

            <section className="space-y-4">
              <div className="flex items-center gap-3 text-primary">
                <Lock size={20} />
                <h2 className="text-2xl font-bold m-0 uppercase tracking-tight">4. Derechos de los Titulares</h2>
              </div>
              <p>
                Usted, como titular de los datos, tiene derecho a:
              </p>
              <ul className="list-disc pl-6 space-y-2">
                <li><strong>Conocer:</strong> Solicitar información sobre qué datos tenemos y cómo se usan.</li>
                <li><strong>Actualizar:</strong> Corregir información parcial, inexacta o incompleta.</li>
                <li><strong>Suprimir:</strong> Solicitar la eliminación de sus datos cuando no se respeten los principios legales o haya finalizado el vínculo contractual.</li>
                <li><strong>Revocar:</strong> Retirar la autorización otorgada para el tratamiento.</li>
              </ul>
            </section>

            <section className="space-y-4">
              <h2 className="text-2xl font-bold uppercase tracking-tight">5. Datos Sensibles y Biométricos</h2>
              <p>
                LA EMPRESA informa que para la prestación del servicio se capturan imágenes fotográficas y de video de las placas de los vehículos. Estos datos son tratados bajo estrictas medidas de seguridad y con la única finalidad de registro de tránsito y seguridad vial, de acuerdo con la normatividad de peajes electrónicos en Colombia.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-2xl font-bold uppercase tracking-tight">6. Procedimiento para el Ejercicio de Derechos</h2>
              <p>
                Para ejercer sus derechos de Habeas Data, puede contactarnos a través de:
              </p>
              <div className="bg-muted p-6 rounded-lg border border-border space-y-2">
                <p><strong>Correo electrónico:</strong> privacidad@freeflow.co</p>
                <p><strong>Dirección física:</strong> [DIRECCIÓN OFICINA], Colombia</p>
                <p><strong>Teléfono:</strong> [NÚMERO DE TELÉFONO]</p>
              </div>
            </section>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
