'use client';

import { Bot, Send, X } from 'lucide-react';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useFloatingIconDismiss } from '@/hooks/useFloatingIconDismiss';
import { useDraggablePosition } from '@/hooks/useDraggablePosition';

type Message = { role: 'user' | 'assistant'; content: string };

const LONG_PRESS_DURATION = 600; // ms
const CHATBOT_FAB_SIZE = 44; // 11 * 4 = 44px minimum touch target

export default function SupportChatbot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([{ role: 'assistant', content: 'Hi! I can help with FragNaija navigation, games, rankings, Fantasy League, Wager Zone, wallet basics, and account support. Chats may be logged for quality review.' }]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const { dismissed, handleDismiss, handleReenable } = useFloatingIconDismiss('chatbot');
  
  // Draggable position hook
  const { 
    isDragging, 
    handlers: dragHandlers, 
    wasDragged, 
    resetDraggedState,
    style 
  } = useDraggablePosition('fn-chatbot-position-v2', {
    iconSize: CHATBOT_FAB_SIZE,
    margin: 12,
    bottomSafe: 74,
  });

  // Long-press detection
  const pressTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isLongPressing = useRef(false);

  const handlePressStart = useCallback(() => {
    isLongPressing.current = false;
    pressTimerRef.current = setTimeout(() => {
      isLongPressing.current = true;
      handleDismiss();
    }, LONG_PRESS_DURATION);
  }, [handleDismiss]);

  const handlePressEnd = useCallback(() => {
    if (pressTimerRef.current) {
      clearTimeout(pressTimerRef.current);
      pressTimerRef.current = null;
    }
  }, []);

  // Dismiss chatbot (explicit dismiss via context menu)
  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    handleDismiss();
  };

  // Re-enable chatbot (for session reset)
  const handleReenableClick = () => {
    handleReenable();
  };

  // Handle click - distinguish tap from drag
  const handleClick = () => {
    if (wasDragged()) {
      resetDraggedState();
      return;
    }
    setOpen((v) => !v);
  };

  async function send() {
    const text = input.trim();
    if (!text || loading) return;
    const next: Message[] = [...messages, { role: 'user', content: text }];
    setMessages(next);
    setInput('');
    setLoading(true);
    try {
      const res = await fetch('/api/support-chat', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: next }) });
      const data = await res.json();
      setMessages([...next, { role: 'assistant', content: res.ok ? data.message : (data.error || 'Support is unavailable right now.') }]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const openSupport = () => { handleReenable(); setOpen(true); };
    window.addEventListener('fn-open-support-chat', openSupport);
    return () => window.removeEventListener('fn-open-support-chat', openSupport);
  }, [handleReenable]);

  // If dismissed and not open, show compact 44px re-open tab right above BottomNav
  if (dismissed && !open) {
    return (
      <button
        type="button"
        onClick={handleReenableClick}
        className="fixed bottom-[calc(4.625rem+env(safe-area-inset-bottom))] right-3 z-[250] flex h-11 w-11 items-center justify-center rounded-full border border-fn-cborder bg-fn-card text-fn-green shadow-md transition-opacity hover:border-fn-green md:bottom-5 md:right-5"
        aria-label="Re-enable support chat"
        title="Re-enable support chat"
      >
        <Bot size={18} />
      </button>
    );
  }

  return (
    <>
      {open && (
        <section className="fixed bottom-[calc(8rem+env(safe-area-inset-bottom))] right-3 z-[260] flex h-[500px] max-h-[68dvh] w-[min(92vw,360px)] flex-col rounded-sm border border-fn-green/40 bg-fn-card shadow-2xl md:bottom-20 md:right-5">
          <div className="flex items-center justify-between border-b border-fn-cborder bg-fn-dark px-3 py-2">
            <span className="fn-label text-fn-green">FragNaija Support</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close support chat"
              className="flex h-11 w-11 items-center justify-center text-fn-muted hover:text-fn-text"
            >
              <X size={16} />
            </button>
          </div>
          <div className="flex-1 space-y-2 overflow-y-auto p-3 text-xs">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`max-w-[86%] rounded-sm border px-3 py-2 ${
                  m.role === 'user'
                    ? 'ml-auto border-fn-green/40 bg-fn-green/10 text-fn-text'
                    : 'border-fn-cborder bg-fn-dark text-fn-muted'
                }`}
              >
                {m.content}
              </div>
            ))}
            {loading && <p className="fn-label text-fn-green">Typing...</p>}
          </div>
          <form
            onSubmit={(e) => { e.preventDefault(); send(); }}
            className="flex gap-2 border-t border-fn-cborder p-2"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="min-h-[44px] min-w-0 flex-1 rounded-sm border border-fn-cborder bg-fn-dark px-3 py-2 text-xs text-fn-text outline-none focus:border-fn-green"
              placeholder="Ask FragNaija support"
            />
            <button
              type="submit"
              aria-label="Send support message"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm bg-fn-green text-fn-black"
            >
              <Send size={15} />
            </button>
          </form>
        </section>
      )}
      {/* Chatbot FAB - draggable, positioned safely above BottomNav */}
      <button
        type="button"
        onClick={handleClick}
        onContextMenu={handleContextMenu}
        onPointerDown={(e) => {
          handlePressStart();
          dragHandlers.onPointerDown(e);
        }}
        onPointerMove={dragHandlers.onPointerMove}
        onPointerUp={(e) => {
          handlePressEnd();
          dragHandlers.onPointerUp(e);
        }}
        onPointerLeave={() => {
          handlePressEnd();
          dragHandlers.onPointerLeave();
        }}
        onPointerCancel={dragHandlers.onPointerCancel}
        style={style}
        className={`group fixed bottom-[calc(4.625rem+env(safe-area-inset-bottom))] right-3 z-[250] flex h-11 w-11 touch-none items-center justify-center rounded-full border border-fn-cborder bg-fn-green text-fn-black shadow-lg md:bottom-5 md:right-5 ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        aria-label="Open support chat"
        title="Drag to move, long-press to dismiss"
      >
        <Bot size={20} />
        {!isDragging && (
          <span className="pointer-events-none absolute -top-8 right-0 hidden whitespace-nowrap rounded bg-fn-card px-2 py-1 text-[9px] font-bold uppercase tracking-widest text-fn-green opacity-0 shadow transition-opacity group-hover:opacity-100 md:block">
            Drag to move · Long-press to dismiss
          </span>
        )}
      </button>
    </>
  );
}
