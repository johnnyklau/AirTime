/**
 * Reads one of the files the app shares with the widget. A file that cannot be read, because it is
 * damaged, in an old shape, or the App Group is missing, counts as nothing saved and is removed, so
 * the app recovers instead of failing on every launch. Without the App Group the removal fails too,
 * and that is ignored: screens read during render, and the next read tries again.
 */
export function readOrRemove<T>(read: () => T | null, remove: () => void): T | null {
  try {
    return read();
  } catch {
    try {
      remove();
    } catch {
      // Nothing more to do until the App Group is back.
    }
    return null;
  }
}
