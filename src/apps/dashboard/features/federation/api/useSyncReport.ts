import type { Api } from '@jellyfin/sdk';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { AxiosRequestConfig } from 'axios';

import { useApi } from 'hooks/useApi';

import type { FederationPeer, FederationSyncReport } from '../types/federation';
import { getRequestConfig, PEERS_URL } from './request';
import { QUERY_KEY } from './usePeers';

export interface SyncReportParams {
    isSkipped?: boolean
    isNew?: boolean
    searchTerm?: string
    startIndex: number
    limit: number
}

const fetchSyncReport = async (api: Api, peerId: string, params: SyncReportParams, options?: AxiosRequestConfig) => {
    const response = await api.axiosInstance.get<FederationSyncReport>(
        api.getUri(`${PEERS_URL}/${peerId}/SyncReport`),
        getRequestConfig(api, { ...options, params })
    );

    return response.data;
};

export const useSyncReport = (peer: FederationPeer, params: SyncReportParams) => {
    const { api } = useApi();

    return useQuery({
        // The time of the last sync loads the new report once a sync is done
        queryKey: [ QUERY_KEY, peer.Id, 'SyncReport', peer.LastSyncUtc, params ],
        queryFn: ({ signal }) => fetchSyncReport(api!, peer.Id, params, { signal }),
        placeholderData: keepPreviousData,
        enabled: !!api && !!peer.LastSyncSummary
    });
};
