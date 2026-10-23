import { useState } from 'react';
import { X, Hash, ArrowRight } from 'lucide-react';

interface RoomModalProps {
  currentRoom: string;
  onSelectRoom: (room: string) => void;
  onClose: () => void;
}

const PRESET_ROOMS = ['lobby', 'lounge', 'dev-chat', 'random', 'gaming', 'study'];

export function RoomModal({ currentRoom, onSelectRoom, onClose }: RoomModalProps) {
  const [inputRoom, setInputRoom] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputRoom.trim()) return;
    onSelectRoom(inputRoom.trim());
    onClose();
  };

  const handleSelect = (room: string) => {
    onSelectRoom(room);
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
              <Hash className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-white">Join or Create Room</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">
              Room Code or Name
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                #
              </div>
              <input
                type="text"
                value={inputRoom}
                onChange={(e) => setInputRoom(e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, '-'))}
                placeholder="e.g. secret-squad"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-8 pr-10 py-2.5 text-sm text-white focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
                autoFocus
              />
              <button
                type="submit"
                disabled={!inputRoom.trim()}
                className="absolute inset-y-1 right-1 px-3 bg-brand-600 hover:bg-brand-500 disabled:opacity-30 disabled:hover:bg-brand-600 text-white rounded-lg text-xs font-medium transition flex items-center justify-center"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              Typing a new room creates it instantly. Anyone with the link can join.
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-2">
              Common Rooms
            </label>
            <div className="flex flex-wrap gap-2">
              {PRESET_ROOMS.map((room) => (
                <button
                  key={room}
                  type="button"
                  onClick={() => handleSelect(room)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition flex items-center gap-1 ${
                    currentRoom === room
                      ? 'bg-brand-500/20 text-brand-300 border border-brand-500/40'
                      : 'bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800'
                  }`}
                >
                  <span className="text-slate-500">#</span>
                  <span>{room}</span>
                </button>
              ))}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
