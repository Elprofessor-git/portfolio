'use client';

import dynamic         from 'next/dynamic';
import { useChatStore } from '@/store/chatStore';
import ChatFAB          from './ChatFAB';

// ChatWidget importe react-markdown (ESM pur) et ses dépendances.
// Le dynamic import crée un chunk séparé chargé uniquement à l'ouverture
// du chat — évite d'inclure les packages ESM dans app/layout.js.
const ChatWidget = dynamic(() => import('./ChatWidget'), { ssr: false });

export default function ChatController() {
  const isOpen = useChatStore((s) => s.isOpen);
  return isOpen ? <ChatWidget /> : <ChatFAB />;
}
