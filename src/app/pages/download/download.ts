import { Component, OnDestroy, signal } from '@angular/core';
import type { InstallerArtifact } from '../../shared/interfaces/Installer';
import { MatIconModule } from '@angular/material/icon';

@Component({
    imports: [MatIconModule],
    selector: 'app-download',
    styleUrl: './download.scss',
    templateUrl: './download.html',
})
export class Download implements OnDestroy {
    protected readonly installers: readonly InstallerArtifact[] = [
        {
            id: 'exe',
            format: '.exe',
            fileName: 'Sim Telemetry_0.6.2_x64-setup.exe',
            size: '61,3 MB',
            sha256: null,
            publisher: 'Not currently signed',
            downloadUrl: null,
            recommended: true,
        },
        {
            id: 'msi',
            format: '.msi',
            fileName: 'Sim Telemetry_0.6.2_x64_en-US.msi',
            size: '62,5 MB',
            sha256: null,
            publisher: 'Not currently signed',
            downloadUrl: null,
            recommended: false,
        },
    ];

    protected readonly recommendedInstaller = this.installers[0];
    protected readonly copiedInstallerId = signal<InstallerArtifact['id'] | null>(null);

    private feedbackTimeout: ReturnType<typeof setTimeout> | undefined;

    // copies the checksum of the given installer to the clipboard and provides user feedback
    protected async copyChecksum(installer: InstallerArtifact): Promise<void> {
        if (!installer.sha256) {
            return;
        }

        try {
            // copy the checksum to the clipboard
            await navigator.clipboard.writeText(installer.sha256);

            this.copiedInstallerId.set(installer.id);
        } catch {
            this.copiedInstallerId.set(null);
        }

        // clear any existing feedback timeout before setting a new one
        clearTimeout(this.feedbackTimeout);

        this.feedbackTimeout = setTimeout(() => {
            this.copiedInstallerId.set(null);
        }, 3000);
    }

    ngOnDestroy(): void {
        clearTimeout(this.feedbackTimeout);
    }
}
