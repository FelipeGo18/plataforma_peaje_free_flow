import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { pqrService } from '@/lib/pqr';
import type { PqrCategoria, Peaje } from '@/lib/pqr';
import { toast } from 'sonner';

interface PqrCreateDialogProps {
  categorias: PqrCategoria[];
  peajes: Peaje[];
  onSuccess: () => void;
}

export function PqrCreateDialog({ categorias, peajes, onSuccess }: PqrCreateDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState({
    asunto: '',
    categoria_id: '',
    peaje_id: '',
    prioridad: 'media' as const,
    descripcion: ''
  });

  const handleCreate = async () => {
    if (!data.asunto || !data.categoria_id || !data.peaje_id || !data.descripcion) {
      toast.error('Por favor completa todos los campos');
      return;
    }

    setLoading(true);
    try {
      const pqr = await pqrService.createPqr({
        asunto: data.asunto,
        categoria_id: data.categoria_id,
        peaje_id: data.peaje_id,
        prioridad: data.prioridad,
      });

      await pqrService.addMessage(pqr.id, data.descripcion);

      toast.success('PQR radicada con éxito');
      setOpen(false);
      setData({ asunto: '', categoria_id: '', peaje_id: '', prioridad: 'media', descripcion: '' });
      onSuccess();
    } catch (error) {
      toast.error('Error al crear PQR');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button className="gap-2">
            <Plus size={16} />
            Nueva Solicitud
          </Button>
        }
      />
      <DialogContent className="sm:max-w-[600px] border-zinc-200 dark:border-zinc-800">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold">Radicar nueva PQR</DialogTitle>
          <DialogDescription>
            Describe detalladamente tu solicitud. Un radicado será generado automáticamente.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-6 py-4">
          <div className="grid gap-2">
            <label className="text-sm font-medium">Asunto</label>
            <Input 
              placeholder="Ej: Problema con el tag en el pórtico norte" 
              value={data.asunto}
              onChange={(e) => setData({...data, asunto: e.target.value})}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <label className="text-sm font-medium">Categoría</label>
              <Select 
                value={data.categoria_id} 
                onValueChange={(val) => setData({...data, categoria_id: val})}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona..." />
                </SelectTrigger>
                <SelectContent>
                  {categorias.map(c => (
                    <SelectItem key={c.id} value={c.id}>{c.nombre}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <label className="text-sm font-medium">Peaje / Estación</label>
              <Select 
                value={data.peaje_id} 
                onValueChange={(val) => setData({...data, peaje_id: val})}
              >
                <SelectTrigger>
                  <SelectValue placeholder="¿Dónde ocurrió?" />
                </SelectTrigger>
                <SelectContent>
                  {peajes.map(p => (
                    <SelectItem key={p.id} value={p.id}>{p.nombre}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid gap-2">
            <label className="text-sm font-medium">Prioridad</label>
            <Select 
              value={data.prioridad} 
              onValueChange={(val) => setData({...data, prioridad: val as any})}
            >
              <SelectTrigger>
                <SelectValue placeholder="Prioridad" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="baja">Baja</SelectItem>
                <SelectItem value="media">Media</SelectItem>
                <SelectItem value="alta">Alta</SelectItem>
                <SelectItem value="urgente">Urgente</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <label className="text-sm font-medium">Descripción Detallada</label>
            <Textarea 
              placeholder="Escribe aquí los hechos y lo que esperas de nosotros..." 
              className="min-h-[150px] resize-none"
              value={data.descripcion}
              onChange={(e) => setData({...data, descripcion: e.target.value})}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={loading}>Cancelar</Button>
          <Button onClick={handleCreate} disabled={loading}>
            {loading ? 'Radicando...' : 'Radicar Solicitud'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
