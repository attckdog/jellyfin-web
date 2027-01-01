export type FederationSkipReason = 'AlreadyOwned'
    | 'OnOtherServer'
    | 'NotOwnedByPeer'
    | 'DuplicateOnPeer'
    | 'MissingEpisodeNumber'
    | 'MissingSeries'
    | 'Hidden';

/** The totals of the last successful sync. */
export interface FederationSyncSummary {
    MovieCount: number
    EpisodeCount: number
    AddedCount: number
    RemovedCount: number
    SkippedCounts: Partial<Record<FederationSkipReason, number>>
}

/** What the last successful sync did with a movie or episode. */
export interface FederationSyncItem {
    /** The id on the other server. */
    Id: string
    SeriesId?: string
    Type: 'Movie' | 'Episode'
    Name?: string
    ProductionYear?: number
    SeriesName?: string
    ParentIndexNumber?: number
    IndexNumber?: number
    IsNew: boolean
    SkipReason?: FederationSkipReason
    Path?: string
    ExistingPath?: string
    ExistingServer?: string
}

/** A sync that changed something or failed. */
export interface FederationHistoryEntry {
    DateUtc: string
    AddedCount: number
    RemovedCount: number
    Error?: string
}

/** A library on the other server. */
export interface FederationLibrary {
    Id: string
    Name: string
    IsExcluded: boolean
}

export interface FederationSyncReport {
    Items: FederationSyncItem[]
    TotalRecordCount: number
}

/** A connected server, as returned by the federation API of this fork. */
export interface FederationPeer {
    Id: string
    Name: string
    Url: string
    MoviesPath: string
    ShowsPath: string
    LastSyncUtc?: string
    LastError?: string
    ItemCount: number
    IsSyncing?: boolean
    LastSyncSummary?: FederationSyncSummary
    IsLoginExpired?: boolean
    History?: FederationHistoryEntry[]
}

export interface AddFederationPeerRequest {
    Name: string
    Url: string
    Username: string
    Password: string
}
