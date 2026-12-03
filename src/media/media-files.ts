import { Directory, File, Paths } from 'expo-file-system';

import { type Database, findUnreferencedMedia } from '@/core';

/** Every media file lives under this folder of the app's document folder, which iCloud backup includes. */
const mediaFolder = 'media';

/** Where each kind of picked file is stored, and the extension it gets when the picker gives none. */
const storedKinds = {
  video: { folder: `${mediaFolder}/videos`, fallbackExtension: '.mov' },
  photo: { folder: `${mediaFolder}/photos`, fallbackExtension: '.jpg' },
};

export class NotEnoughSpaceError extends Error {
  constructor(
    readonly neededBytes: number,
    readonly freeBytes: number,
  ) {
    super(`Needs ${neededBytes} bytes, and ${freeBytes} bytes are free.`);
  }
}

export function mediaUri(relativePath: string): string {
  return new File(Paths.document, relativePath).uri;
}

/**
 * Copies a video the picker exported into app storage and returns its path relative to the document
 * folder. Save the Source Video only after this returns. Throws `NotEnoughSpaceError` when the phone
 * has no room for the copy.
 */
export function storePickedVideo(pickedUri: string): Promise<string> {
  return storePickedFile(pickedUri, 'video');
}

/**
 * Copies a photo the picker exported into app storage and returns its path relative to the document
 * folder. Save it on the Exercise only after this returns. Throws `NotEnoughSpaceError` when the phone
 * has no room for the copy.
 */
export function storePickedPhoto(pickedUri: string): Promise<string> {
  return storePickedFile(pickedUri, 'photo');
}

/** Copies under a temporary name, then renames into place, so a crash leaves only a `.partial` file. */
async function storePickedFile(pickedUri: string, kind: keyof typeof storedKinds): Promise<string> {
  const { folder: folderPath, fallbackExtension } = storedKinds[kind];
  const picked = new File(pickedUri);
  const freeBytes = Paths.availableDiskSpace;
  if (picked.size > freeBytes) throw new NotEnoughSpaceError(picked.size, freeBytes);

  const folder = new Directory(Paths.document, folderPath);
  folder.create({ intermediates: true, idempotent: true });
  const name = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  const partial = new File(folder, `${name}.partial`);
  try {
    await picked.copy(partial);
  } catch (error) {
    deleteQuietly(partial);
    if (picked.size > Paths.availableDiskSpace) {
      throw new NotEnoughSpaceError(picked.size, Paths.availableDiskSpace);
    }
    throw error;
  }
  const fileName = `${name}${picked.extension.toLowerCase() || fallbackExtension}`;
  partial.rename(fileName);
  deleteQuietly(picked);
  return `${folderPath}/${fileName}`;
}

/**
 * Deletes every file under the media folder that no saved row refers to, such as the leftovers of
 * an add that crashed before it saved. Run it once at launch, before the user can start an add.
 * A delete that fails is tried again on the next launch.
 */
export function deleteUnreferencedMedia(db: Database): void {
  const root = new Directory(Paths.document, mediaFolder);
  if (!root.exists) return;
  const stored = new Map<string, File>();
  collectFiles(root, mediaFolder, stored);
  for (const path of findUnreferencedMedia(db, [...stored.keys()])) {
    deleteQuietly(stored.get(path));
  }
}

function collectFiles(folder: Directory, folderPath: string, into: Map<string, File>): void {
  for (const entry of folder.list()) {
    const path = `${folderPath}/${entry.name}`;
    if (entry instanceof Directory) collectFiles(entry, path, into);
    else into.set(path, entry);
  }
}

function deleteQuietly(file: File | undefined): void {
  try {
    if (file?.exists) file.delete();
  } catch {
    // The launch cleanup deletes a media file later, and iOS clears the picker's cache.
  }
}
