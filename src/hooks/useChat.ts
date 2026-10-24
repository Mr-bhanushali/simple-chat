import { useState, useEffect, useRef, useCallback } from 'react';
import { ChatMessage, PeerProfile, ChatAttachment } from '../types/chat';
import { P2PNetwork } from '../services/p2p';
import { generateId, generateRandomName, getRandomColor } from '../utils/identity';

function getInitialRoom(): string {
  if (typeof window !== 'undefined') {
    const hash = window.location.hash.replace(/^#\/?/, '').trim();
    if (hash) return hash;
  }
  return 'lobby';
}

function getInitialProfile(): PeerProfile {
  try {
    const saved = sessionStorage.getItem('ghostchat_profile');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed.name && parsed.avatarColor) return parsed;
    }
  } catch {
    // ignore
  }

  const newProfile: PeerProfile = {
    peerId: generateId(),
    name: generateRandomName(),
    avatarColor: getRandomColor(),
  };

  try {
    sessionStorage.setItem('ghostchat_profile', JSON.stringify(newProfile));
  } catch {
    // ignore
  }

  return newProfile;
}

export function useChat() {
  const [roomId, setRoomId] = useState<string>(getInitialRoom);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [peers, setPeers] = useState<Map<string, PeerProfile>>(new Map());
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'disconnected'>('connecting');
  const [myProfile, setMyProfile] = useState<PeerProfile>(getInitialProfile);
  const [typingUsers, setTypingUsers] = useState<Map<string, string>>(new Map()); // peerId -> name

  const p2pRef = useRef<P2PNetwork | null>(null);
  const typingTimeoutRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const myProfileRef = useRef(myProfile);
  myProfileRef.current = myProfile;

  // Listen to hash changes in URL
  useEffect(() => {
    const handleHashChange = () => {
      const newRoom = getInitialRoom();
      setRoomId((current) => (current !== newRoom ? newRoom : current));
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Update hash when room changes
  const switchRoom = useCallback((newRoom: string) => {
    const sanitized = newRoom.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '-').replace(/-+/g, '-');
    const finalRoom = sanitized || 'lobby';
    window.location.hash = `#${finalRoom}`;
    setRoomId(finalRoom);
  }, []);

  // Initialize P2P network whenever roomId changes
  useEffect(() => {
    // Reset ephemeral messages and peers when switching rooms
    setMessages([]);
    setPeers(new Map());
    setTypingUsers(new Map());

    const network = new P2PNetwork(roomId, {
      onMessage: (message) => {
        setMessages((prev) => [...prev, message]);
      },
      onPeerJoin: (_peerId) => {
        // Send our presence immediately to the newly joined peer
        network.broadcastPresence({
          ...myProfileRef.current,
          peerId: network.getSelfPeerId(),
        });
      },
      onPeerLeave: (peerId) => {
        setPeers((prev) => {
          const next = new Map(prev);
          const peer = next.get(peerId);
          if (peer) {
            // Post ephemeral system notice
            setMessages((m) => [
              ...m,
              {
                id: generateId(),
                senderId: 'system',
                senderName: 'System',
                senderAvatarColor: '#64748b',
                timestamp: Date.now(),
                type: 'system',
                text: `${peer.name} left the room`,
              },
            ]);
            next.delete(peerId);
          }
          return next;
        });

        // Clear typing status if leaving
        setTypingUsers((prev) => {
          const next = new Map(prev);
          next.delete(peerId);
          return next;
        });
      },
      onPeerProfile: (profile) => {
        if (!profile || !profile.peerId || profile.peerId === network.getSelfPeerId()) return;

        setPeers((prev) => {
          const next = new Map(prev);
          const isNew = !next.has(profile.peerId);
          next.set(profile.peerId, profile);

          if (isNew) {
            // Post ephemeral system message for peer join
            setMessages((m) => [
              ...m,
              {
                id: generateId(),
                senderId: 'system',
                senderName: 'System',
                senderAvatarColor: '#64748b',
                timestamp: Date.now(),
                type: 'system',
                text: `${profile.name} joined the room`,
              },
            ]);
          }
          return next;
        });
      },
      onTyping: ({ peerId, name, isTyping }) => {
        if (peerId === network.getSelfPeerId()) return;

        setTypingUsers((prev) => {
          const next = new Map(prev);
          if (isTyping) {
            next.set(peerId, name);
          } else {
            next.delete(peerId);
          }
          return next;
        });

        // Auto expire typing indicator after 3 seconds
        if (isTyping) {
          const existing = typingTimeoutRef.current.get(peerId);
          if (existing) clearTimeout(existing);

          const timeout = setTimeout(() => {
            setTypingUsers((prev) => {
              const next = new Map(prev);
              next.delete(peerId);
              return next;
            });
            typingTimeoutRef.current.delete(peerId);
          }, 3500);

          typingTimeoutRef.current.set(peerId, timeout);
        }
      },
      onStatusChange: (status) => {
        setConnectionStatus(status);
      },
    });

    p2pRef.current = network;

    // Broadcast initial presence after a short delay for network setup
    const timer = setTimeout(() => {
      network.broadcastPresence({
        ...myProfileRef.current,
        peerId: network.getSelfPeerId(),
      });
    }, 500);

    // Periodic heartbeat so peers stay discovered across corporate networks
    const heartbeat = setInterval(() => {
      if (p2pRef.current) {
        p2pRef.current.broadcastPresence({
          ...myProfileRef.current,
          peerId: p2pRef.current.getSelfPeerId(),
        });
      }
    }, 12000);

    return () => {
      clearTimeout(timer);
      clearInterval(heartbeat);
      network.destroy();
      p2pRef.current = null;
    };
  }, [roomId]);

  const updateProfile = useCallback((name: string, avatarColor: string) => {
    const updated = { ...myProfileRef.current, name, avatarColor };
    setMyProfile(updated);
    try {
      sessionStorage.setItem('ghostchat_profile', JSON.stringify(updated));
    } catch {
      // ignore
    }

    if (p2pRef.current) {
      p2pRef.current.broadcastPresence({
        ...updated,
        peerId: p2pRef.current.getSelfPeerId(),
      });
    }
  }, []);

  const sendMessage = useCallback((text?: string, attachment?: ChatAttachment) => {
    if (!text?.trim() && !attachment) return;

    let msgType: ChatMessage['type'] = 'text';
    if (attachment) {
      msgType = attachment.mimeType.startsWith('image/') ? 'image' : 'file';
    }

    const message: ChatMessage = {
      id: generateId(),
      senderId: p2pRef.current?.getSelfPeerId() || myProfile.peerId,
      senderName: myProfile.name,
      senderAvatarColor: myProfile.avatarColor,
      timestamp: Date.now(),
      type: msgType,
      text: text?.trim(),
      attachment,
    };

    // Add locally immediately
    setMessages((prev) => [...prev, message]);

    // Broadcast to all peers
    if (p2pRef.current) {
      p2pRef.current.broadcastMessage(message);
    }
  }, [myProfile]);

  const sendTypingStatus = useCallback((isTyping: boolean) => {
    if (p2pRef.current) {
      p2pRef.current.broadcastTyping(isTyping, myProfile.name);
    }
  }, [myProfile.name]);

  const clearMessages = useCallback(() => {
    setMessages([]);
  }, []);

  return {
    roomId,
    switchRoom,
    messages,
    peers: Array.from(peers.values()),
    connectionStatus,
    myProfile,
    updateProfile,
    sendMessage,
    sendTypingStatus,
    typingUsers: Array.from(typingUsers.values()),
    clearMessages,
  };
}
