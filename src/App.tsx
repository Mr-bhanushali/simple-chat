import { useState } from 'react';
import { useChat } from './hooks/useChat';
import { Header } from './components/Header';
import { MessageList } from './components/MessageList';
import { MessageInput } from './components/MessageInput';
import { ProfileModal } from './components/ProfileModal';
import { RoomModal } from './components/RoomModal';
import { ImageLightbox } from './components/ImageLightbox';

export function App() {
  const {
    roomId,
    switchRoom,
    messages,
    peers,
    connectionStatus,
    myProfile,
    updateProfile,
    sendMessage,
    sendTypingStatus,
    typingUsers,
    clearMessages,
  } = useChat();

  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showRoomModal, setShowRoomModal] = useState(false);
  const [lightboxData, setLightboxData] = useState<{ src: string; name: string; size?: number } | null>(null);

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-slate-950 font-sans text-slate-100">
      {/* Top Header */}
      <Header
        roomId={roomId}
        peers={peers}
        myProfile={myProfile}
        connectionStatus={connectionStatus}
        onOpenRoomModal={() => setShowRoomModal(true)}
        onOpenProfileModal={() => setShowProfileModal(true)}
        onClearMessages={clearMessages}
      />

      {/* Main Message Stream */}
      <MessageList
        messages={messages}
        myProfile={myProfile}
        roomId={roomId}
        typingUsers={typingUsers}
        onOpenLightbox={(src, name, size) => setLightboxData({ src, name, size })}
      />

      {/* Bottom Message Input */}
      <MessageInput
        onSendMessage={sendMessage}
        onTyping={sendTypingStatus}
      />

      {/* Profile Configuration Modal */}
      {showProfileModal && (
        <ProfileModal
          currentProfile={myProfile}
          onSave={updateProfile}
          onClose={() => setShowProfileModal(false)}
        />
      )}

      {/* Room Switcher Modal */}
      {showRoomModal && (
        <RoomModal
          currentRoom={roomId}
          onSelectRoom={switchRoom}
          onClose={() => setShowRoomModal(false)}
        />
      )}

      {/* Image Preview Lightbox */}
      {lightboxData && (
        <ImageLightbox
          src={lightboxData.src}
          name={lightboxData.name}
          size={lightboxData.size}
          onClose={() => setLightboxData(null)}
        />
      )}
    </div>
  );
}

export default App;
