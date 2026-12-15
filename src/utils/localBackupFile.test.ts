import test from 'node:test';
import assert from 'node:assert/strict';
import { writeJsonToLinkedHandle, type LinkedFileHandle } from './localBackupFile';

function createMockHandle(opts: {
  initialPerm?: PermissionState;
  requestedPerm?: PermissionState;
  throwOnCreate?: string;
}) {
  let written = '';
  let closed = false;
  let requestedCount = 0;

  const handle = {
    kind: 'file',
    name: 'mind-games-backup.json',
    async queryPermission() {
      return opts.initialPerm ?? 'granted';
    },
    async requestPermission() {
      requestedCount++;
      return opts.requestedPerm ?? 'granted';
    },
    async createWritable() {
      if (opts.throwOnCreate) {
        const err = new Error(opts.throwOnCreate);
        err.name = opts.throwOnCreate;
        throw err;
      }
      return {
        async write(data: string) {
          written += data;
        },
        async close() {
          closed = true;
        },
      };
    },
  } as unknown as LinkedFileHandle;

  return {
    handle,
    getWritten: () => written,
    isClosed: () => closed,
    getRequestedCount: () => requestedCount,
  };
}

test('writeJsonToLinkedHandle overwrites file when readwrite permission is granted', async () => {
  const mock = createMockHandle({ initialPerm: 'granted' });
  const res = await writeJsonToLinkedHandle(mock.handle, '{"hello":1}', true);
  assert.equal(res, 'written');
  assert.equal(mock.getWritten(), '{"hello":1}');
  assert.equal(mock.isClosed(), true);
  assert.equal(mock.getRequestedCount(), 0);
});

test('writeJsonToLinkedHandle requests permission when prompt and requestIfNeeded=true', async () => {
  const mock = createMockHandle({ initialPerm: 'prompt', requestedPerm: 'granted' });
  const res = await writeJsonToLinkedHandle(mock.handle, '{"hello":2}', true);
  assert.equal(res, 'written');
  assert.equal(mock.getWritten(), '{"hello":2}');
  assert.equal(mock.getRequestedCount(), 1);
});

test('writeJsonToLinkedHandle skips prompt during background sync when requestIfNeeded=false', async () => {
  const mock = createMockHandle({ initialPerm: 'prompt' });
  const res = await writeJsonToLinkedHandle(mock.handle, '{"hello":3}', false);
  assert.equal(res, 'permission_denied');
  assert.equal(mock.getWritten(), '');
  assert.equal(mock.getRequestedCount(), 0);
});

test('writeJsonToLinkedHandle returns not_found when linked file was deleted on disk', async () => {
  const mock = createMockHandle({ initialPerm: 'granted', throwOnCreate: 'NotFoundError' });
  const res = await writeJsonToLinkedHandle(mock.handle, '{}', true);
  assert.equal(res, 'not_found');
});
