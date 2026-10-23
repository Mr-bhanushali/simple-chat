export interface ChatAttachment {
  name: string;
  size: number;
  mimeType: string;
  dataUrl: string;
  dimensions?: {
    width: number;
    height: number;
  };
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderAvatarColor: string;
  timestamp: number;
  type: 'text' | 'image' | 'file' | 'system';
  text?: string;
  attachment?: ChatAttachment;
}

export interface PeerProfile {
  peerId: string;
  name: string;
  avatarColor: string;
}

export interface RoomInfo {
  roomId: string;
  peerCount: number;
  peers: PeerProfile[];
  connectionStatus: 'connecting' | 'connected' | 'disconnected';
}
