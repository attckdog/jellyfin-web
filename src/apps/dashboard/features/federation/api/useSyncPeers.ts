import { useMutation } from '@tanstack/react-query';

import { useApi } from 'hooks/useApi';
import { queryClient } from 'utils/query/queryClient';

import { startSync } from './useConnectPeer';
import { QUERY_KEY } from './usePeers';

export const useSyncPeers = () => {
    const { api } = useApi();

    return useMutation({
        mutationFn: () => startSync(api!),
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: [ QUERY_KEY ] });
        }
    });
};
