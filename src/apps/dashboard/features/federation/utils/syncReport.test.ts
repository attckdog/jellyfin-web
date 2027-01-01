import { describe, expect, it } from 'vitest';

import type { FederationPeer } from '../types/federation';
import { getItemTitle, getLibraryNames, getSkippedCount } from './syncReport';

describe('getItemTitle', () => {
    it('should add the year to movies', () => {
        expect(getItemTitle({ Id: '1', Type: 'Movie', Name: 'Film', ProductionYear: 2001, IsNew: false })).toBe('Film (2001)');
        expect(getItemTitle({ Id: '1', Type: 'Movie', Name: 'Film', IsNew: false })).toBe('Film');
    });

    it('should number episodes', () => {
        const episode = { Id: '1', Type: 'Episode', Name: 'Pilot', SeriesName: 'Show', IsNew: false } as const;
        expect(getItemTitle({ ...episode, ParentIndexNumber: 1, IndexNumber: 2 })).toBe('Show S01E02 - Pilot');
        expect(getItemTitle({ ...episode, IndexNumber: 0 })).toBe('Show S00E00 - Pilot');
        expect(getItemTitle(episode)).toBe('Show - Pilot');
    });
});

describe('getSkippedCount', () => {
    it('should add up all reasons', () => {
        const peer = { LastSyncSummary: { SkippedCounts: { AlreadyOwned: 2, MissingSeries: 1 } } } as FederationPeer;
        expect(getSkippedCount(peer)).toBe(3);
        expect(getSkippedCount({} as FederationPeer)).toBe(0);
    });
});

describe('getLibraryNames', () => {
    it('should only return libraries with the folder', () => {
        const folders = [ { Name: 'A', Locations: [ '/x' ] }, { Name: 'B', Locations: [ '/y' ] }, { Name: 'C' } ];
        expect(getLibraryNames(folders, '/x')).toEqual([ 'A' ]);
    });
});
