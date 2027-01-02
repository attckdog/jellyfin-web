import type { Api } from '@jellyfin/sdk';
import { useQuery } from '@tanstack/react-query';
import type { AxiosRequestConfig } from 'axios';

import { getRequestConfig } from 'apps/dashboard/features/federation/api/request';
import { useApi } from 'hooks/useApi';

import type { DuplicateMovieGroup } from '../types/duplicates';

export const DUPLICATE_MOVIES_URL = '/Duplicates/Movies';
export const QUERY_KEY = 'DuplicateMovies';

const fetchDuplicateMovies = async (api: Api, options?: AxiosRequestConfig) => {
    const response = await api.axiosInstance.get<DuplicateMovieGroup[]>(
        api.getUri(DUPLICATE_MOVIES_URL),
        getRequestConfig(api, options)
    );

    return response.data;
};

export const useDuplicateMovies = () => {
    const { api } = useApi();

    return useQuery({
        queryKey: [ QUERY_KEY ],
        queryFn: ({ signal }) => fetchDuplicateMovies(api!, { signal }),
        enabled: !!api
    });
};
