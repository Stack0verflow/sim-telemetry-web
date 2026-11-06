export interface InstallerArtifact {
    readonly id: 'exe' | 'msi';
    readonly format: '.exe' | '.msi';
    readonly fileName: string | null;
    readonly size: string | null;
    readonly sha256: string | null;
    readonly publisher: string;
    readonly downloadUrl: string | null;
    readonly recommended: boolean;
}
