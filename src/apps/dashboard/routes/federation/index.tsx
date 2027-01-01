import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import ListAltIcon from '@mui/icons-material/ListAlt';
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
import SyncDetailsDialog from 'apps/dashboard/features/federation/components/SyncDetailsDialog';
import type { FederationPeer } from 'apps/dashboard/features/federation/types/federation';
import { getLibraryNames, getSkippedCount } from 'apps/dashboard/features/federation/utils/syncReport';
import { useVirtualFolders } from 'apps/dashboard/features/libraries/api/useVirtualFolders';
import ConfirmDialog from 'components/ConfirmDialog';
import globalize from 'lib/globalize';

/** The table caches values by row, so everything that is loaded separately has to be part of the row. */
interface PeerRow extends FederationPeer {
    AddedTo: string
}

const getStatus = (peer: FederationPeer) => {
    if (peer.IsSyncing) return globalize.translate('ConnectedServerSyncing');
    if (peer.IsLoginExpired) return globalize.translate('ConnectedServerLoginExpired');
    if (peer.LastError) return peer.LastError;
    return globalize.translate(peer.LastSyncUtc ? 'ConnectedServerOk' : 'ConnectedServerNotSynced');
};

interface CellProps {
    cell: MRT_Cell<PeerRow>
}

const LastSyncCell: FC<CellProps> = ({ cell }) => (
    cell.getValue() ? <DateTimeCell cell={cell as never} /> : globalize.translate('Never')
);

const StatusCell: FC<CellProps> = ({ cell }) => (
    <Typography variant='body2' color={cell.row.original.LastError && !cell.row.original.IsSyncing ? 'error' : undefined}>
        {cell.getValue<string>()}
    </Typography>
);

export const Component = () => {
    const [ isDialogOpen, setIsDialogOpen ] = useState(false);
    const [ peerToRenew, setPeerToRenew ] = useState<FederationPeer>();
    const [ peerToRemove, setPeerToRemove ] = useState<FederationPeer>();
    const [ detailsPeerId, setDetailsPeerId ] = useState<string>();
    const { data, isLoading, isError } = usePeers();
    const { data: folders } = useVirtualFolders();
    const peers = useMemo<PeerRow[]>(() => (data || []).map(peer => {
        const names = [ peer.MoviesPath, peer.ShowsPath ].flatMap(path => getLibraryNames(folders || [], path));
        const notInLibrary = folders ? globalize.translate('ConnectedServerNotInLibrary') : '';
        return { ...peer, AddedTo: [ ...new Set(names) ].join(', ') || notInLibrary };
    }), [ data, folders ]);
    const detailsPeer = peers.find(peer => peer.Id === detailsPeerId);
    const removePeer = useRemovePeer();
    const syncPeers = useSyncPeers();
    const theme = useTheme();

    const columns = useMemo<MRT_ColumnDef<PeerRow>[]>(() => [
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
            id: 'Skipped',
            accessorFn: peer => peer.LastSyncSummary ? getSkippedCount(peer) : undefined,
            header: globalize.translate('HeaderSkippedItems'),
            size: 120
        },
        {
            accessorKey: 'AddedTo',
            header: globalize.translate('HeaderAddedTo')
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

    const onDetailsClose = useCallback(() => setDetailsPeerId(undefined), []);
    const onDialogClose = useCallback(() => setIsDialogOpen(false), []);
    const onSync = useCallback(() => syncPeers.mutate(), [ syncPeers ]);
    const onRemoveCancel = useCallback(() => setPeerToRemove(undefined), []);
    const onRemoveConfirm = useCallback(() => {
        if (!peerToRemove) return;
        removePeer.mutate(peerToRemove.Id, {
            onSettled: () => setPeerToRemove(undefined)
        });
    }, [ peerToRemove, removePeer ]);

    const table = useMaterialReactTable<PeerRow>({
        ...(DEFAULT_TABLE_OPTIONS as Partial<MRT_TableOptions<PeerRow>>),
        mrtTheme,

        columns,
        data: peers,

        state: {
            isLoading
        },

        // Keeps the actions visible when the table is wider than the screen
        initialState: { columnPinning: { right: [ 'mrt-row-actions' ] } },
        enableRowActions: true,
        positionActionsColumn: 'last',
        displayColumnDefOptions: {
            'mrt-row-actions': {
                header: '',
                size: 160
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
                <Tooltip title={globalize.translate('ButtonSyncDetails')}>
                    <IconButton
                        aria-label={globalize.translate('ButtonSyncDetails')}
                        // eslint-disable-next-line react/jsx-no-bind
                        onClick={() => setDetailsPeerId(row.original.Id)}
                    >
                        <ListAltIcon />
                    </IconButton>
                </Tooltip>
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
            {detailsPeer && (
                <SyncDetailsDialog peer={detailsPeer} onClose={onDetailsClose} />
            )}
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
