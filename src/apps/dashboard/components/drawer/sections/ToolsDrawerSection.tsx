import FileCopy from '@mui/icons-material/FileCopy';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import ListSubheader from '@mui/material/ListSubheader';
import React from 'react';

import ListItemLink from 'components/ListItemLink';
import globalize from 'lib/globalize';

const ToolsDrawerSection = () => {
    return (
        <List
            aria-labelledby='tools-subheader'
            subheader={
                <ListSubheader component='div' id='tools-subheader'>
                    {globalize.translate('HeaderTools')}
                </ListSubheader>
            }
        >
            <ListItem disablePadding>
                <ListItemLink to='/dashboard/tools/duplicates'>
                    <ListItemIcon>
                        <FileCopy />
                    </ListItemIcon>
                    <ListItemText primary={globalize.translate('HeaderDuplicateMovies')} />
                </ListItemLink>
            </ListItem>
        </List>
    );
};

export default ToolsDrawerSection;
