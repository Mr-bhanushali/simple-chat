import mqtt, { MqttClient } from 'mqtt';
import { Buffer } from 'buffer';
import { ChatMessage, PeerProfile } from '../types/chat';
import { generateId } from '../utils/identity';

export interface P2PEvents {
  onMessage: (message: ChatMessage) => void;
  onPeerJoin: (peerId: string) => void;
  onPeerLeave: (peerId: string) => void;
  onPeerProfile: (profile: PeerProfile) => void;
  onTyping: (data: { peerId: string; name: string; isTyping: boolean }) => void;
  onStatusChange: (status: 'connecting' | 'connected' | 'disconnected') => void;
}

// Enterprise-friendly Port 443 WebSocket MQTT broker
const MQTT_BROKER_URL = 'wss://public:public@public.cloud.shiftr.io';

export class P2PNetwork {
  private roomId: string;
  private client: MqttClient | null = null;
  private broadcastChannel: BroadcastChannel | null = null;
  private events: P2PEvents;
  private seenMessageIds: Set<string> = new Set();
  private selfPeerId: string;
  private isDestroyed = false;
  private baseTopic: string;

  constructor(roomId: string, events: P2PEvents) {
    this.roomId = roomId;
    this.events = events;
    this.selfPeerId = generateId();
    this.baseTopic = `ghostchat_v2/${this.roomId}`;
    this.init();
  }

  public getSelfPeerId(): string {
    return this.selfPeerId;
  }

  private init() {
    this.events.onStatusChange('connecting');

    // 1. Setup local cross-tab BroadcastChannel for 0ms same-device sync
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        this.broadcastChannel = new BroadcastChannel(`simple_chat_${this.roomId}`);
        this.broadcastChannel.onmessage = (event) => {
          const payload = event.data;
          if (!payload || !payload.kind) return;

          if (payload.kind === 'message') {
            this.handleIncomingChatMessage(payload.data);
          } else if (payload.kind === 'presence') {
            this.handleIncomingPresence(payload.data);
          } else if (payload.kind === 'typing') {
            this.events.onTyping(payload.data);
          }
        };
      }
    } catch (e) {
      console.warn('BroadcastChannel not available:', e);
    }

    // 2. Setup Direct Port 443 WebSocket Pub-Sub (No UDP/WebRTC, Works on Office/Corporate Networks)
    try {
      const clientId = `peer_${this.selfPeerId}_${Math.random().toString(36).substring(2, 7)}`;
      const willPayload = JSON.stringify({
        type: 'leave',
        peerId: this.selfPeerId,
      });

      this.client = mqtt.connect(MQTT_BROKER_URL, {
        clientId,
        clean: true,
        connectTimeout: 8000,
        reconnectPeriod: 2500,
        will: {
          topic: `${this.baseTopic}/presence`,
          payload: Buffer.from(willPayload),
          qos: 0,
          retain: false,
        },
      });

      this.client.on('connect', () => {
        if (this.isDestroyed || !this.client) return;
        this.events.onStatusChange('connected');

        // Subscribe to all topics in this room
        this.client.subscribe(`${this.baseTopic}/#`, { qos: 0 }, (err) => {
          if (err) {
            console.warn('Subscription error:', err);
          }
        });
      });

      this.client.on('message', (topic: string, messageBuffer: unknown) => {
        if (this.isDestroyed) return;
        try {
          const raw = typeof messageBuffer === 'string'
            ? messageBuffer
            : new TextDecoder().decode(messageBuffer as ArrayBufferView);
          const payload = JSON.parse(raw);

          if (topic.endsWith('/messages')) {
            this.handleIncomingChatMessage(payload);
          } else if (topic.endsWith('/presence')) {
            this.handleIncomingPresence(payload);
          } else if (topic.endsWith('/typing')) {
            if (payload.peerId !== this.selfPeerId) {
              this.events.onTyping(payload);
            }
          }
        } catch (err) {
          console.warn('Failed to parse incoming MQTT payload:', err);
        }
      });

      this.client.on('error', (err) => {
        console.warn('MQTT connection warning:', err);
      });

      this.client.on('offline', () => {
        if (!this.isDestroyed) {
          this.events.onStatusChange('connecting');
        }
      });
    } catch (err) {
      console.error('Failed to initialize MQTT connection:', err);
      this.events.onStatusChange('disconnected');
    }
  }

  private handleIncomingChatMessage(message: ChatMessage) {
    if (!message || !message.id) return;
    if (this.seenMessageIds.has(message.id)) return;

    this.markSeen(message.id);
    this.events.onMessage(message);
  }

  private handleIncomingPresence(data: { type: 'join' | 'respond' | 'leave'; profile?: PeerProfile; peerId?: string }) {
    if (!data) return;

    if (data.type === 'leave' && data.peerId) {
      if (data.peerId !== this.selfPeerId) {
        this.events.onPeerLeave(data.peerId);
      }
      return;
    }

    if (data.profile && data.profile.peerId !== this.selfPeerId) {
      this.events.onPeerProfile(data.profile);
      this.events.onPeerJoin(data.profile.peerId);

      // If someone just announced they joined, announce our presence back so they discover us
      if (data.type === 'join') {
        // useBroadcastPresence will be triggered by useChat
      }
    }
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

    // Cross-tab broadcast
    if (this.broadcastChannel) {
      try {
        this.broadcastChannel.postMessage({ kind: 'message', data: message });
      } catch (err) {
        console.warn('BroadcastChannel send error:', err);
      }
    }

    // Direct Port 443 WebSocket publish
    if (this.client && this.client.connected) {
      this.client.publish(`${this.baseTopic}/messages`, JSON.stringify(message), { qos: 0 });
    }
  }

  public broadcastPresence(profile: PeerProfile) {
    if (this.isDestroyed) return;

    const payload = {
      type: 'join',
      profile: {
        ...profile,
        peerId: this.selfPeerId,
      },
    };

    if (this.broadcastChannel) {
      try {
        this.broadcastChannel.postMessage({ kind: 'presence', data: payload });
      } catch (err) {
        console.warn('BroadcastChannel presence error:', err);
      }
    }

    if (this.client && this.client.connected) {
      this.client.publish(`${this.baseTopic}/presence`, JSON.stringify(payload), { qos: 0 });
    }
  }

  public broadcastTyping(isTyping: boolean, name: string) {
    if (this.isDestroyed) return;
    const data = { peerId: this.selfPeerId, name, isTyping };

    if (this.broadcastChannel) {
      try {
        this.broadcastChannel.postMessage({ kind: 'typing', data });
      } catch {
        // ignore
      }
    }

    if (this.client && this.client.connected) {
      this.client.publish(`${this.baseTopic}/typing`, JSON.stringify(data), { qos: 0 });
    }
  }

  public destroy() {
    this.isDestroyed = true;

    // Send leave notification
    if (this.client && this.client.connected) {
      try {
        const leaveMsg = JSON.stringify({ type: 'leave', peerId: this.selfPeerId });
        this.client.publish(`${this.baseTopic}/presence`, leaveMsg, { qos: 0 });
      } catch {
        // ignore
      }
    }

    if (this.broadcastChannel) {
      this.broadcastChannel.close();
      this.broadcastChannel = null;
    }

    if (this.client) {
      this.client.end(true);
      this.client = null;
    }
  }
}
