export interface LinkedFileHandle extends FileSystemFileHandle {
  queryPermission?: (desc?: { mode?: 'read' | 'readwrite' }) => Promise<PermissionState>;
  requestPermission?: (desc?: { mode?: 'read' | 'readwrite' }) => Promise<PermissionState>;
}

interface FilePickerAcceptType {
  description?: string;
  accept: Record<string, string[]>;
}

interface WindowWithFilePickers extends Window {
  showSaveFilePicker?: (options?: {
    suggestedName?: string;
    types?: FilePickerAcceptType[];
  }) => Promise<LinkedFileHandle>;
  showOpenFilePicker?: (options?: {
    multiple?: boolean;
    types?: FilePickerAcceptType[];
  }) => Promise<LinkedFileHandle[]>;
}

const BACKUP_FILE_TYPES: FilePickerAcceptType[] = [
  {
    description: 'ملف النسخة الاحتياطية (JSON)',
    accept: { 'application/json': ['.json'] },
  },
];

export function isTopLevelWindow(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self === window.top;
  } catch {
    return false;
  }
}

export function supportsSaveFilePicker(): boolean {
  return (
    typeof window !== 'undefined' &&
    isTopLevelWindow() &&
    typeof (window as WindowWithFilePickers).showSaveFilePicker === 'function'
  );
}

export function supportsOpenFilePicker(): boolean {
  return (
    typeof window !== 'undefined' &&
    isTopLevelWindow() &&
    typeof (window as WindowWithFilePickers).showOpenFilePicker === 'function'
  );
}

export type WriteHandleResult = 'written' | 'permission_denied' | 'not_found' | 'failed';

export async function writeJsonToLinkedHandle(
  handle: LinkedFileHandle,
  jsonText: string,
  requestIfNeeded: boolean
): Promise<WriteHandleResult> {
  try {
    if (typeof handle.queryPermission === 'function') {
      let perm = await handle.queryPermission({ mode: 'readwrite' });
      if (perm !== 'granted') {
        if (!requestIfNeeded || typeof handle.requestPermission !== 'function') {
          return 'permission_denied';
        }
        perm = await handle.requestPermission({ mode: 'readwrite' });
        if (perm !== 'granted') {
          return 'permission_denied';
        }
      }
    }

    const writable = await handle.createWritable();
    await writable.write(jsonText);
    await writable.close();
    return 'written';
  } catch (err) {
    const name = (err as { name?: string } | null)?.name;
    if (name === 'NotFoundError') return 'not_found';
    if (name === 'NotAllowedError') return 'permission_denied';
    return 'failed';
  }
}

export function triggerJsonBlobDownload(jsonText: string, filename = 'mind-games-backup.json'): void {
  const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function pickSaveBackupFileHandle(): Promise<
  | { status: 'picked'; handle: LinkedFileHandle }
  | { status: 'cancelled' }
  | { status: 'unsupported' }
> {
  if (!supportsSaveFilePicker()) {
    return { status: 'unsupported' };
  }
  const picker = (window as WindowWithFilePickers).showSaveFilePicker!;
  try {
    const handle = await picker({
      suggestedName: 'mind-games-backup.json',
      types: BACKUP_FILE_TYPES,
    });
    return { status: 'picked', handle };
  } catch (err) {
    const name = (err as { name?: string } | null)?.name;
    if (name === 'AbortError') return { status: 'cancelled' };
    return { status: 'unsupported' };
  }
}

export async function pickOpenBackupFileHandle(): Promise<
  | { status: 'picked'; handle: LinkedFileHandle }
  | { status: 'cancelled' }
  | { status: 'unsupported' }
> {
  if (!supportsOpenFilePicker()) {
    return { status: 'unsupported' };
  }
  const picker = (window as WindowWithFilePickers).showOpenFilePicker!;
  try {
    const handles = await picker({
      multiple: false,
      types: BACKUP_FILE_TYPES,
    });
    const handle = handles[0];
    if (!handle) return { status: 'cancelled' };
    return { status: 'picked', handle };
  } catch (err) {
    const name = (err as { name?: string } | null)?.name;
    if (name === 'AbortError') return { status: 'cancelled' };
    return { status: 'unsupported' };
  }
}
