import { useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { MessageSquare, Paperclip, Send } from 'lucide-react';
import type { Pqr, PqrMensaje } from '@/lib/pqr';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';

interface PqrThreadProps {
  pqr: Pqr;
  messages: PqrMensaje[];
  onSendMessage: (content: string) => Promise<void>;
}

export function PqrThread({ pqr, messages, onSendMessage }: PqrThreadProps) {
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);

  const handleSend = async () => {
    if (!newMessage.trim() || sending) return;
    setSending(true);
    try {
      await onSendMessage(newMessage);
      setNewMessage('');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-sm">
      <div className="p-4 border-b dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/20 flex items-center gap-2">
        <MessageSquare className="h-5 w-5 text-primary" />
        <span className="font-semibold">Hilo de seguimiento</span>
      </div>
      
      <ScrollArea className="flex-1 p-6">
        <div className="space-y-8">
          {messages.map((msg) => {
            const isMe = msg.remitente_id === pqr.usuario_id;
            return (
              <div 
                key={msg.id} 
                className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
              >
                <div className={`max-w-[85%] rounded-2xl p-4 ${
                  isMe 
                    ? 'bg-primary text-primary-foreground rounded-tr-none' 
                    : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 rounded-tl-none'
                }`}>
                  {!isMe && (
                    <p className="text-[10px] font-bold uppercase tracking-wider mb-1 opacity-70">
                      Soporte Free Flow
                    </p>
                  )}
                  <p className="text-sm whitespace-pre-wrap leading-relaxed">{msg.contenido}</p>
                </div>
                <span className="text-[10px] text-zinc-400 mt-1 px-1">
                  {format(new Date(msg.creado_en), "HH:mm, d 'de' MMM", { locale: es })}
                </span>
              </div>
            );
          })}
        </div>
      </ScrollArea>

      <div className="p-4 border-t dark:border-zinc-800">
        <div className="flex items-end gap-2 bg-zinc-100 dark:bg-zinc-800 p-2 rounded-xl">
          <Button variant="ghost" size="icon" className="shrink-0 h-10 w-10">
            <Paperclip className="h-5 w-5 text-zinc-500" />
          </Button>
          <Textarea 
            placeholder="Escribe un mensaje..."
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            className="border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 min-h-[40px] max-h-[120px] py-2 resize-none scroll-smooth"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
          />
          <Button 
            onClick={handleSend}
            disabled={!newMessage.trim() || sending}
            className="shrink-0 h-10 w-10 p-0"
          >
            <Send className="h-5 w-5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
