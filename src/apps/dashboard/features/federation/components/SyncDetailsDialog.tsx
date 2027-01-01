import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import { useTheme } from '@mui/material/styles';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { MaterialReactTable, type MRT_Cell, type MRT_ColumnDef, type MRT_PaginationState, useMaterialReactTable } from 'material-react-table';
import React, { type FC, useCallback, useMemo, useState } from 'react';

import { useVirtualFolders } from 'apps/dashboard/features/libraries/api/useVirtualFolders';
import globalize from 'lib/globalize';

import { type SetHiddenParams, useSetHidden } from '../api/useSetHidden';
import { useSyncPeers } from '../api/useSyncPeers';
import { useSyncReport } from '../api/useSyncReport';
import type { FederationPeer, FederationSkipReason, FederationSyncItem } from '../types/federation';
import { getItemTitle, getLibraryNames } from '../utils/syncReport';
import SharedLibraries from './SharedLibraries';
import SyncHistory from './SyncHistory';

enum ResultFilter {
    All = 'All',
    New = 'New',
    Available = 'Available',
    Skipped = 'Skipped'
}

const FILTER_PARAMS = {
    [ResultFilter.All]: {},
    [ResultFilter.New]: { isNew: true },
    [ResultFilter.Available]: { isSkipped: false },
    [ResultFilter.Skipped]: { isSkipped: true }
};

const getResult = (item: FederationSyncItem) => {
    if (item.SkipReason) return globalize.translate(`SkipReason${item.SkipReason}`);
    return globalize.translate(item.IsNew ? 'SyncResultAdded' : 'SyncResultAvailable');
};

const ResultCell: FC<{ cell: MRT_Cell<FederationSyncItem> }> = ({ cell }) => {
    const { SkipReason, IsNew } = cell.row.original;
    return (
        <Typography variant='body2' color={SkipReason ? 'text.secondary' : undefined} fontWeight={IsNew ? 'bold' : undefined}>
            {cell.getValue<string>()}
        </Typography>
    );
};

const LocationCell: FC<{ cell: MRT_Cell<FederationSyncItem> }> = ({ cell }) => (
    <Typography variant='body2' sx={{ whiteSpace: 'normal', overflowWrap: 'anywhere' }}>
        {cell.getValue<string>()}
    </Typography>
);

interface ItemActionsProps {
    item: FederationSyncItem
    /** Changes that were made in this dialog, by item id. */
    changes: Record<string, boolean>
    onChange: (params: SetHiddenParams) => void
}

const ItemActions: FC<ItemActionsProps> = ({ item, changes, onChange }) => {
    const ids = item.SeriesId ? [ item.Id, item.SeriesId ] : [ item.Id ];
    const changedId = ids.find(id => id in changes);
    const isHidden = changedId ? changes[changedId] : item.SkipReason === 'Hidden';

    const onHide = useCallback(() => onChange({ itemId: item.Id, isHidden: true }), [ item, onChange ]);
    const onHideShow = useCallback(() => onChange({ itemId: item.SeriesId || item.Id, isHidden: true }), [ item, onChange ]);
    const onUnhide = useCallback(() => {
        // The report does not tell whether the episode or its show is hidden
        for (const itemId of [ item.Id, item.SeriesId ]) {
            if (itemId) onChange({ itemId, isHidden: false });
        }
    }, [ item, onChange ]);

    if (isHidden) {
        return <Button size='small' variant='text' onClick={onUnhide}>{globalize.translate('ButtonUnhideItem')}</Button>;
    }

    // There is nothing to hide if the item is skipped anyway
    if (item.SkipReason && item.SkipReason !== 'Hidden') return null;

    return (
        <>
            <Button size='small' variant='text' onClick={onHide}>{globalize.translate('ButtonHideItem')}</Button>
            {item.SeriesId && (
                <Button size='small' variant='text' onClick={onHideShow}>{globalize.translate('ButtonHideShow')}</Button>
            )}
        </>
    );
};

interface DestinationProps {
    label: string
    path: string
    count: number
    /** The libraries with the folder, or undefined while loading. */
    libraries?: string[]
}

const Destination: FC<DestinationProps> = ({ label, path, count, libraries }) => (
    <div>
        <Typography>
            {label}: {libraries?.length ? libraries.join(', ') : libraries && globalize.translate('ConnectedServerNotInLibrary')}
        </Typography>
        <Typography variant='body2' color='text.secondary' sx={{ overflowWrap: 'anywhere' }}>{path}</Typography>
        {libraries?.length === 0 && count > 0 && (
            <Alert severity='warning' sx={{ marginTop: 1 }}>
                {globalize.translate('ConnectedServerNotInLibraryHelp')}
            </Alert>
        )}
    </div>
);

interface SyncDetailsDialogProps {
    peer: FederationPeer
    onClose: () => void
}

const SyncDetailsDialog: FC<SyncDetailsDialogProps> = ({ peer, onClose }) => {
    const [ filter, setFilter ] = useState(ResultFilter.All);
    const [ searchTerm, setSearchTerm ] = useState('');
    const [ pagination, setPagination ] = useState<MRT_PaginationState>({ pageIndex: 0, pageSize: 25 });
    const { data: folders } = useVirtualFolders();
    const { data: report, isLoading, isError } = useSyncReport(peer, {
        ...FILTER_PARAMS[filter],
        searchTerm: searchTerm || undefined,
        startIndex: pagination.pageIndex * pagination.pageSize,
        limit: pagination.pageSize
    });
    const [ hiddenChanges, setHiddenChanges ] = useState<Record<string, boolean>>({});
    const onHiddenSaved = useCallback(({ itemId, isHidden }: SetHiddenParams) => {
        setHiddenChanges(current => ({ ...current, [itemId]: isHidden }));
    }, []);
    const { mutate: setHidden, isError: isHideError } = useSetHidden(peer.Id, onHiddenSaved);
    const syncPeers = useSyncPeers();
    const theme = useTheme();
    const summary = peer.LastSyncSummary;

    const columns = useMemo<MRT_ColumnDef<FederationSyncItem>[]>(() => [
        {
            id: 'Name',
            accessorFn: getItemTitle,
            header: globalize.translate('Name'),
            size: 260
        },
        {
            id: 'Result',
            accessorFn: getResult,
            Cell: ResultCell,
            header: globalize.translate('HeaderSyncResult'),
            size: 200
        },
        {
            id: 'Location',
            accessorFn: item => item.Path || item.ExistingPath || item.ExistingServer || '',
            Cell: LocationCell,
            header: globalize.translate('HeaderSyncLocation'),
            size: 320
        }
    ], []);

    const onSync = useCallback(() => syncPeers.mutate(), [ syncPeers ]);

    const resetPage = useCallback(() => setPagination(current => ({ ...current, pageIndex: 0 })), []);

    const onFilterChange = useCallback((_e: React.MouseEvent, value: ResultFilter | null) => {
        if (!value) return;
        setFilter(value);
        resetPage();
    }, [ resetPage ]);

    const onSearchChange = useCallback((value?: string) => {
        setSearchTerm(value || '');
        resetPage();
    }, [ resetPage ]);

    const items = useMemo(() => report?.Items || [], [ report ]);
    // NOTE: See the connected servers page for why a custom theme is needed
    const mrtTheme = useMemo(() => ({ baseBackgroundColor: theme.palette.background.paper }), [ theme ]);

    const table = useMaterialReactTable<FederationSyncItem>({
        mrtTheme,
        columns,
        data: items,
        rowCount: report?.TotalRecordCount || 0,

        state: {
            isLoading,
            pagination,
            globalFilter: searchTerm,
            showAlertBanner: isError
        },
        initialState: { density: 'compact', showGlobalFilter: true },
        muiToolbarAlertBannerProps: isError ? {
            color: 'error',
            children: globalize.translate('ErrorDefault')
        } : undefined,

        // The server sorts, filters and splits the list into pages
        manualFiltering: true,
        manualPagination: true,
        enableSorting: false,
        enableColumnFilters: false,
        enableColumnActions: false,
        enableHiding: false,
        enableDensityToggle: false,
        enableFullScreenToggle: false,
        onPaginationChange: setPagination,
        onGlobalFilterChange: onSearchChange,

        enableRowActions: true,
        positionActionsColumn: 'last',
        displayColumnDefOptions: {
            'mrt-row-actions': { header: '', size: 180 }
        },
        renderRowActions: ({ row }) => (
            <ItemActions item={row.original} changes={hiddenChanges} onChange={setHidden} />
        ),

        renderTopToolbarCustomActions: () => (
            <ToggleButtonGroup size='small' value={filter} onChange={onFilterChange} exclusive>
                <ToggleButton value={ResultFilter.All}>{globalize.translate('All')}</ToggleButton>
                <ToggleButton value={ResultFilter.New}>{globalize.translate('SyncResultAdded')}</ToggleButton>
                <ToggleButton value={ResultFilter.Available}>{globalize.translate('SyncResultAvailable')}</ToggleButton>
                <ToggleButton value={ResultFilter.Skipped}>{globalize.translate('SyncResultSkipped')}</ToggleButton>
            </ToggleButtonGroup>
        )
    });

    return (
        <Dialog open onClose={onClose} maxWidth='lg' fullWidth>
            <DialogTitle>{globalize.translate('HeaderSyncDetails', peer.Name)}</DialogTitle>
            <DialogContent>
                <Stack spacing={2}>
                    {peer.LastError && <Alert severity='error'>{peer.LastError}</Alert>}
                    <Destination
                        label={globalize.translate('Movies')}
                        path={peer.MoviesPath}
                        count={summary?.MovieCount || 0}
                        libraries={folders && getLibraryNames(folders, peer.MoviesPath)}
                    />
                    <Destination
                        label={globalize.translate('Shows')}
                        path={peer.ShowsPath}
                        count={summary?.EpisodeCount || 0}
                        libraries={folders && getLibraryNames(folders, peer.ShowsPath)}
                    />
                    <Typography variant='body2'>{globalize.translate('ConnectedServerStorageHelp')}</Typography>
                    <SharedLibraries peerId={peer.Id} />
                    <Typography variant='body2' color='text.secondary'>{globalize.translate('ConnectedServerChangesHelp')}</Typography>
                    {!!peer.History?.length && <SyncHistory entries={peer.History} />}
                    {isHideError && <Alert severity='error'>{globalize.translate('ErrorDefault')}</Alert>}
                    {summary ? (
                        <>
                            <Typography>
                                {globalize.translate(
                                    'ConnectedServerSyncTotals',
                                    summary.MovieCount,
                                    summary.EpisodeCount,
                                    summary.AddedCount,
                                    summary.RemovedCount
                                )}
                            </Typography>
                            <Stack direction='row' useFlexGap spacing={1} sx={{ flexWrap: 'wrap' }}>
                                {(Object.entries(summary.SkippedCounts) as [FederationSkipReason, number][]).map(([ reason, count ]) => (
                                    <Chip
                                        key={reason}
                                        size='small'
                                        label={globalize.translate('SkipReason' + reason) + `: ${count}`}
                                    />
                                ))}
                            </Stack>
                            <MaterialReactTable table={table} />
                        </>
                    ) : (
                        <Alert severity='info'>{globalize.translate('ConnectedServerNoDetails')}</Alert>
                    )}
                </Stack>
            </DialogContent>
            <DialogActions>
                <Button onClick={onSync} loading={syncPeers.isPending || !!peer.IsSyncing} variant='text'>
                    {globalize.translate('ButtonSyncNow')}
                </Button>
                <Button onClick={onClose}>{globalize.translate('ButtonClose')}</Button>
            </DialogActions>
        </Dialog>
    );
};

export default SyncDetailsDialog;
