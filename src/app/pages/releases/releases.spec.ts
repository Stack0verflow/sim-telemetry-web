import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Releases } from './releases';

const getTextContent = (elements?: NodeListOf<Element>): string[] =>
    elements ? Array.from(elements, (element) => element.textContent?.trim() ?? '') : [];

const currentReleaseNotes = [
    'Fixed initial dark screen and long loading time when launching the application.',
    'Created a loading indicator to improve user experience during application startup.',
    'Improved the layout design of the card elements.',
    "Fixed the car class selector's default option if no options are available.",
    'A default image is now displayed when no track map is available during live sessions.',
];

const previousReleases = [
    {
        date: '12 September 2026',
        notes: ['Upgraded the application environment to a newer version.'],
        type: 'Alpha',
        version: '0.6.1',
    },
    {
        date: '11 September 2026',
        notes: [
            'Refactored how the telemetry recording works to be able to support different games.',
            'Improved the metrics calculation for the analysis.',
        ],
        type: 'Alpha',
        version: '0.6.0',
    },
    {
        date: '7 September 2026',
        notes: [
            "Now it's possible to generate a training plan for the selected focus area.",
            'The app now tracks the training progress after each session.',
        ],
        type: 'Alpha',
        version: '0.5.0',
    },
    {
        date: '29 August 2026',
        notes: [
            "Updated the user settings. Now it's possible to enable or disable sound effects and show the confidence values on the analysis page.",
            "Now it's possible to record sessions with different sampling rates.",
            'Improved the default font size selection.',
            'Enhanced the analysis tool to provide more detailed insights and feedback.',
            'Improved how the app handles the corner regions.',
        ],
        type: 'Alpha',
        version: '0.4.0',
    },
];

describe('Releases', () => {
    let fixture: ComponentFixture<Releases>;
    let element: HTMLElement;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [Releases],
        }).compileComponents();

        fixture = TestBed.createComponent(Releases);
        element = fixture.nativeElement as HTMLElement;

        fixture.detectChanges();
        await fixture.whenStable();
    });

    it('should present the release catalogue and current release metadata', () => {
        const currentRelease = element.querySelector<HTMLElement>('.release-card');

        expect(element.querySelectorAll('h1').length).toBe(1);
        expect(element.querySelector('h1')?.textContent?.trim()).toBe('Releases');
        expect(currentRelease?.querySelector('h2')?.textContent?.trim()).toBe('Current release');
        expect(currentRelease?.querySelector('#current-release-title')?.textContent?.trim()).toBe(
            '0.6.2',
        );
        expect(
            currentRelease?.querySelector('.release-header .text-secondary')?.textContent,
        ).toContain('18 September 2026');
        expect(currentRelease?.querySelector('.status-badge')?.textContent?.trim()).toBe('Alpha');
    });

    it('should list every note for the current release', () => {
        const releaseNote = element.querySelector<HTMLElement>('.release-card .release-note');

        expect(releaseNote?.querySelector('h3')?.textContent?.trim()).toBe('Release notes');
        expect(getTextContent(releaseNote?.querySelectorAll('li'))).toEqual(currentReleaseNotes);
    });

    it('should show previous releases in descending version order with accurate notes', () => {
        const rows = Array.from(
            element.querySelectorAll<HTMLTableRowElement>('.data-table-wrapper tbody tr'),
        );

        expect(rows.length).toBe(previousReleases.length);

        rows.forEach((row, index) => {
            const expectedRelease = previousReleases[index];
            const cells = row.querySelectorAll('td');

            expect(row.querySelector('th[scope="row"]')?.textContent?.trim()).toBe(
                expectedRelease.version,
            );
            expect(cells[0]?.textContent?.trim()).toBe(expectedRelease.date);
            expect(cells[1]?.querySelector('.status-badge')?.textContent?.trim()).toBe(
                expectedRelease.type,
            );
            expect(getTextContent(cells[2]?.querySelectorAll('li'))).toEqual(expectedRelease.notes);
        });
    });

    it('should expose an accessible release history table', () => {
        const currentReleaseSection = element.querySelector<HTMLElement>(
            'section[aria-labelledby="current-release-title"]',
        );
        const tableWrapper = element.querySelector<HTMLElement>('.data-table-wrapper');
        const table = tableWrapper?.querySelector('table');

        expect(currentReleaseSection?.querySelector('#current-release-title')).toBeTruthy();
        expect(table?.querySelector('caption')?.textContent?.trim()).toBe('Previous releases');
        expect(getTextContent(table?.querySelectorAll('thead th[scope="col"]'))).toEqual([
            'Version',
            'Release date',
            'Release type',
            'Release notes',
        ]);
        expect(table?.querySelectorAll('tbody th[scope="row"]').length).toBe(
            previousReleases.length,
        );
        expect(tableWrapper?.getAttribute('tabindex')).toBe('0');
        expect(tableWrapper?.getAttribute('aria-label')?.trim()).toBeTruthy();
    });
});
