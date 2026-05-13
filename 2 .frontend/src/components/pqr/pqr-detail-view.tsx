import { format } from 'date-fns';
import { ArrowLeft, MoreVertical, AlertCircle } from 'lucide-react';
import type { Pqr, PqrMensaje } from '@/lib/pqr';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { PqrStatusBadge } from './pqr-badges';
import { PqrThread } from './pqr-thread';

interface PqrDetailViewProps {
  pqr: Pqr;
  messages: PqrMensaje[];
  onBack: () => void;
  onSendMessage: (content: string) => Promise<void>;
}

export function PqrDetailView({ pqr, messages, onBack, onSendMessage }: PqrDetailViewProps) {
  return (
    <div className="flex flex-col h-[calc(100vh-10rem)] gap-4">
      <div className="flex items-center justify-between">
        <Button 
          variant="ghost" 
          onClick={onBack}
          className="hover:bg-zinc-100 dark:hover:bg-zinc-800"
        >
          <ArrowLeft className="mr-2 h-5 w-5" />
          Volver al listado
        </Button>
        <div className="flex items-center gap-2">
          <PqrStatusBadge status={pqr.estado} />
          <Button variant="outline" size="icon">
            <MoreVertical className="h-5 w-5" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1 overflow-hidden">
        <div className="space-y-6">
          <Card className="border-zinc-200 dark:border-zinc-800 shadow-sm h-fit">
            <CardHeader>
              <CardDescription className="font-mono">{pqr.radicado}</CardDescription>
              <CardTitle className="text-2xl font-bold">{pqr.asunto}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="space-y-1">
                  <p className="text-zinc-500">Categoría</p>
                  <p className="font-medium">{pqr.pqr_categorias?.nombre}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-zinc-500">Peaje / Estación</p>
                  <p className="font-medium">{pqr.peajes?.nombre || 'No especificado'}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-zinc-500">Prioridad</p>
                  <p className="font-medium capitalize">{pqr.prioridad}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-zinc-500">Radicado el</p>
                  <p className="font-medium">{format(new Date(pqr.creado_en), 'dd/MM/yyyy')}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-primary/5 border-primary/10 border h-fit hidden lg:block">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-primary" />
                Importante
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                Tu solicitud está siendo atendida por nuestro equipo jurídico y técnico. 
                Recibirás una respuesta oficial en los próximos 15 días hábiles según la ley 1755 de 2015.
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-2">
          <PqrThread pqr={pqr} messages={messages} onSendMessage={onSendMessage} />
        </div>
      </div>
    </div>
  );
}
