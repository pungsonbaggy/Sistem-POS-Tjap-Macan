import type { PosDatabaseSnapshot } from '../types/pos';

const CHANNEL_NAME = 'tjap-macan-pos-realtime-v2';

export interface SyncEnvelope {
  type: 'SNAPSHOT_UPDATED' | 'NEW_KIOSK_ORDER';
  senderId: string;
  sentAt: number;
  queueNo?: string;
  paymentMethod?: 'cash' | 'qris';
  total?: number;
  snapshot: PosDatabaseSnapshot;
}

const TAB_ID = `tab-${Math.random().toString(36).slice(2, 9)}`;

let sharedChannel: BroadcastChannel | null = null;

function getChannel(): BroadcastChannel | null {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') {
    return null;
  }
  if (!sharedChannel) {
    sharedChannel = new BroadcastChannel(CHANNEL_NAME);
  }
  return sharedChannel;
}

export function broadcastPosUpdate(
  snapshot: PosDatabaseSnapshot,
  meta?: { type?: SyncEnvelope['type']; queueNo?: string; paymentMethod?: 'cash' | 'qris'; total?: number }
): void {
  const channel = getChannel();
  if (!channel) return;
  const envelope: SyncEnvelope = {
    type: meta?.type ?? 'SNAPSHOT_UPDATED',
    senderId: TAB_ID,
    sentAt: Date.now(),
    queueNo: meta?.queueNo,
    paymentMethod: meta?.paymentMethod,
    total: meta?.total,
    snapshot,
  };
  try {
    channel.postMessage(envelope);
  } catch {
    // Ignore channel errors if browser restricts BroadcastChannel
  }
}

export function subscribePosUpdates(onMessage: (env: SyncEnvelope) => void): () => void {
  const channel = getChannel();

  const handleBroadcast = (event: MessageEvent<SyncEnvelope>) => {
    const env = event.data;
    if (!env || env.senderId === TAB_ID || !env.snapshot) return;
    onMessage(env);
  };

  const handleStorage = (event: StorageEvent) => {
    if (event.key !== 'tjap_macan_pos_snapshot_v1' || !event.newValue) return;
    try {
      const parsed = JSON.parse(event.newValue) as PosDatabaseSnapshot;
      if (parsed && Array.isArray(parsed.menus)) {
        onMessage({
          type: 'SNAPSHOT_UPDATED',
          senderId: 'storage-event',
          sentAt: Date.now(),
          snapshot: parsed,
        });
      }
    } catch {
      // Ignore malformed storage value
    }
  };

  channel?.addEventListener('message', handleBroadcast);
  window.addEventListener('storage', handleStorage);

  return () => {
    channel?.removeEventListener('message', handleBroadcast);
    window.removeEventListener('storage', handleStorage);
  };
}

/**
 * Plays a pleasant two-tone café notification chime in Admin Cashier tab
 * whenever a customer submits a new Self-Ordering Kiosk order.
 */
export function playOrderChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const notes = [880, 1174.66]; // A5 -> D6 chime
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.16, now + idx * 0.14 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 0.32);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.34);
    });
  } catch {
    // Browser autoplay policies may block sound before user interaction
  }
}
