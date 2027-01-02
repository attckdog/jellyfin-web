/** Why a copy cannot be deleted. */
export type RemovalBlocker = 'NotAllowed' | 'SeveralFiles' | 'SharedFolder' | 'SameFile' | 'KeptFileMissing' | 'DiskError';

export interface DuplicateMovie {
    Id: string
    Name?: string
    ProductionYear?: number
    Path?: string
    /** The folder that is deleted with everything in it. */
    DeletedFolder?: string
    /** Only set for movies that are shared by a connected server. */
    ServerName?: string
    Size?: number
    RunTimeTicks?: number
    Bitrate?: number
    Video?: string
    Audio: string[]
    DateCreated: string
    VersionCount: number
    Blocker?: RemovalBlocker
}

export interface DuplicateMovieGroup {
    IsMatchedByName: boolean
    /** The file names or lengths suggest that these are different movies. */
    IsSuspicious: boolean
    IsIgnored: boolean
    /** The copy that is probably best comes first. */
    Movies: DuplicateMovie[]
}

export interface DuplicateRemovalResult {
    RemovedCount: number
    Blocker?: RemovalBlocker
    Path?: string
}
