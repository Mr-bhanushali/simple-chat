import { useState } from 'react';
import { X, RefreshCw, Check, User } from 'lucide-react';
import { PeerProfile } from '../types/chat';
import { AVATAR_COLORS, generateRandomName } from '../utils/identity';

interface ProfileModalProps {
  currentProfile: PeerProfile;
  onSave: (name: string, avatarColor: string) => void;
  onClose: () => void;
}

export function ProfileModal({ currentProfile, onSave, onClose }: ProfileModalProps) {
  const [name, setName] = useState(currentProfile.name);
  const [color, setColor] = useState(currentProfile.avatarColor);

  const handleRandomize = () => {
    setName(generateRandomName());
    const randomColor = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
    setColor(randomColor);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave(name.trim(), color);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden p-6 animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-brand-500/10 text-brand-400">
              <User className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-white">Your Ephemeral Identity</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="mt-5 space-y-5">
          {/* Avatar Preview */}
          <div className="flex items-center gap-4 p-4 rounded-xl bg-slate-950/60 border border-slate-800/80">
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center text-xl font-bold text-white shadow-lg transition-colors"
              style={{ backgroundColor: color }}
            >
              {name.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="text-sm font-semibold text-white">{name || 'Anonymous'}</div>
              <div className="text-xs text-slate-400 mt-0.5">Visible to everyone in the room</div>
            </div>
          </div>

          {/* Name input */}
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">
              Display Name
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={name}
                maxLength={30}
                onChange={(e) => setName(e.target.value)}
                className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
                placeholder="Enter a display name"
                required
              />
              <button
                type="button"
                onClick={handleRandomize}
                className="p-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl transition flex items-center justify-center"
                title="Generate Random Identity"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Color palette */}
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-2">
              Avatar Color
            </label>
            <div className="flex flex-wrap gap-2.5">
              {AVATAR_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`w-8 h-8 rounded-full transition-transform flex items-center justify-center ${
                    color === c ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-slate-900' : 'hover:scale-105'
                  }`}
                  style={{ backgroundColor: c }}
                >
                  {color === c && <Check className="w-4 h-4 text-white stroke-[3]" />}
                </button>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-white transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-brand-600 hover:bg-brand-500 active:scale-95 text-white rounded-xl text-xs font-medium shadow-md shadow-brand-500/20 transition"
            >
              Save Profile
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
