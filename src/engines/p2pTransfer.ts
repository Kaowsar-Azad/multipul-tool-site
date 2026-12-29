import type Peer from "peerjs";
import type { DataConnection } from "peerjs";

export type P2PConnectionStatus =
  | "idle"
  | "initializing"
  | "waiting"
  | "connecting"
  | "connected"
  | "disconnected"
  | "error";

export interface ReceivedTextItem {
  id: string;
  kind: "text";
  direction: "sent" | "received";
  text: string;
  timestamp: number;
}

export interface ReceivedFileItem {
  id: string;
  kind: "file";
  direction: "sent" | "received";
  fileName: string;
  fileSize: number;
  mimeType: string;
  progress: number;
  downloadUrl?: string;
  completed: boolean;
  timestamp: number;
}

export type TransferFeedItem = ReceivedTextItem | ReceivedFileItem;

type WirePacket =
  | {
      type: "pair-token";
      secret: string;
    }
  | {
      type: "text";
      id: string;
      text: string;
      timestamp: number;
    }
  | {
      type: "file-meta";
      transferId: string;
      fileName: string;
      fileSize: number;
      mimeType: string;
      totalChunks: number;
    }
  | {
      type: "file-chunk";
      transferId: string;
      index: number;
      data: ArrayBuffer | Uint8Array;
    };

const PEER_PREFIX = "localdesk-p2p-";
const TRUSTED_PREFIX = "localdesk-trusted-";
const TRUSTED_STORAGE_KEY = "localdesk_trusted_pair_v1";
const CHUNK_SIZE = 64 * 1024; // 64 KB safe WebRTC DataChannel chunk

export interface SavedTrustedPair {
  secret: string;
  role: "host" | "guest";
  pairedAt: number;
}

export function generateTrustedPairSecret(): string {
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    const bytes = new Uint8Array(12);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  }
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
}

export function loadSavedPair(): SavedTrustedPair | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(TRUSTED_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedTrustedPair>;
    if (
      typeof parsed.secret === "string" &&
      parsed.secret.length >= 12 &&
      (parsed.role === "host" || parsed.role === "guest")
    ) {
      return {
        secret: parsed.secret,
        role: parsed.role,
        pairedAt: typeof parsed.pairedAt === "number" ? parsed.pairedAt : Date.now(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveTrustedPair(pair: SavedTrustedPair): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(TRUSTED_STORAGE_KEY, JSON.stringify(pair));
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

export function clearSavedPair(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(TRUSTED_STORAGE_KEY);
  } catch {
    // ignore
  }
}

interface IncomingFileBuffer {
  fileName: string;
  fileSize: number;
  mimeType: string;
  totalChunks: number;
  chunks: Array<Uint8Array | null>;
  receivedCount: number;
}

export function generateSixDigitCode(): string {
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    const num = 100000 + ((arr[0] ?? 0) % 900000);
    return String(num);
  }
  return String(Math.floor(100000 + Math.random() * 900000));
}

export async function generatePairingQrDataUrl(targetUrl: string): Promise<string> {
  const QRCode = await import("qrcode");
  return QRCode.toDataURL(targetUrl, {
    width: 240,
    margin: 2,
    color: {
      dark: "#0f172a",
      light: "#ffffff",
    },
  });
}

export interface P2PEvents {
  onStatusChange: (status: P2PConnectionStatus, detail?: string) => void;
  onTextReceived: (item: ReceivedTextItem) => void;
  onFileUpdate: (item: ReceivedFileItem) => void;
  onPairTokenReceived?: (secret: string) => void;
}

export class P2PTransferClient {
  private peer: Peer | null = null;
  private connection: DataConnection | null = null;
  private incomingFiles = new Map<string, IncomingFileBuffer>();
  private events: P2PEvents;
  private createdUrls: string[] = [];

  constructor(events: P2PEvents) {
    this.events = events;
  }

  private async createPeerInstance(peerId?: string): Promise<Peer> {
    const { default: PeerCtor } = await import("peerjs");

    const customHost = process.env.NEXT_PUBLIC_PEER_HOST;
    const customPort = process.env.NEXT_PUBLIC_PEER_PORT
      ? Number(process.env.NEXT_PUBLIC_PEER_PORT)
      : undefined;
    const customPath = process.env.NEXT_PUBLIC_PEER_PATH;

    const options: Record<string, unknown> = {
      debug: 0,
      config: {
        iceServers: [
          { urls: "stun:stun.l.google.com:19302" },
          { urls: "stun:stun1.l.google.com:19302" },
          { urls: "stun:stun.cloudflare.com:3478" },
        ],
      },
    };

    if (customHost) {
      options.host = customHost;
      if (customPort) options.port = customPort;
      if (customPath) options.path = customPath;
      options.secure = true;
    }

    return peerId ? new PeerCtor(peerId, options) : new PeerCtor(options);
  }

  public async hostSession(code: string): Promise<void> {
    this.destroy();
    this.events.onStatusChange("initializing", "Setting up peer session...");

    const peerId = `${PEER_PREFIX}${code}`;
    const peer = await this.createPeerInstance(peerId);
    this.peer = peer;

    peer.on("open", () => {
      this.events.onStatusChange(
        "waiting",
        "Waiting for your second device to enter the 6-digit code or scan the QR."
      );
    });

    peer.on("connection", (conn) => {
      if (this.connection && this.connection.open) {
        this.connection.close();
      }
      this.attachConnection(conn);
    });

    peer.on("error", (err) => {
      const errType = (err as { type?: string }).type;
      if (errType === "unavailable-id") {
        this.events.onStatusChange(
          "error",
          "This code is momentarily in use. Click Generate New Code to refresh."
        );
        return;
      }
      this.events.onStatusChange(
        "error",
        err.message || "Signaling connection failed. Check your internet connection."
      );
    });

    peer.on("disconnected", () => {
      if (!this.connection?.open) {
        this.events.onStatusChange(
          "disconnected",
          "Signaling disconnected. Click Reset to create a fresh session."
        );
      }
    });
  }

  public async joinSession(code: string): Promise<void> {
    const cleanCode = code.replace(/\D/g, "");
    if (cleanCode.length !== 6) {
      this.events.onStatusChange("error", "Please enter a valid 6-digit pairing code.");
      return;
    }

    this.destroy();
    this.events.onStatusChange("connecting", `Connecting directly to room ${cleanCode}...`);

    const peer = await this.createPeerInstance();
    this.peer = peer;

    peer.on("open", () => {
      const conn = peer.connect(`${PEER_PREFIX}${cleanCode}`, {
        reliable: true,
        serialization: "binary",
      });
      this.attachConnection(conn);
    });

    peer.on("error", (err) => {
      const errType = (err as { type?: string }).type;
      if (errType === "peer-unavailable") {
        this.events.onStatusChange(
          "error",
          `No active device found for code ${cleanCode}. Make sure the other device has the page open.`
        );
        return;
      }
      this.events.onStatusChange(
        "error",
        err.message || "Could not connect to peer. Strict firewalls/NATs may block direct WebRTC."
      );
    });
  }

  public async hostTrustedSession(secret: string): Promise<void> {
    this.destroy();
    this.events.onStatusChange(
      "initializing",
      "Listening for your remembered device..."
    );

    const peer = await this.createPeerInstance(`${TRUSTED_PREFIX}${secret}`);
    this.peer = peer;

    peer.on("open", () => {
      this.events.onStatusChange(
        "waiting",
        "Remembered device ready — open /transfer on your other device to auto-connect."
      );
    });

    peer.on("connection", (conn) => {
      if (this.connection && this.connection.open) {
        this.connection.close();
      }
      this.attachConnection(conn);
    });

    peer.on("error", (err) => {
      const errType = (err as { type?: string }).type;
      if (errType === "unavailable-id") {
        this.events.onStatusChange(
          "waiting",
          "Another tab is already listening for this device."
        );
        return;
      }
      this.events.onStatusChange(
        "error",
        err.message || "Signaling connection interrupted."
      );
    });
  }

  public async joinTrustedSession(secret: string): Promise<void> {
    this.destroy();
    this.events.onStatusChange(
      "waiting",
      "Looking for your remembered device... open /transfer on your other device to auto-connect."
    );

    const peer = await this.createPeerInstance();
    this.peer = peer;

    peer.on("open", () => {
      const conn = peer.connect(`${TRUSTED_PREFIX}${secret}`, {
        reliable: true,
        serialization: "binary",
      });
      this.attachConnection(conn);
    });

    peer.on("error", (err) => {
      const errType = (err as { type?: string }).type;
      if (errType === "peer-unavailable") {
        this.events.onStatusChange(
          "waiting",
          "Waiting for your remembered device to open /transfer (auto-retrying)..."
        );
        return;
      }
      this.events.onStatusChange(
        "error",
        err.message || "Could not reach remembered device."
      );
    });
  }

  public sendPairToken(secret: string): void {
    if (!this.connection || !this.connection.open) return;
    const packet: WirePacket = { type: "pair-token", secret };
    this.connection.send(packet);
  }

  private attachConnection(conn: DataConnection): void {
    this.connection = conn;

    conn.on("open", () => {
      this.events.onStatusChange(
        "connected",
        "Direct P2P encrypted channel connected. Files transfer straight between devices."
      );
    });

    conn.on("data", (raw) => {
      this.handleIncomingPacket(raw as WirePacket);
    });

    conn.on("close", () => {
      this.events.onStatusChange("disconnected", "The other device disconnected.");
    });

    conn.on("error", (err) => {
      this.events.onStatusChange("error", err.message || "Data channel error.");
    });
  }

  private handleIncomingPacket(packet: WirePacket): void {
    if (!packet || typeof packet !== "object" || !("type" in packet)) return;

    if (packet.type === "pair-token") {
      if (typeof packet.secret === "string" && packet.secret.length >= 12) {
        this.events.onPairTokenReceived?.(packet.secret);
      }
      return;
    }

    if (packet.type === "text") {
      this.events.onTextReceived({
        id: packet.id,
        kind: "text",
        direction: "received",
        text: packet.text,
        timestamp: packet.timestamp || Date.now(),
      });
      return;
    }

    if (packet.type === "file-meta") {
      this.incomingFiles.set(packet.transferId, {
        fileName: packet.fileName,
        fileSize: packet.fileSize,
        mimeType: packet.mimeType,
        totalChunks: packet.totalChunks,
        chunks: new Array<Uint8Array | null>(packet.totalChunks).fill(null),
        receivedCount: 0,
      });

      this.events.onFileUpdate({
        id: packet.transferId,
        kind: "file",
        direction: "received",
        fileName: packet.fileName,
        fileSize: packet.fileSize,
        mimeType: packet.mimeType,
        progress: 0,
        completed: false,
        timestamp: Date.now(),
      });
      return;
    }

    if (packet.type === "file-chunk") {
      const buffer = this.incomingFiles.get(packet.transferId);
      if (!buffer) return;

      const bytes =
        packet.data instanceof Uint8Array
          ? packet.data
          : new Uint8Array(packet.data);

      if (buffer.chunks[packet.index] === null) {
        buffer.chunks[packet.index] = bytes;
        buffer.receivedCount += 1;
      }

      const progress = Math.min(
        100,
        Math.round((buffer.receivedCount / Math.max(1, buffer.totalChunks)) * 100)
      );

      if (buffer.receivedCount >= buffer.totalChunks) {
        const blobParts: BlobPart[] = buffer.chunks
          .filter((c): c is Uint8Array => c !== null)
          .map((c) => new Uint8Array(c));
        const blob = new Blob(blobParts, {
          type: buffer.mimeType || "application/octet-stream",
        });
        const downloadUrl = URL.createObjectURL(blob);
        this.createdUrls.push(downloadUrl);
        this.incomingFiles.delete(packet.transferId);

        this.events.onFileUpdate({
          id: packet.transferId,
          kind: "file",
          direction: "received",
          fileName: buffer.fileName,
          fileSize: buffer.fileSize,
          mimeType: buffer.mimeType,
          progress: 100,
          downloadUrl,
          completed: true,
          timestamp: Date.now(),
        });
      } else {
        this.events.onFileUpdate({
          id: packet.transferId,
          kind: "file",
          direction: "received",
          fileName: buffer.fileName,
          fileSize: buffer.fileSize,
          mimeType: buffer.mimeType,
          progress,
          completed: false,
          timestamp: Date.now(),
        });
      }
    }
  }

  public sendText(text: string): ReceivedTextItem {
    if (!this.connection || !this.connection.open) {
      throw new Error("Connect a second device first.");
    }
    const id = `txt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const timestamp = Date.now();

    const packet: WirePacket = {
      type: "text",
      id,
      text,
      timestamp,
    };

    this.connection.send(packet);

    return {
      id,
      kind: "text",
      direction: "sent",
      text,
      timestamp,
    };
  }

  public async sendFile(file: File): Promise<void> {
    if (!this.connection || !this.connection.open) {
      throw new Error("Connect a second device first.");
    }

    const conn = this.connection;
    const transferId = `file-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const totalChunks = Math.max(1, Math.ceil(file.size / CHUNK_SIZE));
    const timestamp = Date.now();

    const metaPacket: WirePacket = {
      type: "file-meta",
      transferId,
      fileName: file.name,
      fileSize: file.size,
      mimeType: file.type || "application/octet-stream",
      totalChunks,
    };
    conn.send(metaPacket);

    this.events.onFileUpdate({
      id: transferId,
      kind: "file",
      direction: "sent",
      fileName: file.name,
      fileSize: file.size,
      mimeType: file.type || "application/octet-stream",
      progress: 0,
      completed: false,
      timestamp,
    });

    for (let index = 0; index < totalChunks; index++) {
      if (!conn.open) {
        throw new Error("Connection closed during file transfer.");
      }

      const start = index * CHUNK_SIZE;
      const end = Math.min(file.size, start + CHUNK_SIZE);
      const chunkBuffer = await file.slice(start, end).arrayBuffer();

      // Backpressure guard so large files do not overflow WebRTC DataChannel buffer
      const dc = (conn as unknown as { dataChannel?: RTCDataChannel }).dataChannel;
      if (dc && dc.bufferedAmount > 4 * 1024 * 1024) {
        await new Promise((r) => setTimeout(r, 35));
      }

      const chunkPacket: WirePacket = {
        type: "file-chunk",
        transferId,
        index,
        data: chunkBuffer,
      };
      conn.send(chunkPacket);

      const progress = Math.min(100, Math.round(((index + 1) / totalChunks) * 100));
      this.events.onFileUpdate({
        id: transferId,
        kind: "file",
        direction: "sent",
        fileName: file.name,
        fileSize: file.size,
        mimeType: file.type || "application/octet-stream",
        progress,
        completed: index + 1 === totalChunks,
        timestamp,
      });
    }
  }

  public destroy(): void {
    this.incomingFiles.clear();
    if (this.connection) {
      try {
        this.connection.close();
      } catch {
        // ignore
      }
      this.connection = null;
    }
    if (this.peer) {
      try {
        this.peer.destroy();
      } catch {
        // ignore
      }
      this.peer = null;
    }
  }

  public revokeAllUrls(): void {
    for (const url of this.createdUrls) {
      URL.revokeObjectURL(url);
    }
    this.createdUrls = [];
  }
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const idx = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const val = bytes / Math.pow(1024, idx);
  return `${val >= 100 || idx === 0 ? val.toFixed(0) : val.toFixed(1)} ${units[idx]}`;
}
