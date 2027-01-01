import Accordion from '@mui/material/Accordion';
import AccordionDetails from '@mui/material/AccordionDetails';
import AccordionSummary from '@mui/material/AccordionSummary';
import Typography from '@mui/material/Typography';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import parseISO from 'date-fns/parseISO';
import React, { type FC } from 'react';

import globalize from 'lib/globalize';
import datetime from 'scripts/datetime';

import type { FederationHistoryEntry } from '../types/federation';

interface SyncHistoryProps {
    entries: FederationHistoryEntry[]
}

const getText = ({ AddedCount, RemovedCount, Error: error }: FederationHistoryEntry) => {
    if (error) return error;
    if (!AddedCount && !RemovedCount) return globalize.translate('SyncHistoryOk');
    return globalize.translate('SyncHistoryChanges', AddedCount, RemovedCount);
};

const SyncHistory: FC<SyncHistoryProps> = ({ entries }) => (
    <Accordion disableGutters>
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            {globalize.translate('HeaderSyncHistory')}
        </AccordionSummary>
        <AccordionDetails>
            {entries.map(entry => (
                <Typography key={entry.DateUtc} variant='body2' color={entry.Error ? 'error' : undefined}>
                    {datetime.toLocaleString(parseISO(entry.DateUtc))}: {getText(entry)}
                </Typography>
            ))}
        </AccordionDetails>
    </Accordion>
);

export default SyncHistory;
