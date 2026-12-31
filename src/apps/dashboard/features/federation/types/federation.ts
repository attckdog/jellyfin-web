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
}

export interface AddFederationPeerRequest {
    Name: string
    Url: string
    Username: string
    Password: string
}
