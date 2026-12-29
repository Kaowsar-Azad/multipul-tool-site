"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  Clock,
  Copy,
  Download,
  ExternalLink,
  File as FileIcon,
  Link2,
  Loader2,
  QrCode,
  RefreshCw,
  Send,
  ShieldCheck,
  Smartphone,
  Unlink,
  Upload,
  Wifi,
  X,
} from "lucide-react";
import {
  P2PTransferClient,
  clearSavedPair,
  formatBytes,
  generatePairingQrDataUrl,
  generateSixDigitCode,
  generateTrustedPairSecret,
  loadSavedPair,
  saveTrustedPair,
  type P2PConnectionStatus,
  type SavedTrustedPair,
  type TransferFeedItem,
} from "@/engines/p2pTransfer";

type TransferTab = "host" | "join";

interface QueuedOutgoingItem {
  id: string;
  kind: "text" | "file";
  text?: string;
  file?: File;
}

export function TransferWorkspace() {
  const [tab, setTab] = useState<TransferTab>("host");
  const [roomCode, setRoomCode] = useState<string>("");
  const [joinCode, setJoinCode] = useState<string>("");
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [savedPair, setSavedPair] = useState<SavedTrustedPair | null>(null);
  const [usingSavedAutoMode, setUsingSavedAutoMode] = useState(false);

  const [status, setStatus] = useState<P2PConnectionStatus>("idle");
  const [statusDetail, setStatusDetail] = useState<string>(
    "Generating your private 6-digit pairing code and QR..."
  );

  const [textDraft, setTextDraft] = useState("");
  const [queuedItems, setQueuedItems] = useState<QueuedOutgoingItem[]>([]);
  const [feed, setFeed] = useState<TransferFeedItem[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [sendingFile, setSendingFile] = useState(false);

  const clientRef = useRef<P2PTransferClient | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const sessionRoleRef = useRef<"host" | "guest">("host");
  const savedPairRef = useRef<SavedTrustedPair | null>(null);
  const flushingQueueRef = useRef(false);

  savedPairRef.current = savedPair;

  const upsertFileItem = useCallback((updated: TransferFeedItem) => {
    setFeed((prev) => {
      const idx = prev.findIndex((item) => item.id === updated.id);
      if (idx === -1) return [updated, ...prev];
      const next = [...prev];
      next[idx] = updated;
      return next;
    });
  }, []);

  const ensureClient = useCallback(() => {
    if (!clientRef.current) {
      clientRef.current = new P2PTransferClient({
        onStatusChange: (nextStatus, detail) => {
          setStatus(nextStatus);
          if (detail) setStatusDetail(detail);

          // When Host connects via 6-digit code/QR, exchange a persistent Trusted Pair secret automatically
          if (nextStatus === "connected" && sessionRoleRef.current === "host") {
            const existing = savedPairRef.current;
            const secret = existing?.secret || generateTrustedPairSecret();
            const pair: SavedTrustedPair = {
              secret,
              role: "host",
              pairedAt: Date.now(),
            };
            saveTrustedPair(pair);
            setSavedPair(pair);
            clientRef.current?.sendPairToken(secret);
          }
        },
        onPairTokenReceived: (secret) => {
          const pair: SavedTrustedPair = {
            secret,
            role: "guest",
            pairedAt: Date.now(),
          };
          saveTrustedPair(pair);
          setSavedPair(pair);
        },
        onTextReceived: (item) => {
          setFeed((prev) => [item, ...prev]);
        },
        onFileUpdate: (item) => {
          upsertFileItem(item);
        },
      });
    }
    return clientRef.current;
  }, [upsertFileItem]);

  const startHostSession = useCallback(async () => {
    sessionRoleRef.current = "host";
    setUsingSavedAutoMode(false);
    const code = generateSixDigitCode();
    setRoomCode(code);
    setTab("host");

    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const deepLink = `${origin}/transfer?code=${code}`;
    try {
      const qr = await generatePairingQrDataUrl(deepLink);
      setQrDataUrl(qr);
    } catch {
      setQrDataUrl("");
    }

    const client = ensureClient();
    await client.hostSession(code);
  }, [ensureClient]);

  const startTrustedAutoReconnect = useCallback(
    async (pair: SavedTrustedPair) => {
      sessionRoleRef.current = pair.role;
      setUsingSavedAutoMode(true);
      const client = ensureClient();
      if (pair.role === "host") {
        await client.hostTrustedSession(pair.secret);
      } else {
        await client.joinTrustedSession(pair.secret);
      }
    },
    [ensureClient]
  );

  const handleJoin = useCallback(
    async (overrideCode?: string) => {
      const target = (overrideCode ?? joinCode).replace(/\D/g, "");
      if (target.length !== 6) {
        setStatus("error");
        setStatusDetail("Enter a valid 6-digit code shown on the other device.");
        return;
      }
      sessionRoleRef.current = "guest";
      setUsingSavedAutoMode(false);
      const client = ensureClient();
      await client.joinSession(target);
    },
    [ensureClient, joinCode]
  );

  const handleForgetSavedDevice = useCallback(() => {
    clearSavedPair();
    setSavedPair(null);
    setUsingSavedAutoMode(false);
    void startHostSession();
  }, [startHostSession]);

  // Initial mount: deep-link ?code= takes priority, otherwise auto-reconnect saved pair, else fresh 6-digit room
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paramCode = params.get("code")?.replace(/\D/g, "") ?? "";
    const existingPair = loadSavedPair();
    if (existingPair) setSavedPair(existingPair);

    if (paramCode.length === 6) {
      setTab("join");
      setJoinCode(paramCode);
      void handleJoin(paramCode);
    } else if (existingPair) {
      void startTrustedAutoReconnect(existingPair);
    } else {
      void startHostSession();
    }

    return () => {
      clientRef.current?.destroy();
      clientRef.current?.revokeAllUrls();
      clientRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Guest auto-retry loop every 4s while waiting for remembered Host device to open /transfer
  useEffect(() => {
    if (
      !usingSavedAutoMode ||
      !savedPair ||
      savedPair.role !== "guest" ||
      status === "connected" ||
      status === "connecting"
    ) {
      return;
    }
    const timer = setInterval(() => {
      void clientRef.current?.joinTrustedSession(savedPair.secret);
    }, 4000);
    return () => clearInterval(timer);
  }, [usingSavedAutoMode, savedPair, status]);

  // Auto-flush any pre-queued text/files immediately once WebRTC connection opens
  useEffect(() => {
    if (status !== "connected" || queuedItems.length === 0 || flushingQueueRef.current) {
      return;
    }
    const client = clientRef.current;
    if (!client) return;

    flushingQueueRef.current = true;
    const toSend = [...queuedItems];
    setQueuedItems([]);

    void (async () => {
      setSendingFile(true);
      try {
        for (const item of toSend) {
          if (item.kind === "text" && item.text) {
            const sent = client.sendText(item.text);
            setFeed((prev) => [sent, ...prev]);
          } else if (item.kind === "file" && item.file) {
            await client.sendFile(item.file);
          }
        }
      } catch (err) {
        setStatus("error");
        setStatusDetail(err instanceof Error ? err.message : "Queued send failed.");
      } finally {
        setSendingFile(false);
        flushingQueueRef.current = false;
      }
    })();
  }, [status, queuedItems]);

  const isConnected = status === "connected";

  const handleSendText = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = textDraft.trim();
    if (!clean) return;

    if (!isConnected || !clientRef.current) {
      setQueuedItems((prev) => [
        ...prev,
        { id: `q-txt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, kind: "text", text: clean },
      ]);
      setTextDraft("");
      return;
    }

    try {
      const sent = clientRef.current.sendText(clean);
      setFeed((prev) => [sent, ...prev]);
      setTextDraft("");
    } catch (err) {
      setStatus("error");
      setStatusDetail(err instanceof Error ? err.message : "Could not send message.");
    }
  };

  const handleSendFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);

    if (!isConnected || !clientRef.current) {
      setQueuedItems((prev) => [
        ...prev,
        ...files.map((file) => ({
          id: `q-file-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          kind: "file" as const,
          file,
        })),
      ]);
      return;
    }

    setSendingFile(true);
    try {
      for (const file of files) {
        await clientRef.current.sendFile(file);
      }
    } catch (err) {
      setStatus("error");
      setStatusDetail(err instanceof Error ? err.message : "File transfer failed.");
    } finally {
      setSendingFile(false);
    }
  };

  const removeQueued = (id: string) => {
    setQueuedItems((prev) => prev.filter((item) => item.id !== id));
  };

  const copyValue = async (val: string, key: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedId(key);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  const formattedRoomCode =
    roomCode.length === 6 ? `${roomCode.slice(0, 3)} ${roomCode.slice(3)}` : "------";

  return (
    <div className="space-y-5">
      {/* 1. Connection & Pairing Header / Panel */}
      {isConnected ? (
        <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-success-border bg-success-soft px-4 py-3 text-xs font-semibold text-success">
          <span className="inline-flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-success animate-pulse" />
            <span>
              {statusDetail}
              {savedPair ? " • Device Remembered ✓" : ""}
            </span>
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {savedPair && (
              <button
                type="button"
                onClick={handleForgetSavedDevice}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-semibold text-foreground-secondary hover:text-destructive"
              >
                <Unlink className="h-3 w-3" aria-hidden="true" />
                <span>Forget Device</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => void startHostSession()}
              className="inline-flex items-center gap-1 rounded-lg bg-surface px-2.5 py-1 text-xs font-semibold text-foreground shadow-xs hover:bg-surface-subtle"
            >
              <RefreshCw className="h-3 w-3" aria-hidden="true" />
              <span>Pair Another</span>
            </button>
          </div>
        </div>
      ) : usingSavedAutoMode && savedPair ? (
        /* Remembered Device Auto-Reconnect Banner */
        <div className="studio-elevated overflow-hidden rounded-2xl">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-accent-soft/50 px-5 py-3.5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-accent text-white">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-bold text-foreground">
                  Saved Device — Auto-Reconnect Active
                </p>
                <p className="text-xs text-foreground-muted">{statusDetail}</p>
              </div>
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-accent-soft-border bg-surface px-3 py-1 font-mono text-xs font-semibold uppercase text-accent">
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              <span>{status}</span>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <p className="text-xs text-foreground-secondary">
              No code or QR needed — just open <strong className="text-foreground">/transfer</strong> on your paired device and both will connect automatically.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void startTrustedAutoReconnect(savedPair)}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-accent px-3.5 text-xs font-semibold text-white hover:bg-accent-hover"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Retry Now</span>
              </button>
              <button
                type="button"
                onClick={() => void startHostSession()}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-surface px-3 text-xs font-semibold text-foreground hover:bg-surface-subtle"
              >
                <QrCode className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                <span>Show Code / Pair New</span>
              </button>
              <button
                type="button"
                onClick={handleForgetSavedDevice}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-surface px-3 text-xs font-semibold text-foreground-muted hover:text-destructive"
              >
                <Unlink className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Forget Device</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* First-Time Pairing Studio Window (Saves Device Automatically on First Connect!) */
        <div className="studio-elevated overflow-hidden rounded-2xl">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface-subtle/60 px-4 py-3">
            <div className="inline-flex items-center gap-1 rounded-full border border-border bg-surface p-1">
              <button
                type="button"
                onClick={() => {
                  setTab("host");
                  if (!roomCode) void startHostSession();
                }}
                className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-all ${
                  tab === "host"
                    ? "bg-accent text-white shadow-xs"
                    : "text-foreground-muted hover:text-foreground"
                }`}
              >
                <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Show Code &amp; QR</span>
              </button>
              <button
                type="button"
                onClick={() => setTab("join")}
                className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-all ${
                  tab === "join"
                    ? "bg-accent text-white shadow-xs"
                    : "text-foreground-muted hover:text-foreground"
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Enter 6-Digit Code</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              {savedPair && (
                <button
                  type="button"
                  onClick={() => void startTrustedAutoReconnect(savedPair)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-accent-soft-border bg-accent-soft px-3 py-1 text-xs font-semibold text-accent hover:bg-accent hover:text-white"
                >
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Use Saved Device</span>
                </button>
              )}

              <div
                role="status"
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${
                  status === "error"
                    ? "border-destructive-border bg-destructive-soft text-destructive"
                    : "border-border bg-surface text-foreground-secondary"
                }`}
              >
                {status === "initializing" || status === "connecting" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" aria-hidden="true" />
                ) : status === "error" ? (
                  <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Wifi className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                )}
                <span className="font-mono uppercase">{status}</span>
              </div>
            </div>
          </div>

          {tab === "host" ? (
            <div className="grid gap-6 p-5 sm:p-7 md:grid-cols-12 md:items-center">
              <div className="space-y-4 md:col-span-7">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-foreground-muted">
                    One-Time Pairing Code (Auto-Remembered After Connect)
                  </p>
                  <p className="mt-1.5 font-mono text-4xl font-bold tracking-[0.2em] text-foreground sm:text-5xl">
                    {formattedRoomCode}
                  </p>
                  <p className="mt-2 text-xs text-foreground-muted">{statusDetail}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void copyValue(roomCode, "code")}
                    disabled={!roomCode}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-on-primary transition-opacity hover:opacity-90"
                  >
                    {copiedId === "code" ? (
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>{copiedId === "code" ? "Copied" : "Copy Code"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const url = `${window.location.origin}/transfer?code=${roomCode}`;
                      void copyValue(url, "link");
                    }}
                    disabled={!roomCode}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 text-xs font-semibold text-foreground-secondary hover:bg-surface-subtle hover:text-foreground"
                  >
                    {copiedId === "link" ? (
                      <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                    ) : (
                      <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>{copiedId === "link" ? "Link Copied" : "Copy Link"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void startHostSession()}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 text-xs font-semibold text-foreground-secondary hover:bg-surface-subtle hover:text-foreground"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Refresh</span>
                  </button>
                </div>
              </div>

              <div className="dot-surface flex flex-col items-center justify-center rounded-2xl border border-border p-5 md:col-span-5">
                {qrDataUrl ? (
                  <div className="rounded-2xl bg-white p-3 shadow-md ring-1 ring-black/5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={qrDataUrl}
                      alt={`QR code to connect to pairing room ${roomCode}`}
                      width={180}
                      height={180}
                      className="h-[180px] w-[180px]"
                    />
                  </div>
                ) : (
                  <div className="flex h-[180px] w-[180px] items-center justify-center rounded-2xl bg-surface text-xs text-foreground-muted">
                    Generating QR...
                  </div>
                )}
                <p className="mt-2.5 text-xs font-medium text-foreground-muted">
                  Pair once — auto-reconnects next time
                </p>
              </div>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleJoin();
              }}
              className="mx-auto max-w-md space-y-4 px-6 py-9 text-center"
            >
              <label
                htmlFor="p2p-join-code"
                className="block text-sm font-bold text-foreground"
              >
                Enter the 6-digit code shown on your other device
              </label>
              <input
                id="p2p-join-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="482910"
                className="h-14 w-full rounded-xl border border-border-strong bg-surface-subtle/60 px-4 text-center font-mono text-2xl font-bold tracking-[0.25em] text-foreground placeholder:tracking-normal placeholder:font-sans placeholder:text-base placeholder:font-normal placeholder:text-foreground-muted focus:border-accent focus:bg-surface"
              />
              <p className="text-xs text-foreground-muted">{statusDetail}</p>
              <button
                type="submit"
                disabled={joinCode.length !== 6 || status === "connecting"}
                className="btn-accent-glow inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
              >
                {status === "connecting" ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Connecting...</span>
                  </>
                ) : (
                  <span>Connect &amp; Remember Device</span>
                )}
              </button>
            </form>
          )}
        </div>
      )}

      {/* 2. Always-Visible Send Text, Send Files & Live Stream Studio */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <form onSubmit={handleSendText} className="studio-card rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-foreground">Send Text / Link</h2>
              {!isConnected && (
                <span className="inline-flex items-center gap-1 rounded-full bg-surface-subtle px-2 py-0.5 text-[10px] font-semibold text-foreground-muted">
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  Sends on connect
                </span>
              )}
            </div>
            <label htmlFor="p2p-text-input" className="sr-only">
              Message or URL to send
            </label>
            <textarea
              id="p2p-text-input"
              rows={3}
              value={textDraft}
              onChange={(e) => setTextDraft(e.target.value)}
              placeholder="Paste any URL, address, or text note..."
              className="mt-3 w-full rounded-xl border border-border bg-surface-subtle/50 p-3 text-sm text-foreground placeholder:text-foreground-muted focus:border-accent focus:bg-surface"
            />
            <button
              type="submit"
              disabled={!textDraft.trim()}
              className="btn-accent-glow mt-3 inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-45"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>{isConnected ? "Send Text Now" : "Queue Text (Sends on Connect)"}</span>
            </button>
          </form>

          <div className="studio-card rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-foreground">Send Files (Photo, PDF, Video)</h2>
              {!isConnected && (
                <span className="inline-flex items-center gap-1 rounded-full bg-surface-subtle px-2 py-0.5 text-[10px] font-semibold text-foreground-muted">
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  Auto-sends on connect
                </span>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="sr-only"
              onChange={(e) => {
                void handleSendFiles(e.target.files);
                e.target.value = "";
              }}
            />
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                void handleSendFiles(e.dataTransfer.files);
              }}
              className="dot-surface mt-3 flex flex-col items-center justify-center rounded-xl border border-dashed border-border-strong px-4 py-6 text-center"
            >
              <Upload className="h-5 w-5 text-accent" aria-hidden="true" />
              <p className="mt-2 text-xs font-semibold text-foreground">
                Drop photos, PDFs, or videos here
              </p>
              <button
                type="button"
                disabled={sendingFile}
                onClick={() => fileInputRef.current?.click()}
                className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-semibold text-on-primary hover:opacity-90 disabled:opacity-60"
              >
                {sendingFile ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    <span>Streaming...</span>
                  </>
                ) : (
                  <span>{isConnected ? "Choose Files to Send" : "Choose Files to Queue"}</span>
                )}
              </button>
            </div>
          </div>
        </div>

        <div className="studio-card space-y-4 rounded-2xl p-4 sm:p-5 lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-foreground">
              Transfer Stream ({feed.length})
            </h2>
            {queuedItems.length > 0 && (
              <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-semibold text-accent">
                {queuedItems.length} queued — waiting for peer
              </span>
            )}
          </div>

          {/* Pre-Connect Queued Items */}
          {queuedItems.length > 0 && (
            <ul className="space-y-2">
              {queuedItems.map((q) => (
                <li
                  key={q.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-accent-soft-border bg-accent-soft/40 px-3.5 py-2.5 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <Clock className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
                    <span className="truncate font-medium text-foreground">
                      {q.kind === "text"
                        ? q.text
                        : `${q.file?.name ?? "File"} (${formatBytes(q.file?.size ?? 0)})`}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeQueued(q.id)}
                    aria-label="Remove queued item"
                    className="rounded p-1 text-foreground-muted hover:text-destructive"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          {feed.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-surface-subtle/50 px-4 py-14 text-center text-xs leading-relaxed text-foreground-muted">
              {isConnected
                ? "Connected! Anything sent from either device appears here instantaneously."
                : "You can type text or choose files on the left right now — they will automatically send as soon as your second device pairs."}
            </div>
          ) : (
            <ul className="space-y-2.5">
              {feed.map((item) => {
                if (item.kind === "text") {
                  const isUrl = /^https?:\/\/\S+$/i.test(item.text.trim());
                  return (
                    <li
                      key={item.id}
                      className="rounded-xl border border-border bg-surface-subtle/40 p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] text-foreground-muted">
                        <span className="font-semibold uppercase">
                          {item.direction === "sent" ? "Sent" : "Received"}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {isUrl && (
                            <a
                              href={item.text.trim()}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex h-7 items-center gap-1 rounded-md border border-border bg-surface px-2 text-[11px] font-semibold text-accent hover:bg-accent-soft"
                            >
                              <ExternalLink className="h-3 w-3" aria-hidden="true" />
                              <span>Open</span>
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => void copyValue(item.text, item.id)}
                            className="inline-flex h-7 items-center gap-1 rounded-md border border-border bg-surface px-2 text-[11px] font-semibold text-foreground-secondary hover:text-foreground"
                          >
                            {copiedId === item.id ? (
                              <Check className="h-3 w-3 text-success" aria-hidden="true" />
                            ) : (
                              <Copy className="h-3 w-3" aria-hidden="true" />
                            )}
                            <span>{copiedId === item.id ? "Copied" : "Copy"}</span>
                          </button>
                        </div>
                      </div>
                      <p className="mt-1.5 whitespace-pre-wrap break-words text-sm text-foreground">
                        {item.text}
                      </p>
                    </li>
                  );
                }

                return (
                  <li
                    key={item.id}
                    className="rounded-xl border border-border bg-surface-subtle/40 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <FileIcon className="h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {item.fileName}
                          </p>
                          <p className="font-mono text-[11px] text-foreground-muted">
                            {item.direction === "sent" ? "Sent" : "Received"} •{" "}
                            {formatBytes(item.fileSize)} • {item.progress}%
                          </p>
                        </div>
                      </div>

                      {item.completed && item.downloadUrl && (
                        <a
                          href={item.downloadUrl}
                          download={item.fileName}
                          className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-accent px-3 text-xs font-semibold text-white hover:bg-accent-hover"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Save</span>
                        </a>
                      )}
                    </div>

                    {!item.completed && (
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-border">
                        <div
                          className="h-full bg-accent transition-all duration-150"
                          style={{ width: `${item.progress}%` }}
                        />
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {/* Subtle Honest Network Footnote */}
      <p className="text-center text-xs text-foreground-muted">
        Pair once to remember your device locally. Keep both browser tabs open during transfer — files move directly device-to-device via encrypted WebRTC with zero cloud storage.
      </p>
    </div>
  );
}
