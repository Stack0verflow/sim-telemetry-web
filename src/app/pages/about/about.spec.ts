import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { About } from './about';

const getTextContent = (elements?: NodeListOf<Element>): string[] =>
    elements ? Array.from(elements, (element) => element.textContent?.trim() ?? '') : [];

describe('About', () => {
    let fixture: ComponentFixture<About>;
    let element: HTMLElement;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [About],
            providers: [provideRouter([])],
        }).compileComponents();

        fixture = TestBed.createComponent(About);
        element = fixture.nativeElement as HTMLElement;

        fixture.detectChanges();
        await fixture.whenStable();
    });

    it('should present the project and all major sections', () => {
        expect(element.querySelectorAll('h1').length).toBe(1);
        expect(element.querySelector('h1')?.textContent?.trim()).toBe('About Sim Telemetry');

        const headings = getTextContent(element.querySelectorAll('h2'));

        expect(headings).toContain('Record and understand every session');
        expect(headings).toContain('Take selected data beyond one machine');
        expect(headings).toContain('Why Sim Telemetry exists');
        expect(headings).toContain('How the platform works');
        expect(headings).toContain('Local and synchronized data');
        expect(headings).toContain('Data and privacy');
        expect(headings).toContain('Project status');
        expect(headings).toContain('Contact and contribution');
    });

    it('should explain that the project is free and list its goals', () => {
        const callout = element.querySelector<HTMLElement>('.free-callout');
        const goals = getTextContent(element.querySelectorAll('.goal-grid .goal-card'));

        expect(callout?.querySelector('.free-badge')?.textContent?.trim()).toBe('Free');
        expect(callout?.textContent).toContain('No subscription');
        expect(callout?.textContent).toContain('does not require any purchase');
        expect(goals.length).toBe(6);
        expect(goals).toContain('Keep every driver in control of their data.');
        expect(goals).toContain('Provide every player with a useful analysis platform for free.');
    });

    it('should describe the platform flow and both application capabilities', () => {
        const flow = element.querySelector<HTMLElement>('.architecture-flow');
        const capabilityCards = Array.from(
            element.querySelectorAll<HTMLElement>('.capability-grid .capability-card'),
        );

        expect(flow?.getAttribute('aria-label')).toBe('Sim Telemetry data flow');
        expect(getTextContent(flow?.querySelectorAll('.architecture-node h3'))).toEqual([
            'Racing simulator',
            'Desktop application',
            'Web application',
        ]);
        expect(flow?.querySelector('.sync-connector')?.textContent).toContain(
            'Optional synchronization',
        );
        expect(capabilityCards.length).toBe(2);
        expect(capabilityCards[0].querySelector('h3')?.textContent?.trim()).toBe(
            'Desktop application',
        );
        expect(capabilityCards[0].querySelectorAll('li').length).toBe(5);
        expect(capabilityCards[1].querySelector('h3')?.textContent?.trim()).toBe('Web application');
        expect(capabilityCards[1].querySelectorAll('li').length).toBe(5);
    });

    it('should show the complete local, synchronization and visibility policy', () => {
        const expectedPolicy = [
            ['Account profile', 'Optional', 'Yes', 'Private by default'],
            ['Raw telemetry', 'Yes', 'No', 'Private'],
            ['Session summaries', 'Yes', 'Optional', 'Private by default'],
            ['Analysis results', 'Yes', 'Optional', 'Private by default'],
            ['Car setups', 'Yes', 'Optional', 'Private by default'],
            ['Public profile statistics', 'Yes', 'Opt-in', 'Private by default'],
        ];
        const wrapper = element.querySelector<HTMLElement>('.data-table-wrapper');
        const table = wrapper?.querySelector('table');
        const rows = Array.from(table?.querySelectorAll('tbody tr') ?? []).map((row) =>
            getTextContent(row.querySelectorAll('th, td')),
        );

        expect(table?.querySelector('caption')?.textContent?.trim()).toBe(
            'Data storage and visibility',
        );
        expect(getTextContent(table?.querySelectorAll('thead th[scope="col"]'))).toEqual([
            'Data',
            'Stored locally',
            'Synchronized',
            'Visibility',
        ]);
        expect(rows).toEqual(expectedPolicy);
        expect(table?.querySelectorAll('tbody th[scope="row"]').length).toBe(expectedPolicy.length);
        expect(wrapper?.getAttribute('tabindex')).toBe('0');
        expect(element.querySelector('.privacy-statement')?.textContent).toContain(
            'remains private unless you explicitly choose to share it publicly',
        );
    });

    it('should show the current release, operating systems and release link', () => {
        const statusCards = Array.from(
            element.querySelectorAll<HTMLElement>('.status-overview .status-card'),
        );
        const releaseCard = statusCards[0];
        const platformRows = Array.from(
            statusCards[1].querySelectorAll('.platform-list > div'),
        ).map((row) => getTextContent(row.querySelectorAll('dt, dd')));
        const releaseLink = releaseCard.querySelector<HTMLAnchorElement>('a');

        expect(releaseCard.textContent).toContain('0.6.2');
        expect(releaseCard.textContent).toContain('Alpha');
        expect(releaseCard.textContent).toContain('18 September 2026');
        expect(releaseLink?.getAttribute('href')).toBe('/releases');
        expect(platformRows).toEqual([
            ['Windows', 'Supported'],
            ['Linux', 'In progress'],
            ['macOS', 'In progress'],
        ]);
    });

    it('should show accurate support levels and icons for every game', () => {
        const expectedGames = [
            {
                alt: 'ACC icon',
                id: 'acc',
                source: 'game-icons/acc.png',
                statuses: ['Supported', 'Supported'],
            },
            {
                alt: 'LMU icon',
                id: 'lmu',
                source: 'game-icons/lmu.png',
                statuses: ['Planned', 'Supported'],
            },
            {
                alt: 'F1 2020 icon',
                id: 'f1-2020',
                source: 'game-icons/f12020.png',
                statuses: ['Planned', 'Planned'],
            },
        ];

        expectedGames.forEach(({ alt, id, source, statuses }) => {
            const card = element.querySelector<HTMLElement>(`[data-game="${id}"]`);
            const icon = card?.querySelector<HTMLImageElement>('img');

            expect(card).withContext(`Missing card for ${id}`).toBeTruthy();
            expect(icon?.getAttribute('src')).toBe(source);
            expect(icon?.getAttribute('alt')).toBe(alt);
            expect(icon?.getAttribute('width')).toBe('50');
            expect(icon?.getAttribute('height')).toBe('50');
            expect(getTextContent(card?.querySelectorAll('dd'))).toEqual(statuses);
        });
    });

    it('should provide the project contact email', () => {
        const contact = element.querySelector<HTMLElement>('.contact-section');
        const emailLink = contact?.querySelector<HTMLAnchorElement>('a');

        expect(contact?.querySelector('h2')?.textContent?.trim()).toBe('Contact and contribution');
        expect(emailLink?.textContent?.trim()).toBe('sim.telemetry@gmail.com');
        expect(emailLink?.getAttribute('href')).toBe('mailto:sim.telemetry@gmail.com');
    });
});
