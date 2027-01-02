import type { DuplicateMovie, DuplicateMovieGroup } from '../types/duplicates';

/** The ids stay the same while the group does, so this also works as a React key. */
export const getGroupKey = (group: DuplicateMovieGroup) => (
    group.Movies.map(movie => movie.Id).sort((a, b) => a.localeCompare(b)).join()
);

export const isShared = (movie: DuplicateMovie) => movie.ServerName != null;

/** Selects the best copy and those that cannot be deleted anyway, or all if they may be different movies. */
export const getInitialKeptIds = ({ IsSuspicious, Movies }: DuplicateMovieGroup) => (
    Movies.filter((movie, index) => IsSuspicious || index === 0 || movie.Blocker).map(movie => movie.Id)
);

/** Checks whether the movie would only be left on servers of other people. */
export const isOnlySharedKept = (kept: DuplicateMovie[], removed: DuplicateMovie[]) => (
    kept.every(isShared) && !removed.every(isShared)
);
