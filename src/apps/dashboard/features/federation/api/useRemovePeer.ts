import { useMutation } from '@tanstack/react-query';

import { invalidateVirtualFolders } from 'apps/dashboard/features/libraries/api/invalidateVirtualFolders';
import { useApi } from 'hooks/useApi';
import { queryClient } from 'utils/query/queryClient';

import { getRequestConfig, PEERS_URL } from './request';
import { QUERY_KEY } from './usePeers';

export const useRemovePeer = () => {
    const { api } = useApi();

    return useMutation({
        mutationFn: (peerId: string) => (
            api!.axiosInstance.delete(api!.getUri(`${PEERS_URL}/${peerId}`), getRequestConfig(api!))
        ),
        onSettled: () => {
            void queryClient.invalidateQueries({ queryKey: [ QUERY_KEY ] });
            invalidateVirtualFolders();
        }
    });
};
