import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import Chip from '@mui/material/Chip';
import Link from '@mui/material/Link';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import parseISO from 'date-fns/parseISO';
import React, { type ChangeEvent, type FC, useCallback, useState } from 'react';

import globalize from 'lib/globalize';
import datetime from 'scripts/datetime';
import { getReadableSize } from 'utils/file';

import type { DuplicateMovie, DuplicateMovieGroup } from '../types/duplicates';
import { getInitialKeptIds, isShared } from '../utils/duplicates';

interface DuplicateGroupProps {
    group: DuplicateMovieGroup
    isDisabled: boolean
    onRemove: (kept: DuplicateMovie[], removed: DuplicateMovie[]) => void
    onGroupVersions: (group: DuplicateMovieGroup) => void
    onSetIgnored: (group: DuplicateMovieGroup) => void
}

const getTitle = ({ Name, ProductionYear }: DuplicateMovie) => (
    ProductionYear ? `${Name} (${ProductionYear})` : Name
);

const getBitrate = (bitrate?: number) => (
    bitrate ? `${(bitrate / 1000000).toFixed(1)} Mbps` : undefined
);

const DuplicateGroup: FC<DuplicateGroupProps> = ({ group, isDisabled, onRemove, onGroupVersions, onSetIgnored }) => {
    const [ keptIds, setKeptIds ] = useState(() => getInitialKeptIds(group));
    const kept = group.Movies.filter(movie => keptIds.includes(movie.Id));
    const removed = group.Movies.filter(movie => !keptIds.includes(movie.Id));

    const onKeepChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
        const { value, checked } = event.target;
        setKeptIds(ids => checked ? [ ...ids, value ] : ids.filter(id => id !== value));
    }, []);

    const onRemoveClick = useCallback(() => onRemove(kept, removed), [ onRemove, kept, removed ]);
    const onGroupClick = useCallback(() => onGroupVersions(group), [ onGroupVersions, group ]);
    const onIgnoreClick = useCallback(() => onSetIgnored(group), [ onSetIgnored, group ]);

    return (
        <Paper className='duplicateGroup' sx={{ padding: 2 }}>
            <Stack direction='row' spacing={1} alignItems='center' useFlexGap flexWrap='wrap'>
                <Typography variant='h3'>{getTitle(group.Movies[0])}</Typography>
                {group.IsMatchedByName && (
                    <Chip size='small' color='warning' label={globalize.translate('DuplicateMatchedByName')} />
                )}
            </Stack>
            {group.IsSuspicious && (
                <Alert severity='warning' sx={{ marginTop: 1 }}>{globalize.translate('DuplicateSuspicious')}</Alert>
            )}
            <TableContainer>
                <Table size='small'>
                    <TableHead>
                        <TableRow>
                            <TableCell padding='checkbox'>{globalize.translate('HeaderKeep')}</TableCell>
                            <TableCell>{globalize.translate('LabelPath')}</TableCell>
                            <TableCell>{globalize.translate('HeaderQuality')}</TableCell>
                            <TableCell>{globalize.translate('LabelSize')}</TableCell>
                            <TableCell>{globalize.translate('Runtime')}</TableCell>
                            <TableCell>{globalize.translate('DateAdded')}</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {group.Movies.map(movie => (
                            <TableRow key={movie.Id}>
                                <TableCell padding='checkbox'>
                                    <Checkbox
                                        value={movie.Id}
                                        checked={keptIds.includes(movie.Id)}
                                        onChange={onKeepChange}
                                        disabled={isDisabled || !!movie.Blocker}
                                        slotProps={{ input: { 'aria-label': `${globalize.translate('HeaderKeep')}: ${movie.Path}` } }}
                                    />
                                </TableCell>
                                <TableCell sx={{ wordBreak: 'break-word', minWidth: 260 }}>
                                    <Link href={`#/details?id=${movie.Id}`}>{getTitle(movie)}</Link>
                                    <Typography variant='body2' color='text.secondary'>
                                        {isShared(movie) ? globalize.translate('FromServer', movie.ServerName || '?') : movie.Path}
                                    </Typography>
                                    {movie.VersionCount > 1 && (
                                        <Typography variant='body2'>
                                            {globalize.translate('DuplicateVersionCount', movie.VersionCount)}
                                        </Typography>
                                    )}
                                    {movie.Blocker && (
                                        <Typography variant='body2' color='warning.main'>
                                            {globalize.translate(`DuplicateBlocker${movie.Blocker}`)}
                                        </Typography>
                                    )}
                                </TableCell>
                                <TableCell>
                                    {[ movie.Video, getBitrate(movie.Bitrate), ...movie.Audio ].filter(Boolean).map((text, index) => (
                                        // eslint-disable-next-line react/no-array-index-key
                                        <Typography key={index} variant='body2'>{text}</Typography>
                                    ))}
                                </TableCell>
                                <TableCell sx={{ whiteSpace: 'nowrap' }}>{movie.Size ? getReadableSize(movie.Size) : '–'}</TableCell>
                                <TableCell sx={{ whiteSpace: 'nowrap' }}>{movie.RunTimeTicks ? datetime.getDisplayRunningTime(movie.RunTimeTicks) : '–'}</TableCell>
                                <TableCell sx={{ whiteSpace: 'nowrap' }}>{datetime.toLocaleDateString(parseISO(movie.DateCreated))}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </TableContainer>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, marginTop: 2 }}>
                <Button color='error' onClick={onRemoveClick} disabled={isDisabled || !kept.length || !removed.length}>
                    {globalize.translate('ButtonDeleteOtherCopies')}
                </Button>
                <Button color='secondary' onClick={onGroupClick} disabled={isDisabled}>
                    {globalize.translate('GroupVersions')}
                </Button>
                <Button variant='text' onClick={onIgnoreClick} disabled={isDisabled}>
                    {globalize.translate(group.IsIgnored ? 'ButtonAreDuplicates' : 'ButtonNotDuplicates')}
                </Button>
            </Box>
        </Paper>
    );
};

export default DuplicateGroup;
