import type { SortDirection, SortKey, Track } from '../types/audio';

export function sortTracks(
  list: Track[],
  sortKey: SortKey,
  sortDirection: SortDirection
): Track[] {
  if (sortKey === 'default') {
    return sortDirection === 'desc' ? [...list].reverse() : [...list];
  }

  const compareStrings = (a: string, b: string) =>
    a.localeCompare(b, undefined, { sensitivity: 'base', numeric: true });

  return [...list].sort((a, b) => {
    let cmp = 0;
    if (sortKey === 'title') {
      cmp = compareStrings(a.title || '', b.title || '');
    } else if (sortKey === 'artist') {
      cmp = compareStrings(a.artist || '', b.artist || '');
    } else if (sortKey === 'album') {
      cmp = compareStrings(a.album || '', b.album || '');
    } else if (sortKey === 'year') {
      const ya = parseInt(a.year || '0', 10) || 0;
      const yb = parseInt(b.year || '0', 10) || 0;
      cmp = ya - yb;
    } else if (sortKey === 'addedAt') {
      cmp = (a.addedAt || 0) - (b.addedAt || 0);
    } else if (sortKey === 'modifiedAt') {
      cmp = (a.modifiedAt || a.addedAt || 0) - (b.modifiedAt || b.addedAt || 0);
    } else if (sortKey === 'composer') {
      cmp = compareStrings(a.composer || a.artist || '', b.composer || b.artist || '');
    } else if (sortKey === 'albumArtist') {
      cmp = compareStrings(a.albumArtist || a.artist || '', b.albumArtist || b.artist || '');
    } else if (sortKey === 'duration') {
      cmp = (a.duration || 0) - (b.duration || 0);
    } else if (sortKey === 'playCount') {
      cmp = (a.playCount || 0) - (b.playCount || 0);
    }

    if (cmp === 0) {
      cmp = compareStrings(a.title || '', b.title || '');
    }
    return sortDirection === 'asc' ? cmp : -cmp;
  });
}

export function getSortKeyLabel(sortKey: SortKey): string {
  switch (sortKey) {
    case 'default':
      return 'Default';
    case 'artist':
      return 'Artist';
    case 'album':
      return 'Album';
    case 'year':
      return 'Year';
    case 'addedAt':
      return 'Date added';
    case 'modifiedAt':
      return 'Date modified';
    case 'composer':
      return 'Composer';
    case 'albumArtist':
      return 'Album artist';
    case 'title':
      return 'Title';
    case 'duration':
      return 'Time';
    case 'playCount':
      return 'Plays';
  }
}
