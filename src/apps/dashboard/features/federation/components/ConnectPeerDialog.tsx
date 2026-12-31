import type { VirtualFolderInfo } from '@jellyfin/sdk/lib/generated-client/models/virtual-folder-info';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import { isAxiosError } from 'axios';
import React, { type FC, useCallback, useState } from 'react';

import { useVirtualFolders } from 'apps/dashboard/features/libraries/api/useVirtualFolders';
import globalize from 'lib/globalize';

import { useConnectPeer } from '../api/useConnectPeer';
import { NEW_LIBRARY } from '../constants';
import type { FederationPeer } from '../types/federation';

interface ConnectPeerDialogProps {
    /** The server to renew the login of, or undefined to connect a new one. */
    peer?: FederationPeer
    onClose: () => void
}

interface LibrarySelectProps {
    label: string
    name: string
    collectionType: string
    path?: string
    newName: string
    folders: VirtualFolderInfo[]
}

const getErrorMessage = (error: unknown) => {
    if (isAxiosError(error)) {
        if (error.response?.status === 502) return globalize.translate('MessageServerConnectFailed');
        if (error.response?.status === 400 && typeof error.response.data === 'string') return error.response.data;
    }

    return globalize.translate('ErrorDefault');
};

const LibrarySelect: FC<LibrarySelectProps> = ({ label, name, collectionType, path, newName, folders }) => {
    const current = folders.find(folder => path && folder.Locations?.includes(path));
    // A folder without a type holds mixed content
    const options = folders.filter(folder => folder === current || folder.CollectionType === collectionType);

    return (
        <TextField
            select
            name={name}
            label={label}
            defaultValue={current?.Name || options[0]?.Name || NEW_LIBRARY}
            disabled={!!current}
        >
            {options.map(folder => (
                <MenuItem key={folder.ItemId} value={folder.Name || ''}>{folder.Name}</MenuItem>
            ))}
            <MenuItem value={NEW_LIBRARY}>{globalize.translate('OptionNewLibrary', newName)}</MenuItem>
            <MenuItem value=''>{globalize.translate('OptionDoNotAdd')}</MenuItem>
        </TextField>
    );
};

const ConnectPeerDialog: FC<ConnectPeerDialogProps> = ({ peer, onClose }) => {
    const [ name, setName ] = useState(peer?.Name || '');
    const [ url, setUrl ] = useState(peer?.Url || '');
    const { data: folders } = useVirtualFolders();
    const connectPeer = useConnectPeer();

    const newMovieLibraryName = `${name.trim()} ${globalize.translate('Movies')}`.trim();
    const newShowLibraryName = `${name.trim()} ${globalize.translate('Shows')}`.trim();

    const onNameChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => setName(e.target.value), []);
    const onUrlChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => setUrl(e.target.value), []);

    const onSubmit = useCallback((e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const get = (key: string) => data.get(key)?.toString() || '';

        connectPeer.mutate({
            request: {
                Name: name.trim(),
                Url: url.trim(),
                Username: get('Username'),
                Password: get('Password')
            },
            movieLibrary: get('MovieLibrary'),
            showLibrary: get('ShowLibrary'),
            newMovieLibraryName,
            newShowLibraryName
        }, {
            onSuccess: onClose
        });
    }, [ connectPeer, name, newMovieLibraryName, newShowLibraryName, onClose, url ]);

    return (
        <Dialog open onClose={onClose} maxWidth='sm' fullWidth>
            <form onSubmit={onSubmit}>
                <DialogTitle>
                    {globalize.translate(peer ? 'HeaderRenewServerLogin' : 'HeaderConnectServer')}
                </DialogTitle>
                <DialogContent>
                    <Stack spacing={3} sx={{ paddingTop: 1 }}>
                        {connectPeer.isError && (
                            <Alert severity='error'>{getErrorMessage(connectPeer.error)}</Alert>
                        )}
                        <TextField
                            required
                            name='Name'
                            label={globalize.translate('LabelName')}
                            helperText={globalize.translate('ConnectedServerNameHelp')}
                            value={name}
                            onChange={onNameChange}
                        />
                        <TextField
                            required
                            name='Url'
                            type='url'
                            label={globalize.translate('LabelServerAddress')}
                            placeholder='https://jellyfin.example.com'
                            helperText={/^http:/i.test(url) ? globalize.translate('ConnectedServerInsecureHelp') : undefined}
                            value={url}
                            onChange={onUrlChange}
                        />
                        <TextField
                            required
                            name='Username'
                            autoComplete='off'
                            label={globalize.translate('LabelUsername')}
                            helperText={globalize.translate('ConnectedServerUserHelp')}
                        />
                        <TextField
                            name='Password'
                            type='password'
                            autoComplete='new-password'
                            label={globalize.translate('LabelPassword')}
                        />
                        {folders && (
                            <>
                                <LibrarySelect
                                    label={globalize.translate('LabelAddMoviesTo')}
                                    name='MovieLibrary'
                                    collectionType='movies'
                                    path={peer?.MoviesPath}
                                    newName={newMovieLibraryName}
                                    folders={folders}
                                />
                                <LibrarySelect
                                    label={globalize.translate('LabelAddShowsTo')}
                                    name='ShowLibrary'
                                    collectionType='tvshows'
                                    path={peer?.ShowsPath}
                                    newName={newShowLibraryName}
                                    folders={folders}
                                />
                            </>
                        )}
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <Button onClick={onClose} variant='text'>{globalize.translate('ButtonCancel')}</Button>
                    <Button type='submit' loading={connectPeer.isPending} disabled={!folders}>
                        {globalize.translate('Connect')}
                    </Button>
                </DialogActions>
            </form>
        </Dialog>
    );
};

export default ConnectPeerDialog;
