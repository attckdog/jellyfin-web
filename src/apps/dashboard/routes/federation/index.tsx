import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import SyncIcon from '@mui/icons-material/Sync';
import VpnKeyIcon from '@mui/icons-material/VpnKey';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import { useTheme } from '@mui/material/styles';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import parseISO from 'date-fns/parseISO';
import { type MRT_Cell, type MRT_ColumnDef, type MRT_TableOptions, type MRT_Theme, useMaterialReactTable } from 'material-react-table';
import React, { type FC, useCallback, useMemo, useState } from 'react';

import DateTimeCell from 'apps/dashboard/components/table/DateTimeCell';
import TablePage, { DEFAULT_TABLE_OPTIONS } from 'apps/dashboard/components/table/TablePage';
import { usePeers } from 'apps/dashboard/features/federation/api/usePeers';
import { useRemovePeer } from 'apps/dashboard/features/federation/api/useRemovePeer';
import { useSyncPeers } from 'apps/dashboard/features/federation/api/useSyncPeers';
import ConnectPeerDialog from 'apps/dashboard/features/federation/components/ConnectPeerDialog';
import type { FederationPeer } from 'apps/dashboard/features/federation/types/federation';
import ConfirmDialog from 'components/ConfirmDialog';
import globalize from 'lib/globalize';

const getStatus = (peer: FederationPeer) => {
    if (peer.LastError) return peer.LastError;
    return globalize.translate(peer.LastSyncUtc ? 'ConnectedServerOk' : 'ConnectedServerNotSynced');
};

interface CellProps {
    cell: MRT_Cell<FederationPeer>
}

const LastSyncCell: FC<CellProps> = ({ cell }) => (
    cell.getValue() ? <DateTimeCell cell={cell as never} /> : globalize.translate('Never')
);

const StatusCell: FC<CellProps> = ({ cell }) => (
    <Typography variant='body2' color={cell.row.original.LastError ? 'error' : undefined}>
        {cell.getValue<string>()}
    </Typography>
);

export const Component = () => {
    const [ isDialogOpen, setIsDialogOpen ] = useState(false);
    const [ peerToRenew, setPeerToRenew ] = useState<FederationPeer>();
    const [ peerToRemove, setPeerToRemove ] = useState<FederationPeer>();
    const { data, isLoading, isError } = usePeers();
    const peers = useMemo(() => data || [], [ data ]);
    const removePeer = useRemovePeer();
    const syncPeers = useSyncPeers();
    const theme = useTheme();

    const columns = useMemo<MRT_ColumnDef<FederationPeer>[]>(() => [
        {
            accessorKey: 'Name',
            header: globalize.translate('Name'),
            size: 140
        },
        {
            accessorKey: 'Url',
            header: globalize.translate('HeaderServerAddress')
        },
        {
            accessorKey: 'ItemCount',
            header: globalize.translate('HeaderSharedItems'),
            size: 120
        },
        {
            id: 'LastSync',
            accessorFn: peer => peer.LastSyncUtc ? parseISO(peer.LastSyncUtc) : undefined,
            Cell: LastSyncCell,
            header: globalize.translate('HeaderLastSync'),
            enableColumnFilter: false
        },
        {
            id: 'Status',
            accessorFn: getStatus,
            Cell: StatusCell,
            header: globalize.translate('HeaderStatus')
        }
    ], []);

    // NOTE: We need to provide a custom theme due to a MRT bug causing the initial theme to always be used
    // https://github.com/KevinVandy/material-react-table/issues/1429
    const mrtTheme = useMemo<Partial<MRT_Theme>>(() => ({
        baseBackgroundColor: theme.palette.background.paper
    }), [ theme ]);

    const onConnect = useCallback(() => {
        setPeerToRenew(undefined);
        setIsDialogOpen(true);
    }, []);

    const onRenew = useCallback((peer: FederationPeer) => {
        setPeerToRenew(peer);
        setIsDialogOpen(true);
    }, []);

    const onDialogClose = useCallback(() => setIsDialogOpen(false), []);
    const onSync = useCallback(() => syncPeers.mutate(), [ syncPeers ]);
    const onRemoveCancel = useCallback(() => setPeerToRemove(undefined), []);
    const onRemoveConfirm = useCallback(() => {
        if (!peerToRemove) return;
        removePeer.mutate(peerToRemove.Id, {
            onSettled: () => setPeerToRemove(undefined)
        });
    }, [ peerToRemove, removePeer ]);

    const table = useMaterialReactTable<FederationPeer>({
        ...(DEFAULT_TABLE_OPTIONS as Partial<MRT_TableOptions<FederationPeer>>),
        mrtTheme,

        columns,
        data: peers,

        state: {
            isLoading
        },

        enableRowActions: true,
        positionActionsColumn: 'last',
        displayColumnDefOptions: {
            'mrt-row-actions': {
                header: '',
                size: 120
            }
        },

        renderTopToolbarCustomActions: () => (
            <Box sx={{ display: 'flex', gap: 1 }}>
                <Button startIcon={<AddIcon />} onClick={onConnect}>
                    {globalize.translate('HeaderConnectServer')}
                </Button>
                <Button
                    startIcon={<SyncIcon />}
                    onClick={onSync}
                    loading={syncPeers.isPending}
                    loadingPosition='start'
                    disabled={!peers.length}
                    color='secondary'
                >
                    {globalize.translate('ButtonSyncNow')}
                </Button>
            </Box>
        ),

        renderRowActions: ({ row }) => (
            <Box sx={{ display: 'flex' }}>
                <Tooltip title={globalize.translate('HeaderRenewServerLogin')}>
                    <IconButton
                        aria-label={globalize.translate('HeaderRenewServerLogin')}
                        // eslint-disable-next-line react/jsx-no-bind
                        onClick={() => onRenew(row.original)}
                    >
                        <VpnKeyIcon />
                    </IconButton>
                </Tooltip>
                <Tooltip title={globalize.translate('ButtonDisconnect')}>
                    <IconButton
                        color='error'
                        aria-label={globalize.translate('ButtonDisconnect')}
                        // eslint-disable-next-line react/jsx-no-bind
                        onClick={() => setPeerToRemove(row.original)}
                    >
                        <DeleteIcon />
                    </IconButton>
                </Tooltip>
            </Box>
        )
    });

    return (
        <>
            <ConfirmDialog
                open={!!peerToRemove}
                title={globalize.translate('HeaderDisconnectServer')}
                text={globalize.translate('MessageDisconnectServer', peerToRemove?.Name || '')}
                confirmButtonColor='error'
                confirmButtonText={globalize.translate('ButtonDisconnect')}
                onConfirm={onRemoveConfirm}
                onCancel={onRemoveCancel}
            />
            {isDialogOpen && (
                <ConnectPeerDialog peer={peerToRenew} onClose={onDialogClose} />
            )}
            <TablePage
                id='federationPage'
                title={globalize.translate('HeaderConnectedServers')}
                subtitle={globalize.translate('ConnectedServersHelp')}
                className='mainAnimatedPage type-interior'
                table={table}
                isError={isError}
                errorMessage={globalize.translate('ConnectedServersLoadError')}
            />
        </>
    );
};

Component.displayName = 'FederationPage';
