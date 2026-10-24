import { joinRoom, selfId } from '@trystero-p2p/nostr';
import type { Room, MessageAction } from '@trystero-p2p/nostr';
import { ChatMessage, PeerProfile } from '../types/chat';

export interface P2PEvents {
  onMessage: (message: ChatMessage) => void;
  onPeerJoin: (peerId: string) => void;
  onPeerLeave: (peerId: string) => void;
  onPeerProfile: (profile: PeerProfile) => void;
  onTyping: (data: { peerId: string; name: string; isTyping: boolean }) => void;
  onStatusChange: (status: 'connecting' | 'connected' | 'disconnected') => void;
}

const APP_ID = 'simple-ephemeral-chat-v1';

// Clean, high-reputation signaling relays running strictly on standard HTTPS/WSS Port 443
// Eliminates non-standard ports (8884, 8084) and stale/blocked community relays
const RELIABLE_443_RELAYS = [
  'wss://nos.lol',
  'wss://relay.primal.net',
  'wss://nostr.mom',
  'wss://relay.snort.social',
  'wss://purplerelay.com',
];

export class P2PNetwork {
  private roomId: string;
  private room: Room | null = null;
  private broadcastChannel: BroadcastChannel | null = null;
  private events: P2PEvents;
  private seenMessageIds: Set<string> = new Set();
  private chatAction: MessageAction<string> | null = null;
  private presenceAction: MessageAction<string> | null = null;
  private typingAction: MessageAction<string> | null = null;
  private isDestroyed = false;

  constructor(roomId: string, events: P2PEvents) {
    this.roomId = roomId;
    this.events = events;
    this.init();
  }

  public getSelfPeerId(): string {
    return selfId;
  }

  private init() {
    this.events.onStatusChange('connecting');

    // Setup local cross-tab BroadcastChannel for 0ms same-device sync
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        this.broadcastChannel = new BroadcastChannel(`simple_chat_${this.roomId}`);
        this.broadcastChannel.onmessage = (event) => {
          const payload = event.data;
          if (!payload || !payload.kind) return;

          if (payload.kind === 'message') {
            this.handleIncomingChatMessage(payload.data);
          } else if (payload.kind === 'presence') {
            this.events.onPeerProfile(payload.data);
          } else if (payload.kind === 'typing') {
            this.events.onTyping(payload.data);
          }
        };
      }
    } catch (e) {
      console.warn('BroadcastChannel not available:', e);
    }

    // Setup WebRTC Mesh using vetted Port 443 relays that work through corporate firewalls
    try {
      this.room = joinRoom(
        {
          appId: APP_ID,
          relayConfig: {
            urls: RELIABLE_443_RELAYS,
            warnOnRelayFailure: false,
          },
        },
        this.roomId
      );

      this.chatAction = this.room.makeAction<string>('chat', {
        onMessage: (rawString) => {
          try {
            const data: ChatMessage = JSON.parse(rawString);
            this.handleIncomingChatMessage(data);
          } catch (e) {
            console.error('Failed to parse chat message payload:', e);
          }
        },
      });

      this.presenceAction = this.room.makeAction<string>('presence', {
        onMessage: (rawString) => {
          try {
            const data: PeerProfile = JSON.parse(rawString);
            this.events.onPeerProfile(data);
          } catch (e) {
            console.error('Failed to parse presence payload:', e);
          }
        },
      });

      this.typingAction = this.room.makeAction<string>('typing', {
        onMessage: (rawString) => {
          try {
            const data: { peerId: string; name: string; isTyping: boolean } = JSON.parse(rawString);
            this.events.onTyping(data);
          } catch (e) {
            console.error('Failed to parse typing payload:', e);
          }
        },
      });

      this.room.onPeerJoin = (peerId: string) => {
        this.events.onPeerJoin(peerId);
        this.events.onStatusChange('connected');
      };

      this.room.onPeerLeave = (peerId: string) => {
        this.events.onPeerLeave(peerId);
      };

      this.events.onStatusChange('connected');
    } catch (err) {
      console.error('Failed to initialize WebRTC room:', err);
      this.events.onStatusChange('disconnected');
    }
  }

  private handleIncomingChatMessage(message: ChatMessage) {
    if (!message || !message.id) return;
    if (this.seenMessageIds.has(message.id)) return;

    this.markSeen(message.id);
    this.events.onMessage(message);
  }

  private markSeen(id: string) {
    this.seenMessageIds.add(id);
    if (this.seenMessageIds.size > 2000) {
      const firstEntry = this.seenMessageIds.values().next().value;
      if (firstEntry) this.seenMessageIds.delete(firstEntry);
    }
  }

  public broadcastMessage(message: ChatMessage) {
    if (this.isDestroyed) return;
    this.markSeen(message.id);

    // Broadcast across same-browser tabs
    if (this.broadcastChannel) {
      try {
        this.broadcastChannel.postMessage({ kind: 'message', data: message });
      } catch (err) {
        console.warn('BroadcastChannel send error:', err);
      }
    }

    // Broadcast across WebRTC mesh
    if (this.chatAction) {
      this.chatAction.send(JSON.stringify(message)).catch((err) => {
        console.warn('WebRTC broadcast error:', err);
      });
    }
  }

  public broadcastPresence(profile: PeerProfile) {
    if (this.isDestroyed) return;

    if (this.broadcastChannel) {
      try {
        this.broadcastChannel.postMessage({ kind: 'presence', data: profile });
      } catch (err) {
        console.warn('BroadcastChannel presence error:', err);
      }
    }

    if (this.presenceAction) {
      this.presenceAction.send(JSON.stringify(profile)).catch((err) => {
        console.warn('WebRTC presence error:', err);
      });
    }
  }

  public broadcastTyping(isTyping: boolean, name: string) {
    if (this.isDestroyed) return;
    const data = { peerId: this.getSelfPeerId(), name, isTyping };

    if (this.broadcastChannel) {
      try {
        this.broadcastChannel.postMessage({ kind: 'typing', data });
      } catch {
        // ignore
      }
    }

    if (this.typingAction) {
      this.typingAction.send(JSON.stringify(data)).catch(() => {});
    }
  }

  public destroy() {
    this.isDestroyed = true;
    if (this.broadcastChannel) {
      this.broadcastChannel.close();
      this.broadcastChannel = null;
    }
    if (this.room) {
      this.room.leave().catch(() => {});
      this.room = null;
    }
  }
}
