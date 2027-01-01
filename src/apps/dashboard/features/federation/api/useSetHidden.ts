import { useMutation } from '@tanstack/react-query';

import { useApi } from 'hooks/useApi';

import { getRequestConfig, PEERS_URL } from './request';

export interface SetHiddenParams {
    /** The id on the other server. */
    itemId: string
    isHidden: boolean
}

/** The callback is part of the mutation, because callbacks of single calls are dropped when another call follows. */
export const useSetHidden = (peerId: string, onSuccess: (params: SetHiddenParams) => void) => {
    const { api } = useApi();

    return useMutation({
        mutationFn: ({ itemId, isHidden }: SetHiddenParams) => (
            api!.axiosInstance.request({
                ...getRequestConfig(api!),
                method: isHidden ? 'POST' : 'DELETE',
                url: api!.getUri(`${PEERS_URL}/${peerId}/HiddenItems/${itemId}`)
            })
        ),
        onSuccess: (_data, params) => onSuccess(params)
    });
};
