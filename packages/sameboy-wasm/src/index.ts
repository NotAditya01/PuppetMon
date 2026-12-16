import type {
  SameBoyInstance,
  SameBoyModuleFactory,
  SameBoyWasmModule,
} from './index.d.ts';

const loadDefaultFactory = async (): Promise<SameBoyModuleFactory> => {
  const mod = await import('../dist/sameboy.js');
  return (mod.default ?? mod) as SameBoyModuleFactory;
};

export async function createSameBoy(
  factory?: SameBoyModuleFactory,
): Promise<SameBoyInstance> {
  const initModule = factory ?? (await loadDefaultFactory());
  const wasm: SameBoyWasmModule = await initModule();

  let instancePtr = wasm._sb_create();
  if (!instancePtr) {
    const errPtr = wasm._sb_get_last_error();
    const msg = errPtr ? wasm.UTF8ToString(errPtr) : 'Failed to create emulator instance';
    throw new Error(msg);
  }

  let destroyed = false;

  const getLastError = (): string => {
    const errPtr = wasm._sb_get_last_error();
    return errPtr ? wasm.UTF8ToString(errPtr) : '';
  };

  const loadRom = (bytes: Uint8Array): void => {
    if (destroyed || !instancePtr) {
      throw new Error('Emulator instance has been destroyed');
    }

    if (!(bytes instanceof Uint8Array) || bytes.byteLength === 0) {
      throw new Error('ROM file is empty');
    }

    const dataPtr = wasm._malloc(bytes.byteLength);
    if (!dataPtr) {
      throw new Error('Failed to allocate WASM memory for ROM');
    }

    try {
      wasm.HEAPU8.set(bytes, dataPtr);
      const rc = wasm._sb_load_rom(instancePtr, dataPtr, bytes.byteLength);
      if (rc !== 0) {
        throw new Error(getLastError() || 'Failed to load ROM');
      }
    } finally {
      wasm._free(dataPtr);
    }
  };

  const destroy = (): void => {
    if (destroyed || !instancePtr) {
      return;
    }
    wasm._sb_destroy(instancePtr);
    instancePtr = 0;
    destroyed = true;
  };

  return {
    get isDestroyed() {
      return destroyed;
    },
    loadRom,
    getLastError,
    destroy,
  };
}
