import { BreakpointObserver, type BreakpointState } from '@angular/cdk/layout';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BehaviorSubject, of, throwError } from 'rxjs';
import type { Car, Game, Track } from '../../shared/interfaces/CommonData';
import type { PublicSetup, SetupValueWithoutId } from '../../shared/interfaces/Setup';
import { Common } from '../../shared/services/common';
import { Setup as SetupService } from '../../shared/services/setup';
import { SetupComparison } from './setup-comparison';

const MATRIX_DEFAULT_BREAKPOINT = '(width < 1000px)';
const MATRIX_ONLY_BREAKPOINT = '(width < 700px)';

const games: Game[] = [
    { id: 'game-a', name: 'Game Alpha', abbreviation: 'GA' },
    { id: 'game-b', name: 'Game Beta', abbreviation: 'GB' },
];

const tracks: Track[] = [
    {
        id: 'track-a',
        name: 'Track Alpha',
        abbreviation: 'TA',
        country: 'Hungary',
        isClockwise: true,
    },
    {
        id: 'track-b',
        name: 'Track Beta',
        abbreviation: 'TB',
        country: 'Italy',
        isClockwise: false,
    },
];

const cars: Car[] = [
    { id: 'car-a', name: 'Car Alpha', class: 'GT3' },
    { id: 'car-b', name: 'Car Beta', class: 'GT4' },
];

/** Creates a `SetupValueWithoutId` instance with the given values. */
const makeValue = (
    category: string,
    key: string,
    value: number,
    unit: string | null = null,
    additionalValue: string | null = null,
): SetupValueWithoutId => ({ category, key, value, unit, additionalValue });

/** Creates a `PublicSetup` instance with the given ID and optional overrides. */
const makeSetup = (id: string, overrides: Partial<PublicSetup> = {}): PublicSetup => ({
    id,
    name: `Setup ${id.toUpperCase()}`,
    username: `driver-${id}`,
    userId: `user-${id}`,
    gameId: 'game-a',
    trackId: 'track-a',
    carId: 'car-a',
    conditions: 'dry',
    sourcePath: null,
    valuesHash: `hash-${id}`,
    createdAt: '2026-09-01T10:00:00.000Z',
    lastUpdatedAt: '2026-10-01T10:00:00.000Z',
    isPublic: true,
    values: [],
    ...overrides,
});

const setupA = makeSetup('a', {
    values: [
        makeValue('Tyres', 'Pressure', 25, 'psi'),
        makeValue('Aero', 'Front wing', 5),
        makeValue('Electronics', 'Traction control', 3),
    ],
});

const publicSetupB = makeSetup('b', {
    name: 'Public setup B',
    gameId: 'game-b',
    trackId: 'track-b',
    carId: 'car-b',
    conditions: 'wet',
    values: [
        makeValue('Tyres', 'Pressure', 27, 'psi'),
        makeValue('Aero', 'Front wing', 5),
        makeValue('Electronics', 'Traction control', 3),
    ],
});

const ownSetupB = makeSetup('b', {
    ...publicSetupB,
    name: 'Own setup B',
});

const setupC = makeSetup('c', {
    values: [
        makeValue('Tyres', 'Pressure', 25, 'psi'),
        makeValue('Aero', 'Front wing', 7),
        makeValue('Electronics', 'Traction control', 3),
    ],
});

const privateSetupD = makeSetup('d', {
    name: 'Private setup D',
    isPublic: false,
    values: [makeValue('Tyres', 'Pressure', 26, 'psi')],
});

const publicSetups = [setupA, publicSetupB, setupC];
const ownSetups = [ownSetupB, privateSetupD];

describe('SetupComparison', () => {
    let component: SetupComparison;
    let fixture: ComponentFixture<SetupComparison>;
    let setupService: jasmine.SpyObj<SetupService>;
    let commonService: jasmine.SpyObj<Common>;
    let breakpointObserver: jasmine.SpyObj<BreakpointObserver>;
    let matrixDefaultState: BehaviorSubject<BreakpointState>;
    let matrixOnlyState: BehaviorSubject<BreakpointState>;
    let isBelow1000: boolean;
    let isBelow700: boolean;

    beforeEach(async () => {
        setupService = jasmine.createSpyObj<SetupService>('Setup', [
            'getAllPublicSetups',
            'getOwnSetups',
            'getOwnFavoriteSetups',
        ]);
        commonService = jasmine.createSpyObj<Common>('Common', [
            'getAllGames',
            'getAllTracks',
            'getAllCars',
            'getSetupsToCompare',
            'setSetupsToCompare',
            'openSnackBar',
        ]);
        breakpointObserver = jasmine.createSpyObj<BreakpointObserver>('BreakpointObserver', [
            'observe',
            'isMatched',
        ]);

        isBelow1000 = false;
        isBelow700 = false;
        matrixDefaultState = new BehaviorSubject(
            createBreakpointState(MATRIX_DEFAULT_BREAKPOINT, false),
        );
        matrixOnlyState = new BehaviorSubject(createBreakpointState(MATRIX_ONLY_BREAKPOINT, false));

        setupService.getAllPublicSetups.and.returnValue(of(publicSetups));
        setupService.getOwnSetups.and.returnValue(of(ownSetups));
        setupService.getOwnFavoriteSetups.and.returnValue(of([setupC]));
        commonService.getAllGames.and.returnValue(of(games));
        commonService.getAllTracks.and.returnValue(of(tracks));
        commonService.getAllCars.and.returnValue(of(cars));
        commonService.getSetupsToCompare.and.returnValue([]);

        breakpointObserver.observe.and.callFake((query: string | readonly string[]) => {
            const breakpoint = typeof query === 'string' ? query : query[0];
            return breakpoint === MATRIX_DEFAULT_BREAKPOINT
                ? matrixDefaultState.asObservable()
                : matrixOnlyState.asObservable();
        });
        breakpointObserver.isMatched.and.callFake((query: string | readonly string[]) => {
            const breakpoint = typeof query === 'string' ? query : query[0];
            return breakpoint === MATRIX_DEFAULT_BREAKPOINT ? isBelow1000 : isBelow700;
        });

        await TestBed.configureTestingModule({
            imports: [SetupComparison],
            providers: [
                { provide: SetupService, useValue: setupService },
                { provide: Common, useValue: commonService },
                { provide: BreakpointObserver, useValue: breakpointObserver },
            ],
        }).compileComponents();
    });

    function createBreakpointState(query: string, matches: boolean): BreakpointState {
        return { matches, breakpoints: { [query]: matches } };
    }

    /**
     * Sets the viewport state for the matrix breakpoints.
     * @param below1000 Whether the viewport is below 1000px.
     * @param below700 Whether the viewport is below 700px.
     */
    function setViewport(below1000: boolean, below700: boolean): void {
        isBelow1000 = below1000;
        isBelow700 = below700;
        matrixDefaultState.next(createBreakpointState(MATRIX_DEFAULT_BREAKPOINT, below1000));
        matrixOnlyState.next(createBreakpointState(MATRIX_ONLY_BREAKPOINT, below700));
    }

    function createComponent(): void {
        fixture = TestBed.createComponent(SetupComparison);
        component = fixture.componentInstance;
        fixture.detectChanges();
    }

    function setStoredSetups(setups: PublicSetup[]): void {
        commonService.getSetupsToCompare.and.returnValue(setups);
    }

    function selectedSetupIds(): string[] {
        return component['setupsToCompare'].map(({ id }) => id);
    }

    it('loads public and owned setups, deduplicates them, and keeps the owned version', () => {
        createComponent();

        expect(setupService.getAllPublicSetups).toHaveBeenCalledOnceWith();
        expect(setupService.getOwnSetups).toHaveBeenCalledOnceWith();
        expect(setupService.getOwnFavoriteSetups).toHaveBeenCalledOnceWith();
        expect(commonService.getAllGames).toHaveBeenCalledOnceWith();
        expect(commonService.getAllTracks).toHaveBeenCalledOnceWith();
        expect(commonService.getAllCars).toHaveBeenCalledOnceWith();

        const loadedSetups = component['comparisonData']().setups;
        expect(loadedSetups.map(({ id }) => id)).toEqual(['a', 'b', 'c', 'd']);
        expect(loadedSetups.find(({ id }) => id === 'b')?.name).toBe('Own setup B');
        expect(loadedSetups.find(({ id }) => id === 'd')?.isPublic).toBeFalse();
        expect(component['favoriteSetups']).toEqual(['c']);
        expect(component['getRemainingSetupOptions']()).toContain('Setup A - GA - TA - Dry');
    });

    it('keeps public setups available when owned setups or favorites fail to load', () => {
        setupService.getOwnSetups.and.returnValue(
            throwError(() => new Error('Owned setups failed')),
        );
        setupService.getOwnFavoriteSetups.and.returnValue(
            throwError(() => new Error('Favorites failed')),
        );

        createComponent();

        expect(component['comparisonData']().setups.map(({ id }) => id)).toEqual(['a', 'b', 'c']);
        expect(component['favoriteSetups']).toEqual([]);
    });

    it('shows cards by default on desktop and switches views through the button', () => {
        createComponent();
        const host = fixture.nativeElement as HTMLElement;
        const toggle = host.querySelector<HTMLButtonElement>('.view-toggle');

        expect(component['isMatrixView']()).toBeFalse();
        expect(toggle?.textContent?.trim()).toBe('View as matrix');
        expect(host.querySelector('#setups')).not.toBeNull();
        expect(host.querySelector('.comparison-matrix')).toBeNull();

        toggle!.click();
        fixture.detectChanges();

        expect(component['isMatrixView']()).toBeTrue();
        expect(host.querySelector('.view-toggle')?.textContent?.trim()).toBe('View as cards');
        expect(host.querySelector('#setups')).toBeNull();
        expect(host.querySelector('.comparison-matrix')).not.toBeNull();
    });

    it('defaults to matrix below 1000px and forces matrix below 700px', () => {
        setViewport(true, false);
        createComponent();
        const host = fixture.nativeElement as HTMLElement;

        expect(component['isMatrixView']()).toBeTrue();
        expect(host.querySelector('.view-toggle')).not.toBeNull();

        component['toggleComparisonView']();
        fixture.detectChanges();
        expect(component['isMatrixView']()).toBeFalse();

        setViewport(true, true);
        fixture.detectChanges();

        expect(component['isMatrixView']()).toBeTrue();
        expect(host.querySelector('.view-toggle')).toBeNull();

        component['toggleComparisonView']();
        expect(component['isMatrixView']()).toBeTrue();
    });

    it('renders the A, B and C selector labels and matrix headers', () => {
        setViewport(true, false);
        setStoredSetups([setupA, publicSetupB]);
        createComponent();
        const host = fixture.nativeElement as HTMLElement;

        const selectorLabels = Array.from(
            host.querySelectorAll('.matrix-selector h2'),
            ({ textContent }) => textContent?.trim(),
        );
        const headers = Array.from(
            host.querySelectorAll('.comparison-matrix thead th'),
            ({ textContent }) => textContent?.trim(),
        );
        const selectedOptions = Array.from(
            host.querySelectorAll('.matrix-selector .selector-header span'),
            ({ textContent }) => textContent?.replace(/\s+/g, ' ').trim(),
        );

        expect(selectorLabels).toEqual(['Setup A', 'Setup B', 'Setup C']);
        expect(headers).toEqual(['Setting', 'A', 'B', 'C']);
        expect(selectedOptions).toEqual([
            'Setup A - GA - TA - Dry',
            'Public setup B - GB - TB - Wet',
            'Select setup C',
        ]);
    });

    it('builds grouped matrix rows and detects differing and identical values', () => {
        setViewport(true, false);
        setStoredSetups([setupA, publicSetupB, setupC]);
        createComponent();

        const groups = component['matrixGroups']();
        expect(groups.map(({ category }) => category)).toEqual(['Tyres', 'Aero', 'Electronics']);

        const pressure = groups[0].rows[0];
        const frontWing = groups[1].rows[0];
        const tractionControl = groups[2].rows[0];

        expect(pressure.values.map((value) => value?.value ?? null)).toEqual([25, 27, 25]);
        expect(pressure.isDifferent).toBeTrue();
        expect(frontWing.values.map((value) => value?.value ?? null)).toEqual([5, 5, 7]);
        expect(frontWing.isDifferent).toBeTrue();
        expect(tractionControl.isDifferent).toBeFalse();
    });

    it('highlights only differing matrix rows when differences are enabled', () => {
        setViewport(true, false);
        setStoredSetups([setupA, publicSetupB, setupC]);
        createComponent();
        const host = fixture.nativeElement as HTMLElement;

        expect(host.querySelectorAll('.difference-row').length).toBe(0);

        host.querySelector<HTMLInputElement>('mat-checkbox input')!.click();
        fixture.detectChanges();

        expect(component['showDifferences']).toBeTrue();
        expect(host.querySelectorAll('.difference-row').length).toBe(2);
        expect(host.textContent).toContain('Differences highlighted in');
    });

    it('marks a value as different when it is missing from another selected setup', () => {
        setStoredSetups([setupA, privateSetupD]);
        createComponent();

        const aeroRow = component['matrixGroups']()
            .find(({ category }) => category === 'Aero')
            ?.rows.find(({ key }) => key === 'Front wing');

        expect(aeroRow?.values.map((value) => value?.value ?? null)).toEqual([5, null, null]);
        expect(aeroRow?.isDifferent).toBeTrue();
    });

    it('excludes setups selected in other slots and enables slots sequentially', () => {
        setStoredSetups([setupA]);
        createComponent();

        const selectorData = component['matrixSelectorData']();
        expect(selectorData.map(({ disabled }) => disabled)).toEqual([false, false, true]);
        expect(selectorData[0].objects.map(({ id }) => id)).toEqual(['a', 'b', 'c', 'd']);
        expect(selectorData[1].objects.map(({ id }) => id)).toEqual(['b', 'c', 'd']);
    });

    it('keeps a stored setup selectable when it is no longer in the loaded catalog', () => {
        const archivedSetup = makeSetup('archived');
        setStoredSetups([archivedSetup]);
        createComponent();

        const firstSlot = component['matrixSelectorData']()[0];

        expect(firstSlot.selectedOption).toContain('Setup ARCHIVED');
        expect(firstSlot.objects.map(({ id }) => id)).toContain('archived');
    });

    it('adds and replaces matrix setups while preventing duplicate selections', () => {
        setStoredSetups([setupA]);
        createComponent();

        component['selectMatrixSetup'](1, 'b');
        expect(selectedSetupIds()).toEqual(['a', 'b']);

        component['selectMatrixSetup'](0, 'c');
        expect(selectedSetupIds()).toEqual(['c', 'b']);

        const persistenceCalls = commonService.setSetupsToCompare.calls.count();
        component['selectMatrixSetup'](0, 'b');

        expect(selectedSetupIds()).toEqual(['c', 'b']);
        expect(commonService.setSetupsToCompare.calls.count()).toBe(persistenceCalls);
        expect(
            commonService.setSetupsToCompare.calls.mostRecent().args[0].map(({ id }) => id),
        ).toEqual(['c', 'b']);
    });

    it('removes a matrix setup, compacts later slots, and persists the result', () => {
        setViewport(true, true);
        setStoredSetups([setupA, publicSetupB, setupC]);
        createComponent();
        const host = fixture.nativeElement as HTMLElement;

        const removeButtons = host.querySelectorAll<HTMLButtonElement>('.remove-setup');
        expect(removeButtons.length).toBe(3);
        removeButtons[1].click();
        fixture.detectChanges();

        expect(selectedSetupIds()).toEqual(['a', 'c']);
        expect(
            commonService.setSetupsToCompare.calls.mostRecent().args[0].map(({ id }) => id),
        ).toEqual(['a', 'c']);
        expect(
            component['matrixSelectorData']().map(({ selectedOption }) => selectedOption),
        ).toEqual(['Setup A - GA - TA - Dry', 'Setup C - GA - TA - Dry', null]);

        expect(host.querySelectorAll('.remove-setup').length).toBe(2);
        expect(host.querySelector('.view-toggle')).toBeNull();
    });

    it('ignores invalid removal indexes', () => {
        setStoredSetups([setupA]);
        createComponent();

        component['removeMatrixSetup'](-1);
        component['removeMatrixSetup'](1);

        expect(selectedSetupIds()).toEqual(['a']);
        expect(commonService.setSetupsToCompare).not.toHaveBeenCalled();
    });

    it('rejects more than three setups and reports the selection limit', () => {
        createComponent();

        component['updateSetupsToCompare']([setupA, publicSetupB, setupC, privateSetupD]);

        expect(selectedSetupIds()).toEqual([]);
        expect(commonService.setSetupsToCompare).not.toHaveBeenCalled();
        expect(commonService.openSnackBar).toHaveBeenCalledOnceWith(
            'You can only select 3 setups to compare',
        );
    });

    it('adds a catalog setup once and ignores unknown or duplicate selections', () => {
        createComponent();

        component['addSelectedSetup']('a');
        component['addSelectedSetup']('a');
        component['addSelectedSetup']('missing');

        expect(selectedSetupIds()).toEqual(['a']);
        expect(commonService.setSetupsToCompare).toHaveBeenCalledTimes(1);
    });

    it('returns empty labels for missing reference data', () => {
        createComponent();

        expect(component['getGameAbbreviationById']('missing')).toBe('');
        expect(component['getTrackAbbreviationById']('missing')).toBe('');
        expect(component['getCarName']('missing')).toBe('');
    });

    it('formats matrix values and missing entries for display', () => {
        createComponent();

        expect(component['formatMatrixValue'](makeValue('Test', 'Value', 1.236, '°'))).toBe(
            '1.24°',
        );
        expect(component['formatMatrixValue'](makeValue('Test', 'Value', 2, null, 'clicks'))).toBe(
            '2 (clicks)',
        );
        expect(component['formatMatrixValue'](null)).toBe('-');
        expect(
            component['formatMatrixValue'](makeValue('Test', 'Value', Number.POSITIVE_INFINITY)),
        ).toBe('Infinity');
    });
});
