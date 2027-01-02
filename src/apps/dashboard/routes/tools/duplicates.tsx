import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import FormControlLabel from '@mui/material/FormControlLabel';
import Pagination from '@mui/material/Pagination';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import Typography from '@mui/material/Typography';
import React, { type ChangeEvent, useCallback, useMemo, useState } from 'react';

import { useDuplicateMovies } from 'apps/dashboard/features/duplicates/api/useDuplicateMovies';
import { useGroupVersions, useRemoveDuplicates, useSetIgnored } from 'apps/dashboard/features/duplicates/api/useResolveDuplicates';
import DuplicateGroup from 'apps/dashboard/features/duplicates/components/DuplicateGroup';
import type { DuplicateMovie, DuplicateMovieGroup } from 'apps/dashboard/features/duplicates/types/duplicates';
import { getGroupKey, isOnlySharedKept, isShared } from 'apps/dashboard/features/duplicates/utils/duplicates';
import ConfirmDialog from 'components/ConfirmDialog';
import Loading from 'components/loading/LoadingComponent';
import Page from 'components/Page';
import globalize from 'lib/globalize';

const PAGE_SIZE = 20;

interface Selection {
    kept: DuplicateMovie[]
    removed: DuplicateMovie[]
}

const getRemovalText = (movie: DuplicateMovie) => {
    if (isShared(movie)) return globalize.translate('DuplicateRemovalShared', movie.Name, movie.ServerName || '?');
    if (movie.DeletedFolder) return globalize.translate('DuplicateRemovalFolder', movie.DeletedFolder);
    return movie.Path;
};

const getConfirmText = ({ kept, removed }: Selection) => [
    globalize.translate('MessageDeleteDuplicates'),
    removed.map(getRemovalText).join('\n'),
    ...(isOnlySharedKept(kept, removed) ? [ globalize.translate('MessageOnlySharedKept') ] : [])
].join('\n\n');

export const Component = () => {
    const { data, isPending, isError } = useDuplicateMovies();
    const removeDuplicates = useRemoveDuplicates();
    const groupVersions = useGroupVersions();
    const setIgnored = useSetIgnored();
    const [ isIgnoredShown, setIsIgnoredShown ] = useState(false);
    const [ page, setPage ] = useState(1);
    const [ selection, setSelection ] = useState<Selection>();

    const groups = useMemo(() => (data || []).filter(group => group.IsIgnored === isIgnoredShown), [ data, isIgnoredShown ]);
    const pageCount = Math.max(1, Math.ceil(groups.length / PAGE_SIZE));
    // The last page disappears when everything on it is resolved
    const currentPage = Math.min(page, pageCount);
    const isBusy = removeDuplicates.isPending || groupVersions.isPending || setIgnored.isPending;
    const isActionError = removeDuplicates.isError || groupVersions.isError || setIgnored.isError;
    const result = removeDuplicates.data;

    const resetMessages = useCallback(() => {
        removeDuplicates.reset();
        groupVersions.reset();
        setIgnored.reset();
    }, [ removeDuplicates, groupVersions, setIgnored ]);

    const onIgnoredShownChange = useCallback((_event: ChangeEvent, checked: boolean) => {
        setIsIgnoredShown(checked);
        setPage(1);
    }, []);
    const onPageChange = useCallback((_event: ChangeEvent<unknown>, value: number) => {
        setPage(value);
        window.scrollTo(0, 0);
    }, []);

    const onRemove = useCallback((kept: DuplicateMovie[], removed: DuplicateMovie[]) => setSelection({ kept, removed }), []);
    const onRemoveCancel = useCallback(() => setSelection(undefined), []);
    const onRemoveConfirm = useCallback(() => {
        if (!selection) return;
        resetMessages();
        removeDuplicates.mutate({
            keepIds: selection.kept.map(movie => movie.Id),
            removeIds: selection.removed.map(movie => movie.Id)
        });
        setSelection(undefined);
    }, [ selection, resetMessages, removeDuplicates ]);

    const onGroupVersions = useCallback((group: DuplicateMovieGroup) => {
        resetMessages();
        groupVersions.mutate(group.Movies.map(movie => movie.Id));
    }, [ resetMessages, groupVersions ]);

    const onSetIgnored = useCallback((group: DuplicateMovieGroup) => {
        resetMessages();
        setIgnored.mutate({ ids: group.Movies.map(movie => movie.Id), isIgnored: !group.IsIgnored });
    }, [ resetMessages, setIgnored ]);

    if (isPending) return <Loading />;

    return (
        <Page
            id='duplicateMoviesPage'
            title={globalize.translate('HeaderDuplicateMovies')}
            className='mainAnimatedPage type-interior'
        >
            <ConfirmDialog
                open={!!selection}
                title={globalize.translate('ButtonDeleteOtherCopies')}
                text={selection ? getConfirmText(selection) : ''}
                confirmButtonColor='error'
                confirmButtonText={globalize.translate('Delete')}
                onConfirm={onRemoveConfirm}
                onCancel={onRemoveCancel}
            />
            <Box className='content-primary'>
                <Stack spacing={2}>
                    <Typography variant='h1'>{globalize.translate('HeaderDuplicateMovies')}</Typography>
                    <Typography>{globalize.translate('DuplicateMoviesHelp')}</Typography>

                    {isError && (
                        <Alert severity='error'>{globalize.translate('DuplicateMoviesLoadError')}</Alert>
                    )}
                    {isActionError && (
                        <Alert severity='error'>{globalize.translate('DuplicateActionError')}</Alert>
                    )}
                    {result?.Blocker && (
                        <Alert severity='error' sx={{ wordBreak: 'break-word' }}>
                            {globalize.translate('DuplicateRemovalStopped', result.RemovedCount, result.Path || '')}
                            {' '}
                            {globalize.translate(`DuplicateBlocker${result.Blocker}`)}
                        </Alert>
                    )}

                    {!isError && (
                        <Stack direction='row' spacing={2} alignItems='center' justifyContent='space-between'>
                            <Typography>{globalize.translate('DuplicateMovieCount', groups.length)}</Typography>
                            <FormControlLabel
                                control={<Switch checked={isIgnoredShown} onChange={onIgnoredShownChange} />}
                                label={globalize.translate('LabelShowNotDuplicates')}
                            />
                        </Stack>
                    )}

                    {groups.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE).map(group => (
                        <DuplicateGroup
                            key={getGroupKey(group)}
                            group={group}
                            isDisabled={isBusy}
                            onRemove={onRemove}
                            onGroupVersions={onGroupVersions}
                            onSetIgnored={onSetIgnored}
                        />
                    ))}

                    {pageCount > 1 && (
                        <Pagination count={pageCount} page={currentPage} onChange={onPageChange} />
                    )}
                </Stack>
            </Box>
        </Page>
    );
};

Component.displayName = 'DuplicateMoviesPage';
