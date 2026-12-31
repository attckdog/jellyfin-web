import type { Api } from '@jellyfin/sdk';
import { useQuery } from '@tanstack/react-query';
import type { AxiosRequestConfig } from 'axios';

import { useApi } from 'hooks/useApi';

import type { FederationPeer } from '../types/federation';
import { getRequestConfig, PEERS_URL } from './request';

export const QUERY_KEY = 'FederationPeers';

const fetchPeers = async (api: Api, options?: AxiosRequestConfig) => {
    const response = await api.axiosInstance.get<FederationPeer[]>(
        api.getUri(PEERS_URL),
        getRequestConfig(api, options)
    );

    return response.data;
};

export const usePeers = () => {
    const { api } = useApi();

    return useQuery({
        queryKey: [ QUERY_KEY ],
        queryFn: ({ signal }) => fetchPeers(api!, { signal }),
        // The sync runs in the background on the server
        refetchInterval: 5000,
        enabled: !!api
    });
};
