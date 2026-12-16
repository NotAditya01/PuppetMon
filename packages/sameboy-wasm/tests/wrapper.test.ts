import assert from 'node:assert/strict';
import test from 'node:test';
import { createSameBoy } from '../src/index.ts';

function makeValidTestRom(size = 32768): Uint8Array {
  const rom = new Uint8Array(size);
  const title = 'TESTROM';
  for (let i = 0; i < title.length; i += 1) {
    rom[0x0134 + i] = title.charCodeAt(i);
  }
  let checksum = 0;
  for (let addr = 0x0134; addr <= 0x014c; addr += 1) {
    checksum = (checksum - rom[addr] - 1) & 0xff;
  }
  rom[0x014d] = checksum;
  return rom;
}

test('creates and destroys an emulator instance cleanly without retaining it', async () => {
  const sb = await createSameBoy();
  assert.equal(sb.isDestroyed, false);

  sb.destroy();
  assert.equal(sb.isDestroyed, true);

  assert.throws(() => sb.loadRom(makeValidTestRom()), /destroyed/i);
  sb.destroy();
});

test('loads a valid Game Boy ROM buffer locally', async () => {
  const sb = await createSameBoy();
  try {
    sb.loadRom(makeValidTestRom());
    assert.equal(sb.getLastError(), '');
  } finally {
    sb.destroy();
  }
});

test('rejects empty and malformed ROM payloads with visible error messages', async () => {
  const sb = await createSameBoy();
  try {
    assert.throws(() => sb.loadRom(new Uint8Array(0)), /empty/i);
    assert.throws(() => sb.loadRom(new Uint8Array(64)), /too small/i);
    assert.throws(() => sb.loadRom(new Uint8Array(512)), /checksum/i);
  } finally {
    sb.destroy();
  }
});
