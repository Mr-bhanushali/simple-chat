import { useEffect, useRef, useState } from 'react';
import { ArrowDown, Check, MessageSquare, ShieldCheck, Zap, Share2 } from 'lucide-react';
import { ChatMessage, PeerProfile } from '../types/chat';
import { MessageItem } from './MessageItem';

interface MessageListProps {
  messages: ChatMessage[];
  myProfile: PeerProfile;
  roomId: string;
  typingUsers: string[];
  onOpenLightbox: (src: string, name: string, size?: number) => void;
}

export function MessageList({
  messages,
  myProfile,
  roomId,
  typingUsers,
  onOpenLightbox,
}: MessageListProps) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Auto-scroll when messages change if already near bottom
  useEffect(() => {
    if (!scrollContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollContainerRef.current;
    const isNearBottom = scrollHeight - scrollTop - clientHeight < 250;

    if (isNearBottom || messages.length <= 1) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    } else {
      setShowScrollBottom(true);
    }
  }, [messages, typingUsers]);

  const handleScroll = () => {
    if (!scrollContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollContainerRef.current;
    const isNearBottom = scrollHeight - scrollTop - clientHeight < 150;
    setShowScrollBottom(!isNearBottom);
  };

  const scrollToBottom = () => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    setShowScrollBottom(false);
  };

  const handleCopyInvite = () => {
    const url = window.location.href;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <div
      ref={scrollContainerRef}
      onScroll={handleScroll}
      className="flex-1 overflow-y-auto px-4 py-6 space-y-2 relative scroll-smooth"
    >
      {/* Empty room welcome state */}
      {messages.length === 0 ? (
        <div className="h-full flex flex-col items-center justify-center text-center max-w-lg mx-auto py-12 px-4 animate-fade-in">
          <div className="w-16 h-16 rounded-2xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center mb-5 text-brand-400 shadow-inner">
            <MessageSquare className="w-8 h-8" />
          </div>

          <h2 className="text-xl font-bold text-white mb-2">
            Welcome to <span className="text-brand-400">#{roomId}</span>
          </h2>
          <p className="text-sm text-slate-400 mb-6 leading-relaxed">
            This is an ephemeral peer-to-peer room. No messages or files are ever stored on any server or database. When you refresh or close this tab, everything is gone.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full mb-6 text-left">
            <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 text-xs text-slate-300 flex items-start gap-3">
              <Zap className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-white block mb-0.5">Real-time P2P</span>
                Encrypted direct data channels between connected peers.
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 text-xs text-slate-300 flex items-start gap-3">
              <ShieldCheck className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-white block mb-0.5">Zero Footprint</span>
                Session-only cache. Zero backend logs or persistence.
              </div>
            </div>
          </div>

          <button
            onClick={handleCopyInvite}
            className="flex items-center gap-2 px-5 py-2.5 bg-brand-600 hover:bg-brand-500 active:scale-95 text-white rounded-xl font-medium text-sm transition shadow-lg shadow-brand-500/20"
          >
            {copiedLink ? <Check className="w-4 h-4 text-emerald-300" /> : <Share2 className="w-4 h-4" />}
            <span>{copiedLink ? 'Invite Link Copied!' : 'Copy Room Invite Link'}</span>
          </button>
        </div>
      ) : (
        messages.map((message) => (
          <MessageItem
            key={message.id}
            message={message}
            myProfile={myProfile}
            onOpenLightbox={onOpenLightbox}
          />
        ))
      )}

      {/* Typing indicator */}
      {typingUsers.length > 0 && (
        <div className="flex items-center gap-2 text-xs text-slate-400 italic py-1 px-3 animate-fade-in">
          <div className="flex gap-1 items-center">
            <span className="w-1.5 h-1.5 rounded-full bg-brand-400 animate-bounce" style={{ animationDelay: '0ms' }} />
            <span className="w-1.5 h-1.5 rounded-full bg-brand-400 animate-bounce" style={{ animationDelay: '150ms' }} />
            <span className="w-1.5 h-1.5 rounded-full bg-brand-400 animate-bounce" style={{ animationDelay: '300ms' }} />
          </div>
          <span>
            {typingUsers.length === 1
              ? `${typingUsers[0]} is typing...`
              : `${typingUsers.slice(0, 2).join(', ')}${typingUsers.length > 2 ? ` and ${typingUsers.length - 2} more` : ''} are typing...`}
          </span>
        </div>
      )}

      <div ref={bottomRef} />

      {/* Floating Scroll to bottom button */}
      {showScrollBottom && (
        <button
          onClick={scrollToBottom}
          className="fixed bottom-24 right-6 p-2.5 bg-brand-600 hover:bg-brand-500 text-white rounded-full shadow-xl transition-all animate-fade-in z-20 flex items-center justify-center border border-brand-400/30"
          title="Scroll to bottom"
        >
          <ArrowDown className="w-5 h-5" />
        </button>
      )}
    </div>
  );
}
