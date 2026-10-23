import { useState, useRef, useEffect, useCallback } from 'react';
import { Send, Paperclip, Image as ImageIcon, X, File, AlertCircle, Sparkles } from 'lucide-react';
import { ChatAttachment } from '../types/chat';
import { readFileAsAttachment, MAX_FILE_SIZE_BYTES } from '../utils/file';
import { formatBytes } from '../utils/identity';

interface MessageInputProps {
  onSendMessage: (text?: string, attachment?: ChatAttachment) => void;
  onTyping: (isTyping: boolean) => void;
}

export function MessageInput({ onSendMessage, onTyping }: MessageInputProps) {
  const [text, setText] = useState('');
  const [stagedAttachment, setStagedAttachment] = useState<ChatAttachment | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Auto-resize textarea as text grows
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 140)}px`;
    }
  }, [text]);

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setText(e.target.value);

    // Typing notification
    onTyping(true);
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      onTyping(false);
    }, 2000);
  };

  const handleProcessFile = useCallback(async (file: File) => {
    setErrorMsg(null);
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setErrorMsg(`File is too large (${(file.size / (1024 * 1024)).toFixed(1)}MB). Limit is 20MB.`);
      return;
    }

    try {
      const attachment = await readFileAsAttachment(file);
      setStagedAttachment(attachment);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load file');
    }
  }, []);

  // Clipboard Paste Listener (Handles Ctrl+V / Cmd+V of images and files)
  const handlePaste = useCallback(
    async (e: React.ClipboardEvent) => {
      const clipboardData = e.clipboardData;
      if (!clipboardData) return;

      const items = Array.from(clipboardData.items);
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            await handleProcessFile(file);
            return;
          }
        }
      }
    },
    [handleProcessFile]
  );

  // Global window paste listener so paste works even when input isn't strictly focused
  useEffect(() => {
    const handleGlobalPaste = async (e: ClipboardEvent) => {
      // Don't intercept if user is typing in some other input or modal
      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'INPUT' && document.activeElement !== textareaRef.current) return;

      const items = e.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
          const file = items[i].getAsFile();
          if (file) {
            e.preventDefault();
            await handleProcessFile(file);
            textareaRef.current?.focus();
            break;
          }
        }
      }
    };

    window.addEventListener('paste', handleGlobalPaste);
    return () => window.removeEventListener('paste', handleGlobalPaste);
  }, [handleProcessFile]);

  // Drag and Drop files
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      await handleProcessFile(file);
    }
  };

  const handleSend = () => {
    if (!text.trim() && !stagedAttachment) return;

    onSendMessage(text, stagedAttachment || undefined);

    setText('');
    setStagedAttachment(null);
    setErrorMsg(null);
    onTyping(false);

    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="p-4 bg-slate-900/90 backdrop-blur-md border-t border-slate-800 relative"
    >
      {/* Drag & Drop Visual Overlay */}
      {isDragging && (
        <div className="absolute inset-0 bg-brand-600/90 backdrop-blur-sm z-30 flex items-center justify-center text-white font-medium border-2 border-dashed border-white/60 m-2 rounded-xl animate-fade-in pointer-events-none">
          <div className="flex items-center gap-2">
            <ImageIcon className="w-6 h-6 animate-bounce" />
            <span>Drop image or file here to attach</span>
          </div>
        </div>
      )}

      {/* Error alert */}
      {errorMsg && (
        <div className="mb-3 px-3 py-2 bg-red-500/10 border border-red-500/30 rounded-xl text-xs text-red-300 flex items-center justify-between animate-fade-in">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button
            onClick={() => setErrorMsg(null)}
            className="p-1 hover:text-white transition"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Staged Attachment Preview */}
      {stagedAttachment && (
        <div className="mb-3 p-2 bg-slate-800/90 border border-slate-700/80 rounded-xl flex items-center justify-between gap-3 animate-slide-up">
          <div className="flex items-center gap-3 overflow-hidden">
            {stagedAttachment.mimeType.startsWith('image/') ? (
              <img
                src={stagedAttachment.dataUrl}
                alt="Attachment preview"
                className="w-12 h-12 rounded-lg object-cover border border-slate-700 flex-shrink-0"
              />
            ) : (
              <div className="w-12 h-12 rounded-lg bg-slate-700/50 flex items-center justify-center flex-shrink-0 text-slate-300">
                <File className="w-6 h-6 text-brand-400" />
              </div>
            )}
            <div className="min-w-0">
              <div className="text-xs font-medium text-white truncate max-w-xs sm:max-w-md">
                {stagedAttachment.name}
              </div>
              <div className="text-[11px] text-slate-400 flex items-center gap-2">
                <span>{formatBytes(stagedAttachment.size)}</span>
                <span className="text-brand-400 font-semibold">• Ready to send</span>
              </div>
            </div>
          </div>

          <button
            onClick={() => setStagedAttachment(null)}
            className="p-1.5 hover:bg-slate-700 rounded-lg text-slate-400 hover:text-white transition flex-shrink-0"
            title="Remove attachment"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Input area & buttons */}
      <div className="flex items-end gap-2 bg-slate-950/80 border border-slate-800 rounded-2xl p-1.5 focus-within:border-brand-500/60 focus-within:ring-2 focus-within:ring-brand-500/20 transition">
        {/* Hidden File Inputs */}
        <input
          type="file"
          ref={fileInputRef}
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.[0]) handleProcessFile(e.target.files[0]);
            e.target.value = '';
          }}
        />
        <input
          type="file"
          ref={imageInputRef}
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.[0]) handleProcessFile(e.target.files[0]);
            e.target.value = '';
          }}
        />

        {/* Action icons */}
        <div className="flex items-center gap-0.5 pb-1 pl-1">
          <button
            type="button"
            onClick={() => imageInputRef.current?.click()}
            className="p-2 text-slate-400 hover:text-brand-400 hover:bg-slate-800/60 rounded-xl transition"
            title="Attach Image"
          >
            <ImageIcon className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="p-2 text-slate-400 hover:text-brand-400 hover:bg-slate-800/60 rounded-xl transition"
            title="Attach Any File"
          >
            <Paperclip className="w-5 h-5" />
          </button>
        </div>

        {/* Text Input */}
        <textarea
          ref={textareaRef}
          value={text}
          onChange={handleTextChange}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          rows={1}
          placeholder="Type a message or paste images directly..."
          className="flex-1 bg-transparent border-0 text-sm text-slate-100 placeholder-slate-500 focus:outline-none resize-none py-2 px-2 max-h-36 leading-relaxed"
        />

        {/* Send Button */}
        <button
          type="button"
          onClick={handleSend}
          disabled={!text.trim() && !stagedAttachment}
          className={`p-2.5 rounded-xl font-medium transition flex items-center justify-center flex-shrink-0 ${
            text.trim() || stagedAttachment
              ? 'bg-brand-600 hover:bg-brand-500 text-white shadow-md shadow-brand-500/25 active:scale-95'
              : 'bg-slate-800/50 text-slate-600 cursor-not-allowed'
          }`}
          title="Send message (Enter)"
        >
          <Send className="w-4 h-4" />
        </button>
      </div>

      {/* Helpful Hint */}
      <div className="flex items-center justify-between text-[11px] text-slate-500 mt-2 px-1">
        <span className="flex items-center gap-1">
          <Sparkles className="w-3 h-3 text-brand-400" />
          <span>Paste images directly with <kbd className="px-1 py-0.5 bg-slate-800 rounded text-slate-400 font-mono text-[10px]">Ctrl+V</kbd> or <kbd className="px-1 py-0.5 bg-slate-800 rounded text-slate-400 font-mono text-[10px]">⌘V</kbd></span>
        </span>
        <span className="hidden sm:inline">Enter to send • Shift+Enter for newline</span>
      </div>
    </div>
  );
}
