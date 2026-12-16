import { createSameBoy, type SameBoyInstance } from '@puppet-mon/sameboy-wasm';
import { type ChangeEvent, useEffect, useRef, useState } from 'react';

interface LoadedRomInfo {
  name: string;
  size: number;
}

const SUPPORTED_EXTENSIONS = ['.gb', '.gbc'];

const hasSupportedExtension = (filename: string): boolean => {
  const lower = filename.toLowerCase();
  return SUPPORTED_EXTENSIONS.some((ext) => lower.endsWith(ext));
};

export function App() {
  const instanceRef = useRef<SameBoyInstance | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [status, setStatus] = useState<'idle' | 'ready' | 'loaded'>('idle');
  const [romInfo, setRomInfo] = useState<LoadedRomInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const destroyEmulator = () => {
    if (instanceRef.current) {
      instanceRef.current.destroy();
      instanceRef.current = null;
    }
    setRomInfo(null);
    setStatus('idle');
  };

  useEffect(() => {
    return () => {
      if (instanceRef.current) {
        instanceRef.current.destroy();
        instanceRef.current = null;
      }
    };
  }, []);

  const ensureInstance = async (): Promise<SameBoyInstance> => {
    if (instanceRef.current && !instanceRef.current.isDestroyed) {
      return instanceRef.current;
    }
    const instance = await createSameBoy();
    instanceRef.current = instance;
    setStatus('ready');
    return instance;
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setError(null);
    setBusy(true);

    try {
      if (!hasSupportedExtension(file.name)) {
        throw new Error('Unsupported file type. Select a .gb or .gbc ROM file.');
      }

      if (file.size === 0) {
        throw new Error('Selected ROM file is empty (0 bytes).');
      }

      const buffer = await file.arrayBuffer();
      const bytes = new Uint8Array(buffer);

      const emulator = await ensureInstance();
      emulator.loadRom(bytes);

      setRomInfo({ name: file.name, size: bytes.byteLength });
      setStatus('loaded');
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to load the selected ROM.';
      setError(message);
      setRomInfo(null);
      setStatus(instanceRef.current && !instanceRef.current.isDestroyed ? 'ready' : 'idle');
    } finally {
      setBusy(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleCreateDestroyToggle = async () => {
    setError(null);
    if (instanceRef.current && !instanceRef.current.isDestroyed) {
      destroyEmulator();
      return;
    }

    setBusy(true);
    try {
      await ensureInstance();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to initialize emulator.';
      setError(message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="shell">
      <section className="card">
        <header className="header">
          <span className="badge">Local WASM · Offline</span>
          <h1>PuppetMon ROM Loader</h1>
          <p className="subtitle">
            Select a Game Boy or Game Boy Color ROM. Bytes stay in your browser and are
            never uploaded.
          </p>
        </header>

        <div className="controls">
          <label className="picker" htmlFor="rom-file-input">
            <span className="picker-title">Choose a .gb or .gbc file</span>
            <span className="picker-hint">Read locally via File.arrayBuffer()</span>
            <input
              ref={fileInputRef}
              id="rom-file-input"
              type="file"
              accept=".gb,.gbc"
              disabled={busy}
              onChange={handleFileChange}
            />
          </label>

          <button
            type="button"
            className="secondary-btn"
            disabled={busy}
            onClick={handleCreateDestroyToggle}
          >
            {status === 'idle' ? 'Create Emulator Instance' : 'Destroy Emulator Instance'}
          </button>
        </div>

        {error && (
          <div className="alert" role="alert">
            <strong>ROM Load Error:</strong> {error}
          </div>
        )}

        <dl className="status-grid">
          <div>
            <dt>Emulator State</dt>
            <dd data-testid="emulator-status">
              {status === 'idle' && 'Destroyed / Idle'}
              {status === 'ready' && 'Initialized (No ROM)'}
              {status === 'loaded' && 'ROM Loaded'}
            </dd>
          </div>
          <div>
            <dt>Loaded ROM</dt>
            <dd data-testid="loaded-rom">
              {romInfo ? `${romInfo.name} (${romInfo.size.toLocaleString()} bytes)` : 'None'}
            </dd>
          </div>
        </dl>
      </section>
    </main>
  );
}
