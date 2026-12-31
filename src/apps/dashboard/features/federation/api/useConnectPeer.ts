import type { Api } from '@jellyfin/sdk';
import type { CollectionTypeOptions } from '@jellyfin/sdk/lib/generated-client/models/collection-type-options';
import type { VirtualFolderInfo } from '@jellyfin/sdk/lib/generated-client/models/virtual-folder-info';
import { getLibraryStructureApi } from '@jellyfin/sdk/lib/utils/api/library-structure-api';
import { getScheduledTaskApi } from '@jellyfin/sdk/lib/utils/api/scheduled-task-api';
import { useMutation } from '@tanstack/react-query';

import { invalidateVirtualFolders } from 'apps/dashboard/features/libraries/api/invalidateVirtualFolders';
import { useApi } from 'hooks/useApi';
import { queryClient } from 'utils/query/queryClient';

import { NEW_LIBRARY, SYNC_TASK_KEY } from '../constants';
import type { AddFederationPeerRequest, FederationPeer } from '../types/federation';
import { getRequestConfig, PEERS_URL } from './request';
import { QUERY_KEY } from './usePeers';

export interface ConnectPeerParams {
    request: AddFederationPeerRequest
    /** The name of an existing library, NEW_LIBRARY, or an empty string to not add the content. */
    movieLibrary: string
    showLibrary: string
    newMovieLibraryName: string
    newShowLibraryName: string
}

const addToLibrary = async (
    api: Api,
    folders: VirtualFolderInfo[],
    path: string,
    library: string,
    newName: string,
    collectionType: CollectionTypeOptions,
    refreshLibrary: boolean
) => {
    if (!library || folders.some(folder => folder.Locations?.includes(path))) return;

    const libraryApi = getLibraryStructureApi(api);
    if (library === NEW_LIBRARY) {
        await libraryApi.addVirtualFolder({
            name: newName,
            collectionType,
            refreshLibrary,
            addVirtualFolderDto: { LibraryOptions: { PathInfos: [ { Path: path } ] } }
        });
    } else {
        await libraryApi.addMediaPath({
            mediaPathDto: { Name: library, PathInfo: { Path: path } },
            refreshLibrary
        });
    }
};

/** Starts the sync. The server queues a library scan if anything changed. */
export const startSync = async (api: Api) => {
    const tasks = await getScheduledTaskApi(api).getTasks();
    const taskId = tasks.data.find(task => task.Key === SYNC_TASK_KEY)?.Id;
    if (taskId) {
        await getScheduledTaskApi(api).startTask({ taskId });
    }
};

const connectPeer = async (api: Api, params: ConnectPeerParams) => {
    const { data: peer } = await api.axiosInstance.post<FederationPeer>(
        api.getUri(PEERS_URL),
        params.request,
        getRequestConfig(api)
    );

    // Every step can be repeated, so submitting again after an error is safe
    const { data: folders } = await getLibraryStructureApi(api).getVirtualFolders();
    // The sync only triggers a scan for new content, so content that is already there needs one now
    const refreshLibrary = peer.ItemCount > 0;
    await addToLibrary(api, folders, peer.MoviesPath, params.movieLibrary, params.newMovieLibraryName, 'movies', refreshLibrary);
    await addToLibrary(api, folders, peer.ShowsPath, params.showLibrary, params.newShowLibraryName, 'tvshows', refreshLibrary);
    await startSync(api);

    return peer;
};

export const useConnectPeer = () => {
    const { api } = useApi();

    return useMutation({
        mutationFn: (params: ConnectPeerParams) => connectPeer(api!, params),
        onSettled: () => {
            void queryClient.invalidateQueries({ queryKey: [ QUERY_KEY ] });
            invalidateVirtualFolders();
        }
    });
};
