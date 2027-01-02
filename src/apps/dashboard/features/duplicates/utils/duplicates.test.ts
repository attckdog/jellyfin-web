import { describe, expect, it } from 'vitest';

import type { DuplicateMovie } from '../types/duplicates';
import { getGroupKey, getInitialKeptIds, isOnlySharedKept } from './duplicates';

const create = (Id: string, values: Partial<DuplicateMovie> = {}): DuplicateMovie => ({
    Id, Audio: [], DateCreated: '2027-01-01T00:00:00Z', VersionCount: 1, ...values
});
const createGroup = (...Movies: DuplicateMovie[]) => ({ IsMatchedByName: false, IsSuspicious: false, IsIgnored: false, Movies });

describe('getGroupKey', () => {
    it('should not depend on the order', () => {
        expect(getGroupKey(createGroup(create('a'), create('b')))).toBe(getGroupKey(createGroup(create('b'), create('a'))));
    });
});

describe('getInitialKeptIds', () => {
    it('should keep the first copy and those that cannot be deleted', () => {
        const group = createGroup(create('a'), create('b'), create('c', { Blocker: 'SharedFolder' }));
        expect(getInitialKeptIds(group)).toEqual([ 'a', 'c' ]);
    });

    it('should keep everything if the movies may be different', () => {
        const group = { ...createGroup(create('a'), create('b')), IsSuspicious: true };
        expect(getInitialKeptIds(group)).toEqual([ 'a', 'b' ]);
    });
});

describe('isOnlySharedKept', () => {
    const own = create('a');
    const shared = create('b', { ServerName: '' });

    it('should only warn when the last own copy is deleted', () => {
        expect(isOnlySharedKept([ shared ], [ own ])).toBe(true);
        expect(isOnlySharedKept([ own ], [ shared ])).toBe(false);
        expect(isOnlySharedKept([ shared ], [ shared ])).toBe(false);
    });
});
