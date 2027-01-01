import Alert from '@mui/material/Alert';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormGroup from '@mui/material/FormGroup';
import Typography from '@mui/material/Typography';
import React, { type ChangeEvent, type FC, useCallback } from 'react';

import globalize from 'lib/globalize';

import { useLibraries, useSetExcludedLibraries } from '../api/useLibraries';

interface SharedLibrariesProps {
    peerId: string
}

/** Lets an administrator choose which libraries of a connected server are synced. */
const SharedLibraries: FC<SharedLibrariesProps> = ({ peerId }) => {
    const { data: libraries, isError } = useLibraries(peerId);
    const { mutate, isPending, isError: isSaveError } = useSetExcludedLibraries(peerId);

    const onChange = useCallback((e: ChangeEvent<HTMLInputElement>) => {
        const { value, checked } = e.target;
        const excluded = (libraries || []).filter(library => (
            library.Id === value ? !checked : library.IsExcluded
        ));
        mutate(excluded.map(library => library.Id));
    }, [ libraries, mutate ]);

    return (
        <div>
            <Typography>{globalize.translate('HeaderSharedLibraries')}</Typography>
            {isError && (
                <Typography variant='body2' color='text.secondary'>
                    {globalize.translate('ConnectedServerLibrariesError')}
                </Typography>
            )}
            {isSaveError && <Alert severity='error'>{globalize.translate('ErrorDefault')}</Alert>}
            <FormGroup row>
                {libraries?.map(library => (
                    <FormControlLabel
                        key={library.Id}
                        label={library.Name}
                        control={
                            <Checkbox
                                value={library.Id}
                                checked={!library.IsExcluded}
                                disabled={isPending}
                                onChange={onChange}
                            />
                        }
                    />
                ))}
            </FormGroup>
        </div>
    );
};

export default SharedLibraries;
