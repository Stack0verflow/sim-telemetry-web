import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Home } from './home';

describe('Home', () => {
    let fixture: ComponentFixture<Home>;
    let element: HTMLElement;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [Home],
            providers: [provideRouter([])],
        }).compileComponents();

        fixture = TestBed.createComponent(Home);
        element = fixture.nativeElement as HTMLElement;

        fixture.detectChanges();
        await fixture.whenStable();
    });

    it('should present the product and its major features', () => {
        expect(element.querySelector('h1')?.textContent).toContain(
            "Find the time you're leaving on track",
        );

        const headings = Array.from(element.querySelectorAll('h2')).map((heading) =>
            heading.textContent?.trim(),
        );

        expect(headings).toContain('A clearer path to a faster lap');
        expect(headings).toContain('Every stage of a session, connected');
        expect(headings).toContain('Supported games');
        expect(headings).toContain('Make your next session more useful than the last');
    });

    it('should link its calls to action to the relevant pages', () => {
        const links = Array.from(element.querySelectorAll<HTMLAnchorElement>('a'));
        const downloadLinks = links.filter((link) => link.getAttribute('href') === '/download');
        const supportedContentLinks = links.filter(
            (link) => link.getAttribute('href') === '/supported-content',
        );

        expect(downloadLinks.length).toBe(2);
        expect(supportedContentLinks.length).toBe(3);
    });

    it('should use all required screenshots with descriptive alternative text', () => {
        const requiredScreenshots = [
            'dashboard.png',
            'live_session.png',
            'session_analysis.png',
            'lap_comparison_maps.png',
            'lap_comparison_graphs.png',
            'ai_coach.png',
            'setup_comparison.png',
        ];
        const images = Array.from(element.querySelectorAll<HTMLImageElement>('img')).filter(
            (image) => image.getAttribute('src')?.startsWith('screenshots/desktop/'),
        );

        expect(images.length).toBe(requiredScreenshots.length);
        requiredScreenshots.forEach((fileName) => {
            const image = images.find((candidate) =>
                candidate.getAttribute('src')?.endsWith(fileName),
            );

            expect(image).withContext(`Missing ${fileName}`).toBeTruthy();
            expect(image?.getAttribute('alt')?.trim().length)
                .withContext(`Missing alternative text for ${fileName}`)
                .toBeGreaterThan(20);
        });
    });

    it('should show a compact icon for every supported game', () => {
        const expectedIcons = new Map([
            ['acc', 'game-icons/acc.png'],
            ['lmu', 'game-icons/lmu.png'],
            ['f1-2020', 'game-icons/f12020.png'],
        ]);

        expectedIcons.forEach((source, game) => {
            const icon = element.querySelector<HTMLImageElement>(
                `[data-game="${game}"] .game-icon`,
            );

            expect(icon).withContext(`Missing icon for ${game}`).toBeTruthy();
            expect(icon?.getAttribute('src')).toBe(source);
            expect(icon?.getAttribute('width')).toBe('50');
            expect(icon?.getAttribute('height')).toBe('50');
            expect(icon?.getAttribute('alt')).toBe('');
        });
    });

    it('should show accurate support levels for each game', () => {
        const acc = element.querySelector<HTMLElement>('[data-game="acc"]');
        const lmu = element.querySelector<HTMLElement>('[data-game="lmu"]');
        const f1 = element.querySelector<HTMLElement>('[data-game="f1-2020"]');

        expect(acc?.textContent).toContain('Telemetry recording');
        expect(acc?.querySelectorAll('.available').length).toBe(2);
        expect(lmu?.textContent).toContain('Planned');
        expect(lmu?.textContent).toContain('Supported');
        expect(f1?.textContent).toContain('Setup management');
        expect(f1?.textContent).toContain('Telemetry recording');
        expect(f1?.textContent).toContain('Planned');
    });
});
