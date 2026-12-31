import type { Api } from '@jellyfin/sdk';
import type { AxiosRequestConfig } from 'axios';

export const PEERS_URL = '/Federation/Peers';

/** The federation endpoints are not part of the SDK, so requests have to be authorized here. */
export const getRequestConfig = (api: Api, options?: AxiosRequestConfig): AxiosRequestConfig => ({
    ...options,
    headers: {
        ...options?.headers,
        Authorization: api.authorizationHeader
    }
});
