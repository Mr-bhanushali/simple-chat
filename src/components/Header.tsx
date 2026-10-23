import { useState } from 'react';
import {
  Share2,
  Check,
  Hash,
  Users,
  Shield,
  Trash2,
  ChevronDown
} from 'lucide-react';
import { PeerProfile } from '../types/chat';

interface HeaderProps {
  roomId: string;
  peers: PeerProfile[];
  myProfile: PeerProfile;
  connectionStatus: 'connecting' | 'connected' | 'disconnected';
  onOpenRoomModal: () => void;
  onOpenProfileModal: () => void;
  onClearMessages: () => void;
}

export function Header({
  roomId,
  peers,
  myProfile,
  connectionStatus,
  onOpenRoomModal,
  onOpenProfileModal,
  onClearMessages,
}: HeaderProps) {
  const [copied, setCopied] = useState(false);
  const [showPeersList, setShowPeersList] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getStatusColor = () => {
    switch (connectionStatus) {
      case 'connected':
        return 'bg-emerald-500';
      case 'connecting':
        return 'bg-amber-500 animate-pulse';
      case 'disconnected':
        return 'bg-rose-500';
    }
  };

  return (
    <header className="h-16 px-4 border-b border-slate-800 bg-slate-900/90 backdrop-blur-md flex items-center justify-between select-none z-30">
      {/* Brand & Room selector */}
      <div className="flex items-center gap-3">
        {/* Ghost App Logo */}
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-600 to-indigo-500 flex items-center justify-center text-white shadow-lg shadow-brand-500/25">
            <svg
              className="w-5 h-5 fill-current"
              viewBox="0 0 24 24"
            >
              <path d="M12 2a8 8 0 0 0-8 8v11a1 1 0 0 0 1.6.8L8 19.5l2.4 2.3a1 1 0 0 0 1.2 0l2.4-2.3 2.4 2.3a1 1 0 0 0 1.6-.8V10a8 8 0 0 0-8-8zm-2.5 8a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z" />
            </svg>
          </div>
          <span className="font-bold text-base tracking-tight text-white hidden sm:inline">
            Ghost<span className="text-brand-400">Chat</span>
          </span>
        </div>

        {/* Room badge */}
        <button
          onClick={onOpenRoomModal}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800/80 hover:bg-slate-800 border border-slate-700/60 rounded-xl text-xs font-medium text-slate-200 transition ml-1"
          title="Switch room"
        >
          <Hash className="w-3.5 h-3.5 text-brand-400" />
          <span className="font-semibold text-white max-w-[120px] truncate">{roomId}</span>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400 ml-0.5" />
        </button>

        {/* Ephemeral pill */}
        <div
          className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-950/60 border border-slate-800 text-[11px] text-slate-400"
          title="No data is stored anywhere. Refresh or close tab to erase."
        >
          <Shield className="w-3 h-3 text-emerald-400" />
          <span>Zero-Storage P2P</span>
        </div>
      </div>

      {/* Right controls */}
      <div className="flex items-center gap-2">
        {/* Copy Invite Link */}
        <button
          onClick={handleCopy}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700/60 text-slate-200 hover:text-white rounded-xl text-xs font-medium transition"
          title="Copy room invite link"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Share2 className="w-3.5 h-3.5" />}
          <span className="hidden sm:inline">{copied ? 'Link Copied!' : 'Share Room'}</span>
        </button>

        {/* Online peers popup toggle */}
        <div className="relative">
          <button
            onClick={() => setShowPeersList(!showPeersList)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-800/80 hover:bg-slate-800 border border-slate-700/60 rounded-xl text-xs font-medium text-slate-300 transition"
            title="Connected peers in room"
          >
            <span className={`w-2 h-2 rounded-full ${getStatusColor()}`} />
            <Users className="w-3.5 h-3.5 text-slate-400" />
            <span>{peers.length + 1}</span>
          </button>

          {/* Peers popover dropdown */}
          {showPeersList && (
            <div
              className="absolute right-0 mt-2 w-56 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl p-3 z-50 animate-slide-up"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Room Members ({peers.length + 1})
              </div>
              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {/* Self */}
                <div className="flex items-center gap-2 p-1.5 rounded-lg bg-slate-800/50">
                  <div
                    className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white"
                    style={{ backgroundColor: myProfile.avatarColor }}
                  >
                    {myProfile.name.slice(0, 1)}
                  </div>
                  <span className="text-xs text-white font-medium truncate flex-1">
                    {myProfile.name}
                  </span>
                  <span className="text-[10px] text-brand-400 font-semibold">(You)</span>
                </div>

                {/* Other peers */}
                {peers.map((peer) => (
                  <div key={peer.peerId} className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-slate-800/30">
                    <div
                      className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white"
                      style={{ backgroundColor: peer.avatarColor }}
                    >
                      {peer.name.slice(0, 1)}
                    </div>
                    <span className="text-xs text-slate-200 truncate">{peer.name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Clear screen */}
        <button
          onClick={onClearMessages}
          className="p-2 text-slate-400 hover:text-red-400 hover:bg-slate-800/60 rounded-xl transition"
          title="Clear chat screen"
        >
          <Trash2 className="w-4 h-4" />
        </button>

        {/* Profile Avatar Chip */}
        <button
          onClick={onOpenProfileModal}
          className="flex items-center gap-2 p-1 pl-1.5 pr-2 bg-slate-800/80 hover:bg-slate-800 border border-slate-700/60 rounded-xl transition group"
          title="Edit display name and avatar"
        >
          <div
            className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white shadow-sm"
            style={{ backgroundColor: myProfile.avatarColor }}
          >
            {myProfile.name.slice(0, 1).toUpperCase()}
          </div>
          <span className="text-xs font-medium text-slate-200 group-hover:text-white max-w-[80px] truncate hidden md:inline">
            {myProfile.name}
          </span>
        </button>
      </div>
    </header>
  );
}
