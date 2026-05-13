import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search } from 'lucide-react';
import { usePqrs, usePqrDetails } from '@/hooks/use-pqrs';
import type { Pqr } from '@/lib/pqr';
import { Input } from '@/components/ui/input';
import { PqrStats } from '@/components/pqr/pqr-stats';
import { PqrList } from '@/components/pqr/pqr-list';
import { PqrDetailView } from '@/components/pqr/pqr-detail-view';
import { PqrCreateDialog } from '@/components/pqr/pqr-create-dialog';

export function Pqr() {
  const { 
    pqrs, 
    categorias, 
    peajes,
    loading, 
    searchTerm, 
    setSearchTerm, 
    filteredPqrs, 
    refresh 
  } = usePqrs();

  const [selectedPqrId, setSelectedPqrId] = useState<string | null>(null);
  const { 
    pqr: selectedPqr, 
    messages, 
    addMessage 
  } = usePqrDetails(selectedPqrId);

  return (
    <div className="container mx-auto p-6 max-w-7xl min-h-[calc(100vh-8rem)]">
      <AnimatePresence mode="wait">
        {!selectedPqrId ? (
          <motion.div
            key="list"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-8"
          >
            {/* Header section */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h1 className="text-4xl font-bold tracking-tight text-zinc-900 dark:text-white">
                  Portal de PQR
                </h1>
                <p className="text-zinc-500 dark:text-zinc-400 mt-1">
                  Gestiona tus peticiones, quejas y reclamos de forma transparente.
                </p>
              </div>

              <PqrCreateDialog 
                categorias={categorias} 
                peajes={peajes}
                onSuccess={refresh} 
              />
            </div>

            <PqrStats pqrs={pqrs} />

            <div className="space-y-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-zinc-400" />
                <Input 
                  placeholder="Buscar por radicado o asunto..." 
                  className="pl-10 h-12 bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 rounded-xl"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              <PqrList 
                pqrs={filteredPqrs} 
                loading={loading} 
                onSelect={(pqr) => setSelectedPqrId(pqr.id)} 
              />
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="detail"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            {selectedPqr && (
              <PqrDetailView 
                pqr={selectedPqr} 
                messages={messages} 
                onBack={() => setSelectedPqrId(null)}
                onSendMessage={async (content) => { await addMessage(content); }}
              />
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
