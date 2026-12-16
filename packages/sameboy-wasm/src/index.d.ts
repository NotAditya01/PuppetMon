export type SameBoyPointer = number;

export interface SameBoyWasmModule {
  HEAPU8: Uint8Array;
  _malloc(size: number): SameBoyPointer;
  _free(ptr: SameBoyPointer): void;
  UTF8ToString(ptr: SameBoyPointer): string;
  _sb_create(): SameBoyPointer;
  _sb_destroy(instance: SameBoyPointer): void;
  _sb_get_last_error(): SameBoyPointer;
  _sb_load_rom(
    instance: SameBoyPointer,
    dataPtr: SameBoyPointer,
    size: number,
  ): number;
}

export interface SameBoyInstance {
  readonly isDestroyed: boolean;
  loadRom(bytes: Uint8Array): void;
  getLastError(): string;
  destroy(): void;
}

export type SameBoyModuleFactory = (
  moduleArg?: Record<string, unknown>,
) => Promise<SameBoyWasmModule>;

export declare function createSameBoy(
  factory?: SameBoyModuleFactory,
): Promise<SameBoyInstance>;
