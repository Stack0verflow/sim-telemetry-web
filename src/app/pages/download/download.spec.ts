import { ComponentFixture, TestBed } from '@angular/core/testing';
import type { InstallerArtifact } from '../../shared/interfaces/Installer';
import { Download } from './download';

const getTextContent = (elements?: NodeListOf<Element>): string[] =>
    elements ? Array.from(elements, (element) => element.textContent?.trim() ?? '') : [];

const getInstallerWithChecksum = (component: Download, sha256: string): InstallerArtifact => {
    const { installers } = component as unknown as {
        installers: readonly InstallerArtifact[];
    };

    return { ...installers[0], sha256 };
};

const copyChecksum = (component: Download, installer: InstallerArtifact): Promise<void> =>
    (
        component as unknown as {
            copyChecksum(value: InstallerArtifact): Promise<void>;
        }
    ).copyChecksum(installer);

describe('Download', () => {
    let component: Download;
    let fixture: ComponentFixture<Download>;
    let element: HTMLElement;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [Download],
        }).compileComponents();

        fixture = TestBed.createComponent(Download);
        component = fixture.componentInstance;
        element = fixture.nativeElement as HTMLElement;

        fixture.detectChanges();
        await fixture.whenStable();
    });

    it('should present the download page and all major sections', () => {
        expect(element.querySelectorAll('h1').length).toBe(1);
        expect(element.querySelector('h1')?.textContent?.trim()).toBe('Download Sim Telemetry');
        expect(getTextContent(element.querySelectorAll('section h2'))).toEqual([
            'Platform and installer choices',
            'System requirements',
            'Installation',
            'Getting started',
            'Updating',
            'Uninstalling',
            'Download verification',
        ]);
    });

    it('should show the current release metadata and alpha warning', () => {
        const releaseMetadata = element.querySelector<HTMLElement>('.release-meta');
        const warning = element.querySelector<HTMLElement>('.warning-icon');

        expect(releaseMetadata?.textContent).toContain('Version 0.6.2');
        expect(releaseMetadata?.querySelector('.status-badge')?.textContent?.trim()).toBe('Alpha');
        expect(releaseMetadata?.textContent).toContain('Released 18 September 2026');
        expect(warning?.textContent?.trim()).toBe('warning_amber');
        expect(warning?.classList).toContain('material-icons-outlined');
        expect(warning?.parentElement?.textContent).toContain(
            'This version is still in alpha and may contain bugs or issues.',
        );
    });

    it('should expose an accessible platform support table', () => {
        const expectedRows = [
            ['Windows', 'x64', '.exe', 'Recommended'],
            ['Windows', 'x64', '.msi', 'Available'],
            ['Linux', '-', '-', 'Currently not supported'],
            ['macOS', '-', '-', 'Currently not supported'],
        ];

        const wrapper = element.querySelector<HTMLElement>('.data-table-wrapper');
        const table = wrapper?.querySelector('table');
        const rows = Array.from(table?.querySelectorAll('tbody tr') ?? []).map((row) =>
            getTextContent(row.querySelectorAll('th, td')),
        );

        expect(getTextContent(table?.querySelectorAll('thead th[scope="col"]'))).toEqual([
            'Platform',
            'Architecture',
            'Installer',
            'Status',
        ]);
        expect(rows).toEqual(expectedRows);
        expect(table?.querySelectorAll('tbody th[scope="row"]').length).toBe(expectedRows.length);
        expect(wrapper?.getAttribute('tabindex')).toBe('0');
        expect(wrapper?.getAttribute('aria-label')).toBe('Scrollable installer table');
    });

    it('should list the installation and first-launch steps', () => {
        const installation = element.querySelector<HTMLElement>(
            'section[aria-labelledby="installation-title"]',
        );
        const gettingStarted = element.querySelector<HTMLElement>(
            'section[aria-labelledby="getting-started-title"]',
        );

        expect(getTextContent(installation?.querySelectorAll('.numbered-list li'))).toEqual([
            'Download the selected installer.',
            'Open the downloaded file.',
            "Follow the installer's prompts.",
            'Launch Sim Telemetry from the Start menu or via desktop shortcut.',
        ]);
        expect(installation?.querySelector('.warning-callout')?.textContent).toContain(
            'not code-signed',
        );
        expect(getTextContent(gettingStarted?.querySelectorAll('.numbered-list li'))).toEqual([
            'Launch Sim Telemetry.',
            'Automatic installed game and setup detection is allowed by default.',
            'If a game is not found, add its installation folder under Settings.',
            'Choose your unit system and preferred telemetry sampling rate.',
            'Start the supported simulator.',
            'Open Live Session and begin recording.',
        ]);
    });

    it('should explain manual updates, uninstalling and local data retention', () => {
        const updateSection = element.querySelector<HTMLElement>('.update-section');
        const uninstallSection = element.querySelector<HTMLElement>(
            'section[aria-labelledby="uninstalling-title"]',
        );

        expect(updateSection?.textContent).toContain('no automatic update mechanism is provided');
        expect(uninstallSection?.textContent).toContain(
            'Recorded sessions, the local database and analysis models are retained by default.',
        );
        expect(uninstallSection?.textContent).toContain('remove data');
        expect(uninstallSection?.querySelector('.path-code')?.textContent?.trim()).toBe(
            '%AppData%\\Roaming\\com.lengyel.sim-telemetry',
        );
        expect(uninstallSection?.textContent).toContain(
            'Uninstalling does not affect synchronized cloud data.',
        );
    });

    it('should show accurate metadata and unavailable actions for both installers', () => {
        const cards = Array.from(element.querySelectorAll<HTMLElement>('.artifact-card'));
        const expectedArtifacts = [
            {
                fileName: 'Sim Telemetry_0.6.2_x64-setup.exe',
                format: '.exe installer',
                size: '61,3 MB',
            },
            {
                fileName: 'Sim Telemetry_0.6.2_x64_en-US.msi',
                format: '.msi installer',
                size: '62,5 MB',
            },
        ];

        expect(cards.length).toBe(expectedArtifacts.length);

        cards.forEach((card, index) => {
            const artifact = expectedArtifacts[index];
            const details = getTextContent(card.querySelectorAll('.artifact-details dd'));
            const copyButton = card.querySelector<HTMLButtonElement>('.copy-button');
            const downloadButton = card.querySelector<HTMLButtonElement>('.button-secondary');

            expect(card.querySelector('h3')?.textContent?.trim()).toBe(artifact.format);
            expect(details).toEqual([
                artifact.fileName,
                '0.6.2',
                'x64',
                artifact.size,
                'Not currently signed',
            ]);
            expect(card.querySelector('.checksum-block code')?.textContent?.trim()).toBe(
                'Pending publication',
            );
            expect(copyButton?.disabled).toBeTrue();
            expect(downloadButton?.disabled).toBeTrue();
            expect(downloadButton?.textContent).toContain('Unavailable');
        });

        expect(cards[0].querySelector('.recommended')?.textContent?.trim()).toBe('Recommended');
        expect(cards[1].querySelector('.recommended')).toBeNull();
    });

    it('should copy a published checksum and announce success', async () => {
        const checksum = 'f'.repeat(64);
        const installer = getInstallerWithChecksum(component, checksum);
        const writeText = jasmine.createSpy('writeText').and.returnValue(Promise.resolve());

        spyOnProperty(navigator, 'clipboard', 'get').and.returnValue({
            writeText,
        } as unknown as Clipboard);

        await copyChecksum(component, installer);
        fixture.detectChanges();

        expect(writeText).toHaveBeenCalledOnceWith(checksum);
    });

    it('should ignore installers whose checksum has not been published', async () => {
        const writeText = jasmine.createSpy('writeText').and.returnValue(Promise.resolve());
        spyOnProperty(navigator, 'clipboard', 'get').and.returnValue({
            writeText,
        } as unknown as Clipboard);

        await copyChecksum(component, getInstallerWithChecksum(component, ''));

        expect(writeText).not.toHaveBeenCalled();
        expect(component['copiedInstallerId']()).toBeNull();
    });
});
