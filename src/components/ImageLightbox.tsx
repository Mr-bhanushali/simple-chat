import { useState } from 'react';
import { X, Download, Copy, Check, ZoomIn, ZoomOut } from 'lucide-react';
import { copyImageToClipboard, formatBytes } from '../utils/identity';

interface ImageLightboxProps {
  src: string;
  name: string;
  size?: number;
  onClose: () => void;
}

export function ImageLightbox({ src, name, size, onClose }: ImageLightboxProps) {
  const [copied, setCopied] = useState(false);
  const [scale, setScale] = useState(1);

  const handleCopy = async () => {
    const success = await copyImageToClipboard(src);
    if (success) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = src;
    a.download = name || 'image.png';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 backdrop-blur-md p-4 animate-fade-in"
      onClick={onClose}
    >
      {/* Top action bar */}
      <div
        className="w-full max-w-4xl flex items-center justify-between pb-3 text-slate-200 border-b border-white/10"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-col truncate pr-4">
          <span className="font-medium text-sm text-slate-100 truncate">{name}</span>
          {size && <span className="text-xs text-slate-400">{formatBytes(size)}</span>}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setScale((s) => Math.max(0.5, s - 0.25))}
            className="p-2 hover:bg-white/10 rounded-lg text-slate-300 hover:text-white transition"
            title="Zoom Out"
          >
            <ZoomOut className="w-5 h-5" />
          </button>
          <button
            onClick={() => setScale((s) => Math.min(3, s + 0.25))}
            className="p-2 hover:bg-white/10 rounded-lg text-slate-300 hover:text-white transition"
            title="Zoom In"
          >
            <ZoomIn className="w-5 h-5" />
          </button>
          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-medium transition"
            title="Copy image to clipboard"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Copied!' : 'Copy Image'}</span>
          </button>
          <button
            onClick={handleDownload}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-xs font-medium transition"
            title="Download image"
          >
            <Download className="w-4 h-4" />
            <span>Download</span>
          </button>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white transition ml-2"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main Image */}
      <div
        className="flex-1 flex items-center justify-center overflow-auto p-4 max-w-5xl max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={src}
          alt={name}
          style={{ transform: `scale(${scale})`, transition: 'transform 0.15s ease' }}
          className="max-w-full max-h-[80vh] object-contain rounded-lg shadow-2xl select-none"
        />
      </div>
    </div>
  );
}
