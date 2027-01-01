import type { VirtualFolderInfo } from '@jellyfin/sdk/lib/generated-client/models/virtual-folder-info';

import type { FederationPeer, FederationSyncItem } from '../types/federation';

const pad = (value: number) => value.toString().padStart(2, '0');

/** Gets a name such as "Movie (2001)" or "Show S01E02 - Episode". */
export const getItemTitle = (item: FederationSyncItem) => {
    const name = item.Name || '';
    if (item.Type === 'Movie') {
        return item.ProductionYear ? `${name} (${item.ProductionYear})` : name;
    }

    const number = item.IndexNumber == null ? '' : `S${pad(item.ParentIndexNumber ?? 0)}E${pad(item.IndexNumber)}`;
    const prefix = [ item.SeriesName, number ].filter(Boolean).join(' ');
    return [ prefix, name ].filter(Boolean).join(' - ');
};

export const getSkippedCount = (peer: FederationPeer) => (
    Object.values(peer.LastSyncSummary?.SkippedCounts || {}).reduce((sum, count) => sum + count, 0)
);

/** Gets the names of the libraries that contain a folder. */
export const getLibraryNames = (folders: VirtualFolderInfo[], path: string) => (
    folders.filter(folder => folder.Locations?.includes(path)).map(folder => folder.Name || '')
);
