import type { Api } from '@jellyfin/sdk';
import { useMutation, useQuery } from '@tanstack/react-query';
import type { AxiosRequestConfig } from 'axios';

import { useApi } from 'hooks/useApi';
import { queryClient } from 'utils/query/queryClient';

import type { FederationLibrary } from '../types/federation';
import { getRequestConfig, PEERS_URL } from './request';
import { QUERY_KEY } from './usePeers';

const getQueryKey = (peerId: string) => [ QUERY_KEY, peerId, 'Libraries' ];

const fetchLibraries = async (api: Api, peerId: string, options?: AxiosRequestConfig) => {
    const response = await api.axiosInstance.get<FederationLibrary[]>(
        api.getUri(`${PEERS_URL}/${peerId}/Libraries`),
        getRequestConfig(api, options)
    );

    return response.data;
};

/** Gets the libraries from the other server, so this fails while it is offline. */
export const useLibraries = (peerId: string) => {
    const { api } = useApi();

    return useQuery({
        queryKey: getQueryKey(peerId),
        queryFn: ({ signal }) => fetchLibraries(api!, peerId, { signal }),
        retry: false,
        enabled: !!api
    });
};

export const useSetExcludedLibraries = (peerId: string) => {
    const { api } = useApi();

    return useMutation({
        mutationFn: (libraryIds: string[]) => (
            api!.axiosInstance.post(api!.getUri(`${PEERS_URL}/${peerId}/ExcludedLibraries`), libraryIds, getRequestConfig(api!))
        ),
        onSettled: () => queryClient.invalidateQueries({ queryKey: getQueryKey(peerId) })
    });
};
