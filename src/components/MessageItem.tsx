import { useState, useRef, useEffect } from 'react';
import { Download, Copy, Check, Maximize2, FileText, FileArchive, FileCode, File, Music, Video, ChevronDown, ChevronUp } from 'lucide-react';
import { ChatMessage, PeerProfile } from '../types/chat';
import { formatBytes, formatTime, copyImageToClipboard } from '../utils/identity';

interface MessageItemProps {
  message: ChatMessage;
  myProfile: PeerProfile;
  onOpenLightbox: (src: string, name: string, size?: number) => void;
}

export function MessageItem({ message, myProfile, onOpenLightbox }: MessageItemProps) {
  const [copiedImage, setCopiedImage] = useState(false);
  const [copiedWholeMessage, setCopiedWholeMessage] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isClamped, setIsClamped] = useState(
    Boolean(message.text && message.text.split('\n').length > 7)
  );
  const textRef = useRef<HTMLParagraphElement>(null);
  const isSelf = message.senderId === myProfile.peerId;

  useEffect(() => {
    if (textRef.current && message.text) {
      const newlineCount = message.text.split('\n').length;
      if (newlineCount > 7 || textRef.current.scrollHeight > textRef.current.clientHeight + 2) {
        setIsClamped(true);
      }
    }
  }, [message.text]);

  // System notification
  if (message.type === 'system') {
    return (
      <div className="flex justify-center my-3 animate-fade-in">
        <span className="px-3 py-1 bg-slate-800/60 border border-slate-700/50 rounded-full text-xs text-slate-400 font-medium tracking-wide">
          {message.text}
        </span>
      </div>
    );
  }

  const handleCopyWholeMessage = async (e: React.MouseEvent) => {
    e.stopPropagation();

    // If message is purely an image with no text, copy the image to clipboard
    if (message.type === 'image' && message.attachment && !message.text) {
      const success = await copyImageToClipboard(message.attachment.dataUrl);
      if (success) {
        setCopiedWholeMessage(true);
        setTimeout(() => setCopiedWholeMessage(false), 2000);
        return;
      }
    }

    // Build complete text representation
    let textToCopy = message.text || '';
    if (message.attachment) {
      const attachInfo = `[${message.type === 'image' ? 'Image' : 'File'}: ${message.attachment.name} (${formatBytes(message.attachment.size)})]`;
      textToCopy = textToCopy ? `${textToCopy}\n${attachInfo}` : attachInfo;
    }

    if (!textToCopy) return;

    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopiedWholeMessage(true);
      setTimeout(() => setCopiedWholeMessage(false), 2000);
    } catch (err) {
      console.warn('Failed to copy whole message:', err);
    }
  };

  const handleCopyImage = async (e: React.MouseEvent, dataUrl: string) => {
    e.stopPropagation();
    const success = await copyImageToClipboard(dataUrl);
    if (success) {
      setCopiedImage(true);
      setTimeout(() => setCopiedImage(false), 2000);
    }
  };

  const handleDownloadFile = (e: React.MouseEvent, dataUrl: string, name: string) => {
    e.stopPropagation();
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const renderFileIcon = (mimeType: string, filename: string) => {
    const ext = filename.split('.').pop()?.toLowerCase() || '';
    if (mimeType.startsWith('audio/') || ['mp3', 'wav', 'ogg', 'm4a'].includes(ext)) {
      return <Music className="w-6 h-6 text-emerald-400" />;
    }
    if (mimeType.startsWith('video/') || ['mp4', 'webm', 'mov'].includes(ext)) {
      return <Video className="w-6 h-6 text-purple-400" />;
    }
    if (['zip', 'rar', 'tar', 'gz', '7z'].includes(ext)) {
      return <FileArchive className="w-6 h-6 text-amber-400" />;
    }
    if (['js', 'ts', 'jsx', 'tsx', 'py', 'json', 'html', 'css', 'go', 'rs', 'c', 'cpp'].includes(ext)) {
      return <FileCode className="w-6 h-6 text-cyan-400" />;
    }
    if (['pdf', 'doc', 'docx', 'txt', 'md'].includes(ext)) {
      return <FileText className="w-6 h-6 text-blue-400" />;
    }
    return <File className="w-6 h-6 text-slate-400" />;
  };

  const getInitials = (name: string) => {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <div
      className={`group flex items-start gap-3 my-3 animate-slide-up ${
        isSelf ? 'flex-row-reverse' : 'flex-row'
      }`}
    >
      {/* Avatar */}
      <div
        className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs text-white shadow-md flex-shrink-0 select-none"
        style={{ backgroundColor: message.senderAvatarColor || '#6366f1' }}
        title={message.senderName}
      >
        {getInitials(message.senderName)}
      </div>

      {/* Message bubble container */}
      <div className={`flex flex-col max-w-[85%] sm:max-w-[70%] ${isSelf ? 'items-end' : 'items-start'}`}>
        {/* Sender Name, Timestamp & Copy Button */}
        <div className={`flex items-center gap-2 mb-1 text-xs text-slate-400 ${isSelf ? 'flex-row-reverse' : ''}`}>
          <span className="font-semibold text-slate-300">
            {isSelf ? 'You' : message.senderName}
          </span>
          <span className="text-[10px] text-slate-500">{formatTime(message.timestamp)}</span>

          {/* Copy whole message button */}
          <button
            onClick={handleCopyWholeMessage}
            className="flex items-center gap-1 opacity-70 sm:opacity-0 sm:group-hover:opacity-100 hover:opacity-100 transition-all px-1.5 py-0.5 rounded text-[11px] text-slate-400 hover:text-white hover:bg-slate-800/80 active:scale-95"
            title="Copy entire message"
          >
            {copiedWholeMessage ? (
              <>
                <Check className="w-3 h-3 text-emerald-400" />
                <span className="text-[10px] text-emerald-400 font-medium">Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3 h-3" />
                <span className="text-[10px] hidden sm:inline">Copy</span>
              </>
            )}
          </button>
        </div>

        {/* Bubble */}
        <div
          className={`rounded-2xl p-3 shadow-md backdrop-blur-sm border transition ${
            isSelf
              ? 'bg-brand-600/90 text-white border-brand-500/50 rounded-tr-none'
              : 'bg-slate-800/90 text-slate-100 border-slate-700/60 rounded-tl-none'
          }`}
        >
          {/* Image Attachment */}
          {message.attachment && message.type === 'image' && (
            <div className="relative group/img mb-2 rounded-xl overflow-hidden bg-black/20 border border-white/10 max-w-sm">
              <img
                src={message.attachment.dataUrl}
                alt={message.attachment.name}
                className="max-h-72 w-auto object-cover cursor-pointer hover:opacity-95 transition"
                onClick={() =>
                  onOpenLightbox(
                    message.attachment!.dataUrl,
                    message.attachment!.name,
                    message.attachment?.size
                  )
                }
              />

              {/* Overlay action buttons */}
              <div className="absolute top-2 right-2 flex items-center gap-1.5 opacity-0 group-hover/img:opacity-100 transition-opacity bg-black/60 backdrop-blur-md p-1 rounded-lg">
                <button
                  onClick={(e) => handleCopyImage(e, message.attachment!.dataUrl)}
                  className="p-1.5 hover:bg-white/20 rounded text-slate-200 hover:text-white transition"
                  title="Copy image to clipboard"
                >
                  {copiedImage ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                </button>
                <button
                  onClick={(e) => handleDownloadFile(e, message.attachment!.dataUrl, message.attachment!.name)}
                  className="p-1.5 hover:bg-white/20 rounded text-slate-200 hover:text-white transition"
                  title="Download image"
                >
                  <Download className="w-4 h-4" />
                </button>
                <button
                  onClick={() =>
                    onOpenLightbox(
                      message.attachment!.dataUrl,
                      message.attachment!.name,
                      message.attachment?.size
                    )
                  }
                  className="p-1.5 hover:bg-white/20 rounded text-slate-200 hover:text-white transition"
                  title="Full size preview"
                >
                  <Maximize2 className="w-4 h-4" />
                </button>
              </div>

              {/* Image metadata */}
              <div className="px-2 py-1 bg-black/40 text-[11px] text-slate-300 flex justify-between items-center">
                <span className="truncate max-w-[180px]">{message.attachment.name}</span>
                <span>{formatBytes(message.attachment.size)}</span>
              </div>
            </div>
          )}

          {/* File Attachment */}
          {message.attachment && message.type === 'file' && (
            <div
              className={`flex items-center gap-3 p-3 rounded-xl border mb-2 transition ${
                isSelf
                  ? 'bg-brand-700/60 border-brand-400/30'
                  : 'bg-slate-900/80 border-slate-700/60'
              }`}
            >
              <div className="p-2.5 rounded-lg bg-black/25 flex-shrink-0">
                {renderFileIcon(message.attachment.mimeType, message.attachment.name)}
              </div>
              <div className="flex-1 min-w-0 pr-2">
                <div className="text-sm font-medium truncate text-white" title={message.attachment.name}>
                  {message.attachment.name}
                </div>
                <div className="text-xs text-slate-300/80">{formatBytes(message.attachment.size)}</div>
              </div>
              <button
                onClick={(e) => handleDownloadFile(e, message.attachment!.dataUrl, message.attachment!.name)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg text-xs font-medium transition flex-shrink-0"
                title="Download file"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download</span>
              </button>
            </div>
          )}

          {/* Text content */}
          {message.text && (
            <div className="flex flex-col">
              <p
                ref={textRef}
                style={
                  !isExpanded
                    ? {
                        display: '-webkit-box',
                        WebkitLineClamp: 7,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }
                    : undefined
                }
                className="text-sm leading-relaxed whitespace-pre-wrap break-words selection:bg-white/20"
              >
                {message.text}
              </p>

              {isClamped && (
                <button
                  type="button"
                  onClick={() => setIsExpanded(!isExpanded)}
                  className={`mt-2 flex items-center gap-1 text-xs font-medium self-start transition py-0.5 px-1.5 rounded ${
                    isSelf
                      ? 'text-brand-100 hover:text-white hover:bg-brand-500/30'
                      : 'text-brand-400 hover:text-brand-300 hover:bg-slate-700/50'
                  }`}
                >
                  <span>{isExpanded ? 'Show less' : 'Show more'}</span>
                  {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
