import { ComponentFixture, TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { SupportedContent } from './supported-content';

const sortByName = (first: string, second: string): number =>
    first.localeCompare(second, undefined, { sensitivity: 'base' });

const getTextContent = (elements: NodeListOf<Element>): string[] =>
    Array.from(elements, (element) => element.textContent?.trim() ?? '');

describe('SupportedContent', () => {
    let fixture: ComponentFixture<SupportedContent>;
    let element: HTMLElement;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [SupportedContent],
        }).compileComponents();

        fixture = TestBed.createComponent(SupportedContent);
        element = fixture.nativeElement as HTMLElement;

        fixture.detectChanges();
        await fixture.whenStable();
    });

    it('should present the catalogue and its major sections', () => {
        expect(element.querySelector('h1')?.textContent).toContain('Supported content');

        const headings = getTextContent(element.querySelectorAll('h2'));

        expect(headings).toEqual(['Track layouts', 'Cars by class']);
    });

    it('should calculate its summary from the environment data', () => {
        const mappedTrackCount = environment.supportedTrackLayouts.filter(
            ({ imagePath }) => imagePath,
        ).length;
        const carClassCount = Object.keys(environment.supportedCars).length;
        const carCount = Object.values(environment.supportedCars).reduce(
            (total, cars) => total + cars.length,
            0,
        );
        const summary = Array.from(element.querySelectorAll<HTMLElement>('.summary-card')).map(
            (card) => ({
                label: card.querySelector('dt')?.textContent?.trim(),
                value: Number(card.querySelector('dd')?.textContent?.trim()),
            }),
        );

        expect(summary).toEqual([
            { label: 'Track layouts', value: environment.supportedTrackLayouts.length },
            { label: 'Track maps', value: mappedTrackCount },
            { label: 'Cars', value: carCount },
            { label: 'Car classes', value: carClassCount },
        ]);
    });

    it('should render mapped tracks first with their track maps and square country flags', () => {
        const expectedTracks = environment.supportedTrackLayouts
            .filter(({ imagePath }) => imagePath)
            .sort((first, second) => sortByName(first.name, second.name));
        const cards = Array.from(
            element.querySelectorAll<HTMLElement>('.track-map-grid .track-card'),
        );

        expect(cards.length).toBe(expectedTracks.length);

        cards.forEach((card, index) => {
            const track = expectedTracks[index];
            const trackMap = card.querySelector<HTMLImageElement>('.track-layout-image');
            const countryFlag = card.querySelector<HTMLImageElement>('.track-country-flag');
            const countryPath = track.country.replaceAll(/\s+/g, '_').toLowerCase();

            expect(card.querySelector('figcaption')?.textContent?.trim()).toBe(track.name);
            expect(trackMap?.getAttribute('src')).toBe(track.imagePath);
            expect(trackMap?.getAttribute('alt')).toBe(`${track.name} track layout`);
            expect(countryFlag?.getAttribute('src')).toBe(
                `country-flags/square/${countryPath}.svg`,
            );
            expect(countryFlag?.getAttribute('alt')).toBe(`${track.country} flag`);
            expect(countryFlag?.getAttribute('aria-hidden')).toBe('true');
        });
    });

    it('should render every track exactly once and sort both track collections', () => {
        const mappedNames = getTextContent(
            element.querySelectorAll('.track-map-grid .track-card figcaption'),
        );
        const remainingNames = getTextContent(element.querySelectorAll('.track-name-list li'));

        const expectedMappedNames = environment.supportedTrackLayouts
            .filter(({ imagePath }) => imagePath)
            .map(({ name }) => name)
            .sort(sortByName);
        const expectedRemainingNames = environment.supportedTrackLayouts
            .filter(({ imagePath }) => !imagePath)
            .map(({ name }) => name)
            .sort(sortByName);
        const expectedAllNames = environment.supportedTrackLayouts
            .map(({ name }) => name)
            .sort(sortByName);

        expect(mappedNames).toEqual(expectedMappedNames);
        expect(remainingNames).toEqual(expectedRemainingNames);
        expect([...mappedNames, ...remainingNames].sort(sortByName)).toEqual(expectedAllNames);
    });

    it('should group all cars by class and sort the classes and cars alphabetically', () => {
        const expectedGroups = Object.entries(environment.supportedCars)
            .map(([name, cars]) => ({
                cars: [...cars].sort(sortByName),
                name,
            }))
            .sort((first, second) => sortByName(first.name, second.name));
        const cards = Array.from(
            element.querySelectorAll<HTMLElement>('.car-class-list .car-class-card'),
        );

        expect(cards.length).toBe(expectedGroups.length);

        cards.forEach((card, index) => {
            const group = expectedGroups[index];
            const cars = getTextContent(card.querySelectorAll('.car-list li'));

            expect(card.querySelector('h3')?.textContent?.trim()).toBe(group.name);
            expect(card.querySelector('.count-badge')?.textContent).toContain(
                `${group.cars.length} cars`,
            );
            expect(cars).toEqual(group.cars);
        });
    });
});
