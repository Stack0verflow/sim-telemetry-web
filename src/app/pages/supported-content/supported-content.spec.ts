import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import type { Car } from '../../shared/interfaces/CommonData';
import type { TrackLayoutCard } from '../../shared/interfaces/SupportedContent';
import { Common } from '../../shared/services/common';
import { SupportedContent } from './supported-content';

const sortByName = (first: string, second: string): number =>
    first.localeCompare(second, undefined, { sensitivity: 'base' });

const getTextContent = (elements: NodeListOf<Element>): string[] =>
    Array.from(elements, (element) => element.textContent?.trim() ?? '');

const cars: Car[] = [
    { id: '1', name: 'Porsche 911 GT3 R', class: 'GT3' },
    { id: '2', name: 'Audi R8 LMS GT3', class: 'GT3' },
    { id: '3', name: 'BMW M4 GT4', class: 'GT4' },
];

const trackLayouts: TrackLayoutCard[] = [
    { name: 'Zolder', country: 'Belgium' },
    { name: 'Spa', country: 'Belgium' },
    { name: 'Red Bull Ring', country: 'Austria' },
];

const mappedTrackNames = new Set(['Spa', 'Red Bull Ring']);

describe('SupportedContent', () => {
    let fixture: ComponentFixture<SupportedContent>;
    let element: HTMLElement;
    let commonService: jasmine.SpyObj<Common>;
    let httpTesting: HttpTestingController;

    beforeEach(async () => {
        commonService = jasmine.createSpyObj<Common>('Common', [
            'getAllCars',
            'getAllTrackLayoutCards',
        ]);
        commonService.getAllCars.and.returnValue(of(cars));
        commonService.getAllTrackLayoutCards.and.returnValue(of(trackLayouts));

        await TestBed.configureTestingModule({
            imports: [SupportedContent],
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                { provide: Common, useValue: commonService },
            ],
        }).compileComponents();

        httpTesting = TestBed.inject(HttpTestingController);
        fixture = TestBed.createComponent(SupportedContent);
        element = fixture.nativeElement as HTMLElement;

        fixture.detectChanges();

        httpTesting
            .expectOne('track-layouts/manifest.json')
            .flush(['spa.svg', 'red_bull_ring.svg']);

        await fixture.whenStable();
        fixture.detectChanges();
    });

    afterEach(() => httpTesting.verify());

    it('should present the catalogue and its major sections', () => {
        expect(element.querySelector('h1')?.textContent).toContain('Supported content');

        const headings = getTextContent(element.querySelectorAll('h2'));

        expect(headings).toEqual(['Track layouts', 'Cars by class']);
    });

    it('should calculate its summary from the track and car data', () => {
        const carClassCount = new Set(cars.map((car) => car.class)).size;
        const summary = Array.from(element.querySelectorAll<HTMLElement>('.summary-card')).map(
            (card) => ({
                label: card.querySelector('dt')?.textContent?.trim(),
                value: Number(card.querySelector('dd')?.textContent?.trim()),
            }),
        );

        expect(summary).toEqual([
            { label: 'Track layouts', value: trackLayouts.length },
            { label: 'Track maps', value: mappedTrackNames.size },
            { label: 'Cars', value: cars.length },
            { label: 'Car classes', value: carClassCount },
        ]);
    });

    it('should render mapped tracks first with their track maps and square country flags', () => {
        const expectedTracks = trackLayouts
            .filter(({ name }) => mappedTrackNames.has(name))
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
            expect(trackMap?.getAttribute('src')).toBe(
                `track-layouts/${track.name.replaceAll(/\s+/g, '_').toLowerCase()}.svg`,
            );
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

        const expectedMappedNames = trackLayouts
            .filter(({ name }) => mappedTrackNames.has(name))
            .map(({ name }) => name)
            .sort(sortByName);
        const expectedRemainingNames = trackLayouts
            .filter(({ name }) => !mappedTrackNames.has(name))
            .map(({ name }) => name)
            .sort(sortByName);
        const expectedAllNames = trackLayouts.map(({ name }) => name).sort(sortByName);

        expect(mappedNames).toEqual(expectedMappedNames);
        expect(remainingNames).toEqual(expectedRemainingNames);
        expect([...mappedNames, ...remainingNames].sort(sortByName)).toEqual(expectedAllNames);
        expect(commonService.getAllTrackLayoutCards).toHaveBeenCalledOnceWith();
    });

    it('should group all cars by class and sort the classes and cars alphabetically', () => {
        const carsByClass = cars.reduce<Record<string, string[]>>((groups, car) => {
            (groups[car.class] ??= []).push(car.name);
            return groups;
        }, {});
        const expectedGroups = Object.entries(carsByClass)
            .map(([name, carNames]) => ({
                cars: carNames.sort(sortByName),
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

        expect(commonService.getAllCars).toHaveBeenCalledOnceWith();
    });
});
