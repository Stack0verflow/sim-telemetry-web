import { BreakpointObserver, type BreakpointState } from '@angular/cdk/layout';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BehaviorSubject, Subject, of, throwError } from 'rxjs';
import type { Car, Game, Track } from '../../shared/interfaces/CommonData';
import type { PublicSetup } from '../../shared/interfaces/Setup';
import { Common } from '../../shared/services/common';
import { Setup as SetupService } from '../../shared/services/setup';
import {
    ALL_FILTER_VALUE,
    MOBILE_FILTER_BREAKPOINT,
    NOT_SPECIFIED_VALUE,
} from '../../shared/utilities/filter';
import { MySetups } from './my-setups';

const games: Game[] = [
    { id: 'game-a', name: 'Game Alpha', abbreviation: 'GA' },
    { id: 'game-b', name: 'Game Beta', abbreviation: 'GB' },
];

const tracks: Track[] = [
    {
        id: 'track-a',
        name: 'Track Alpha',
        abbreviation: 'TA',
        country: 'United States',
        isClockwise: true,
    },
    {
        id: 'track-b',
        name: 'Track Beta',
        abbreviation: 'TB',
        country: 'South Africa',
        isClockwise: false,
    },
];

const cars: Car[] = [
    { id: 'car-a', name: 'Car Alpha', class: 'GT3' },
    { id: 'car-b', name: 'Car Beta', class: 'GT4' },
];

/**
 * Creates a new `PublicSetup` object with default values and optional overrides.
 *
 * @param overrides Partial properties to override the default setup values.
 * @returns A new PublicSetup object with the specified overrides applied.
 */
const makeSetup = (overrides: Partial<PublicSetup> = {}): PublicSetup => ({
    id: 'setup-a',
    name: 'Alpha setup',
    username: 'driver-a',
    userId: 'user-a',
    gameId: 'game-a',
    trackId: 'track-a',
    carId: 'car-a',
    conditions: 'dry',
    sourcePath: null,
    valuesHash: 'hash-a',
    createdAt: '2026-09-01T10:00:00.000Z',
    lastUpdatedAt: '2026-10-01T10:00:00.000Z',
    isPublic: true,
    values: [
        {
            category: 'Tyres',
            key: 'hidden-setting',
            value: 27.5,
            additionalValue: null,
            unit: 'psi',
        },
    ],
    ...overrides,
});

const ownSetups: PublicSetup[] = [
    makeSetup(),
    makeSetup({
        id: 'setup-b',
        name: 'Beta setup',
        gameId: 'game-b',
        trackId: 'track-b',
        carId: null,
        conditions: 'wet',
        lastUpdatedAt: '2026-10-03T10:00:00.000Z',
        isPublic: false,
    }),
    makeSetup({
        id: 'setup-c',
        name: 'Fallback setup',
        gameId: 'missing-game',
        trackId: 'missing-track',
        carId: 'missing-car',
        conditions: '',
        lastUpdatedAt: 'not-a-date',
    }),
];

describe('MySetups', () => {
    let component: MySetups;
    let fixture: ComponentFixture<MySetups>;
    let setupService: jasmine.SpyObj<SetupService>;
    let commonService: jasmine.SpyObj<Common>;
    let breakpointObserver: jasmine.SpyObj<BreakpointObserver>;
    let breakpointState: BehaviorSubject<BreakpointState>;

    beforeEach(async () => {
        setupService = jasmine.createSpyObj<SetupService>('Setup', ['getOwnSetups']);
        commonService = jasmine.createSpyObj<Common>('Common', [
            'getAllGames',
            'getAllTracks',
            'getAllCars',
        ]);
        breakpointObserver = jasmine.createSpyObj<BreakpointObserver>('BreakpointObserver', [
            'observe',
            'isMatched',
        ]);
        breakpointState = new BehaviorSubject<BreakpointState>({
            matches: false,
            breakpoints: { [MOBILE_FILTER_BREAKPOINT]: false },
        });

        setupService.getOwnSetups.and.returnValue(of(ownSetups));
        commonService.getAllGames.and.returnValue(of(games));
        commonService.getAllTracks.and.returnValue(of(tracks));
        commonService.getAllCars.and.returnValue(of(cars));
        breakpointObserver.observe.and.returnValue(breakpointState.asObservable());
        breakpointObserver.isMatched.and.returnValue(false);

        await TestBed.configureTestingModule({
            imports: [MySetups],
            providers: [
                { provide: SetupService, useValue: setupService },
                { provide: Common, useValue: commonService },
                { provide: BreakpointObserver, useValue: breakpointObserver },
            ],
        }).compileComponents();
    });

    function createComponent(): void {
        fixture = TestBed.createComponent(MySetups);
        component = fixture.componentInstance;
        fixture.detectChanges();
    }

    /**
     * Sets the viewport to simulate either a mobile or desktop environment.
     *
     * @param isMobile Whether to simulate a mobile viewport.
     */
    function setMobileViewport(isMobile: boolean): void {
        breakpointObserver.isMatched.and.returnValue(isMobile);
        breakpointState.next({
            matches: isMobile,
            breakpoints: { [MOBILE_FILTER_BREAKPOINT]: isMobile },
        });
    }

    it('loads, enriches and renders owned setups in latest-updated order', () => {
        createComponent();

        expect(setupService.getOwnSetups).toHaveBeenCalledOnceWith();
        expect(commonService.getAllGames).toHaveBeenCalledOnceWith();
        expect(commonService.getAllTracks).toHaveBeenCalledOnceWith();
        expect(commonService.getAllCars).toHaveBeenCalledOnceWith();

        const setups = component['ownSetups']();
        expect(setups.map(({ id }) => id)).toEqual(['setup-b', 'setup-a', 'setup-c']);
        expect(setups[0]).toEqual(
            jasmine.objectContaining({
                gameName: 'Game Beta',
                trackName: 'Track Beta',
                carName: NOT_SPECIFIED_VALUE,
                conditionsName: 'wet',
            }),
        );
        expect(setups[2]).toEqual(
            jasmine.objectContaining({
                gameName: 'Unknown game',
                trackName: 'Unknown track',
                carName: 'Unknown car',
                conditionsName: NOT_SPECIFIED_VALUE,
                lastUpdatedAtLabel: 'Unknown',
            }),
        );

        const host = fixture.nativeElement as HTMLElement;
        const names = Array.from(host.querySelectorAll('.setup-name'), (element) =>
            element.textContent?.trim(),
        );
        expect(names).toEqual(['Beta setup', 'Alpha setup', 'Fallback setup']);
        expect(host.textContent).toContain('Private');
        expect(host.textContent).toContain('Public');
        expect(host.textContent).not.toContain('driver-a');
        expect(host.textContent).not.toContain('hidden-setting');
    });

    it('links every setup card to its details page', () => {
        createComponent();

        const host = fixture.nativeElement as HTMLElement;
        const links = Array.from(host.querySelectorAll<HTMLAnchorElement>('.setup-link'), (link) =>
            link.getAttribute('href'),
        );

        expect(links).toEqual(['/setup/setup-b', '/setup/setup-a', '/setup/setup-c']);
    });

    it('derives unique sorted filter options from owned setups', () => {
        createComponent();

        expect(component['gameNames']()).toEqual(['Game Alpha', 'Game Beta', 'Unknown game']);
        expect(component['trackNames']()).toEqual(['Track Alpha', 'Track Beta', 'Unknown track']);
        expect(component['carNames']()).toEqual(['Car Alpha', NOT_SPECIFIED_VALUE, 'Unknown car']);
        expect(component['conditionNames']()).toEqual(['dry', NOT_SPECIFIED_VALUE, 'wet']);
    });

    it('combines filters and restores all results when filters are reset', () => {
        createComponent();

        component['updateSelectedGame']('Game Alpha');
        component['updateSelectedTrack']('Track Alpha');
        component['updateSelectedCar']('Car Alpha');
        component['updateSelectedConditions']('dry');

        expect(component['filteredSetups']().map(({ id }) => id)).toEqual(['setup-a']);

        component['updateSelectedGame'](ALL_FILTER_VALUE);
        component['updateSelectedTrack'](ALL_FILTER_VALUE);
        component['updateSelectedCar'](ALL_FILTER_VALUE);
        component['updateSelectedConditions'](ALL_FILTER_VALUE);

        expect(component['filteredSetups']().length).toBe(ownSetups.length);
    });

    it('shows loading, empty and error states', () => {
        const pendingSetups = new Subject<PublicSetup[]>();
        setupService.getOwnSetups.and.returnValue(pendingSetups);
        createComponent();

        expect((fixture.nativeElement as HTMLElement).textContent).toContain('Loading your setups');

        pendingSetups.next([]);
        pendingSetups.complete();
        fixture.detectChanges();

        expect((fixture.nativeElement as HTMLElement).textContent).toContain('No setups available');

        fixture.destroy();
        setupService.getOwnSetups.and.returnValue(
            throwError(() => new Error('Unable to load setups')),
        );
        createComponent();

        expect(
            (fixture.nativeElement as HTMLElement).querySelector('[role="alert"]'),
        ).not.toBeNull();
        expect((fixture.nativeElement as HTMLElement).textContent).toContain(
            'Setups could not be loaded',
        );
    });

    it('opens the filter menu only on mobile and closes it while restoring focus', async () => {
        setMobileViewport(true);
        createComponent();

        const host = fixture.nativeElement as HTMLElement;
        const trigger = host.querySelector<HTMLButtonElement>('.mobile-filter-trigger');
        const panel = host.querySelector<HTMLElement>('.filter-panel');
        const closeButton = host.querySelector<HTMLButtonElement>('.filter-panel-close');

        expect(trigger).not.toBeNull();
        expect(panel).not.toBeNull();
        expect(closeButton).not.toBeNull();

        trigger!.style.display = 'inline-flex';
        trigger!.focus();
        trigger!.click();
        fixture.detectChanges();
        await fixture.whenStable();

        expect(component['isFilterMenuOpen']()).toBeTrue();
        expect(trigger!.getAttribute('aria-expanded')).toBe('true');
        expect(panel!.classList).toContain('is-open');
        expect(panel!.getAttribute('role')).toBe('dialog');
        expect(panel!.getAttribute('aria-modal')).toBe('true');

        closeButton!.click();
        fixture.detectChanges();
        await new Promise<void>((resolve) => setTimeout(resolve));

        expect(component['isFilterMenuOpen']()).toBeFalse();
        expect(document.activeElement).toBe(trigger);
    });

    it('closes the filter menu through the backdrop and Escape without clearing filters', () => {
        setMobileViewport(true);
        createComponent();

        const host = fixture.nativeElement as HTMLElement;
        const backdrop = host.querySelector<HTMLElement>('.filter-backdrop');

        component['updateSelectedGame']('Game Alpha');
        component['openFilterMenu']();
        fixture.detectChanges();
        backdrop!.click();

        expect(component['isFilterMenuOpen']()).toBeFalse();
        expect(component['filteredSetups']().map(({ id }) => id)).toEqual(['setup-a']);

        component['openFilterMenu']();
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));

        expect(component['isFilterMenuOpen']()).toBeFalse();
        expect(component['filteredSetups']().map(({ id }) => id)).toEqual(['setup-a']);
    });

    it('resets an open drawer when changing to desktop without clearing filters', () => {
        setMobileViewport(true);
        createComponent();
        component['updateSelectedConditions']('wet');
        component['openFilterMenu']();

        setMobileViewport(false);
        fixture.detectChanges();

        expect(component['isMobileViewport']()).toBeFalse();
        expect(component['isFilterMenuOpen']()).toBeFalse();
        expect(component['filteredSetups']().map(({ id }) => id)).toEqual(['setup-b']);

        component['openFilterMenu']();
        expect(component['isFilterMenuOpen']()).toBeFalse();
    });
});
