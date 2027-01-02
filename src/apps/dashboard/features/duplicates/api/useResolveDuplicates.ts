import { getVideoApi } from '@jellyfin/sdk/lib/utils/api/video-api';
import { useMutation } from '@tanstack/react-query';

import { getRequestConfig } from 'apps/dashboard/features/federation/api/request';
import { useApi } from 'hooks/useApi';
import { queryClient } from 'utils/query/queryClient';

import type { DuplicateRemovalResult } from '../types/duplicates';
import { DUPLICATE_MOVIES_URL, QUERY_KEY } from './useDuplicateMovies';

// Returning the promise keeps the buttons disabled until the new list is shown
const onSettled = () => queryClient.invalidateQueries({ queryKey: [ QUERY_KEY ] });

interface RemoveParams {
    keepIds: string[]
    removeIds: string[]
}

export const useRemoveDuplicates = () => {
    const { api } = useApi();

    return useMutation({
        mutationFn: async ({ keepIds, removeIds }: RemoveParams) => {
            const response = await api!.axiosInstance.post<DuplicateRemovalResult>(
                api!.getUri(`${DUPLICATE_MOVIES_URL}/Remove`),
                { KeepIds: keepIds, RemoveIds: removeIds },
                // Deleting large files can take longer than the usual limit
                getRequestConfig(api!, { timeout: 0 })
            );

            return response.data;
        },
        onSettled
    });
};

export const useGroupVersions = () => {
    const { api } = useApi();

    return useMutation({
        mutationFn: (ids: string[]) => getVideoApi(api!).mergeVersions({ ids }),
        onSettled
    });
};

interface IgnoreParams {
    ids: string[]
    isIgnored: boolean
}

export const useSetIgnored = () => {
    const { api } = useApi();

    return useMutation({
        mutationFn: ({ ids, isIgnored }: IgnoreParams) => (
            api!.axiosInstance.post(
                api!.getUri(`${DUPLICATE_MOVIES_URL}/Ignored`, { isIgnored }),
                ids,
                getRequestConfig(api!)
            )
        ),
        onSettled
    });
};
