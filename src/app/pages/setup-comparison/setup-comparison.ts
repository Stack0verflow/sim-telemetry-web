import { DOCUMENT } from '@angular/common';
import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { catchError, forkJoin, map, of } from 'rxjs';
import { Card } from '../../shared/elements/card/card';
import { Selector } from '../../shared/elements/selector/selector';
import { SetupCard } from '../../shared/elements/setup-card/setup-card';
import type { PublicSetup, SetupValueWithoutId } from '../../shared/interfaces/Setup';
import {
    EMPTY_COMPARISON_DATA,
    MAX_SETUPS_TO_COMPARE,
    SetupComparisonItem,
    toSetupComparisonItem,
} from '../../shared/interfaces/SetupComparison';
import { Common } from '../../shared/services/common';
import { Setup as SetupService } from '../../shared/services/setup';
import { capitalizeFirstCharacter } from '../../shared/utilities/collection';

/** The screen width breakpoint for the default matrix view. */
const MATRIX_DEFAULT_BREAKPOINT = '(width < 1000px)';
/** The screen width breakpoint for the matrix-only view. */
const MATRIX_ONLY_BREAKPOINT = '(width < 700px)';
/** The display labels for three setup slots in the comparison matrix. */
const SETUP_SLOT_LABELS = ['A', 'B', 'C'] as const;

interface MatrixRow {
    key: string;
    values: (SetupValueWithoutId | null)[];
    isDifferent: boolean;
}

interface MatrixGroup {
    category: string;
    rows: MatrixRow[];
}

@Component({
    imports: [Card, MatButtonModule, MatCheckboxModule, Selector, SetupCard],
    selector: 'app-setup-comparison',
    styleUrl: './setup-comparison.scss',
    templateUrl: './setup-comparison.html',
})
export class SetupComparison {
    private readonly commonService = inject(Common);
    private readonly setupService = inject(SetupService);
    private readonly document = inject(DOCUMENT);
    private readonly breakpointObserver = inject(BreakpointObserver);

    private readonly comparisonData = toSignal(
        forkJoin({
            games: this.commonService.getAllGames(),
            tracks: this.commonService.getAllTracks(),
            cars: this.commonService.getAllCars(),
            setups: forkJoin({
                publicSetups: this.setupService.getAllPublicSetups(),
                ownSetups: this.setupService
                    .getOwnSetups()
                    .pipe(catchError(() => of([] as PublicSetup[]))),
            }).pipe(
                map(({ publicSetups, ownSetups }) => [
                    ...new Map(
                        [...publicSetups, ...ownSetups].map((setup) => [setup.id, setup]),
                    ).values(),
                ]),
            ),
        }).pipe(
            map((data) => ({
                ...data,
                setups: data.setups.map(toSetupComparisonItem),
            })),
            catchError(() => of(EMPTY_COMPARISON_DATA)),
        ),
        { initialValue: EMPTY_COMPARISON_DATA },
    );

    private readonly favoriteSetupIds = toSignal(
        this.setupService.getOwnFavoriteSetups().pipe(
            map((setups) => setups.map(({ id }) => id)),
            catchError(() => of([] as string[])),
        ),
        { initialValue: [] as string[] },
    );

    private readonly setupsToCompareState = signal<SetupComparisonItem[]>(
        this.commonService.getSetupsToCompare().map(toSetupComparisonItem),
    );
    private readonly showDifferencesState = signal(false);

    private readonly isMatrixDefaultViewport = toSignal(
        this.breakpointObserver
            .observe(MATRIX_DEFAULT_BREAKPOINT)
            .pipe(map(({ matches }) => matches)),
        { initialValue: this.breakpointObserver.isMatched(MATRIX_DEFAULT_BREAKPOINT) },
    );

    protected readonly isMatrixOnlyViewport = toSignal(
        this.breakpointObserver.observe(MATRIX_ONLY_BREAKPOINT).pipe(map(({ matches }) => matches)),
        { initialValue: this.breakpointObserver.isMatched(MATRIX_ONLY_BREAKPOINT) },
    );

    private readonly matrixViewPreference = linkedSignal(() => this.isMatrixDefaultViewport());
    protected readonly isMatrixView = computed(
        () => this.isMatrixOnlyViewport() || this.matrixViewPreference(),
    );
    protected readonly setupSlotLabels = SETUP_SLOT_LABELS;

    private readonly gameAbbreviationsById = computed(
        () =>
            new Map(this.comparisonData().games.map(({ id, abbreviation }) => [id, abbreviation])),
    );
    private readonly trackAbbreviationsById = computed(
        () =>
            new Map(this.comparisonData().tracks.map(({ id, abbreviation }) => [id, abbreviation])),
    );
    private readonly carNamesById = computed(
        () => new Map(this.comparisonData().cars.map(({ id, name }) => [id, name])),
    );

    private readonly remainingSetupObjects = computed(() => {
        const comparedSetupIds = new Set(this.setupsToCompareState().map(({ id }) => id));
        return this.comparisonData().setups.filter(({ id }) => !comparedSetupIds.has(id));
    });

    private readonly remainingSetupOptions = computed(() =>
        this.remainingSetupObjects().map((setup) => this.getSetupOptionLabel(setup)),
    );

    protected readonly matrixSelectorData = computed(() => {
        const selectedSetups = this.setupsToCompareState();

        return SETUP_SLOT_LABELS.map((_, slotIndex) => {
            const selectedInOtherSlots = new Set(
                selectedSetups
                    .filter((__, selectedIndex) => selectedIndex !== slotIndex)
                    .map(({ id }) => id),
            );
            const selectedSetup = selectedSetups.at(slotIndex);
            const availableSetups = this.comparisonData().setups.filter(
                ({ id }) => !selectedInOtherSlots.has(id),
            );

            if (selectedSetup && !availableSetups.some(({ id }) => id === selectedSetup.id)) {
                availableSetups.unshift(selectedSetup);
            }

            return {
                objects: availableSetups,
                options: availableSetups.map((setup) => this.getSetupOptionLabel(setup)),
                selectedOption: selectedSetup ? this.getSetupOptionLabel(selectedSetup) : null,
                disabled: slotIndex > selectedSetups.length,
            };
        });
    });

    protected readonly matrixGroups = computed<MatrixGroup[]>(() => {
        const selectedSetups = this.setupsToCompareState();
        const valuesBySetup = selectedSetups.map(
            (setup) =>
                new Map(
                    setup.values.map((value) => [this.getMatrixValueId(value), value] as const),
                ),
        );
        const keysByCategory = new Map<string, string[]>();

        selectedSetups.forEach((setup) => {
            setup.values.forEach((value) => {
                const keys = keysByCategory.get(value.category) ?? [];
                if (!keys.includes(value.key)) {
                    keys.push(value.key);
                    keysByCategory.set(value.category, keys);
                }
            });
        });

        return [...keysByCategory].map(([category, keys]) => ({
            category,
            rows: keys.map((key) => {
                const valueId = this.getMatrixValueId({ category, key });
                const selectedValues = valuesBySetup.map(
                    (valuesById) => valuesById.get(valueId) ?? null,
                );
                const values = SETUP_SLOT_LABELS.map(
                    (_, slotIndex) => selectedValues.at(slotIndex) ?? null,
                );
                // if a value is missing, represent it as '__missing__', as it will mark
                // the row as different when comparing values
                const distinctValues = new Set(
                    selectedValues.map((value) =>
                        value === null
                            ? '__missing__'
                            : JSON.stringify([value.value, value.additionalValue, value.unit]),
                    ),
                );

                return {
                    key,
                    values,
                    isDifferent: selectedValues.length > 1 && distinctValues.size > 1,
                };
            }),
        }));
    });

    protected get setupsToCompare(): SetupComparisonItem[] {
        return this.setupsToCompareState();
    }

    protected get favoriteSetups(): string[] {
        return this.favoriteSetupIds();
    }

    protected get showDifferences(): boolean {
        return this.showDifferencesState();
    }

    protected get accentColor(): string {
        return this.document.documentElement.dataset['accentColor'] ?? 'red';
    }

    protected toggleShowDifferences(): void {
        this.showDifferencesState.update((showDifferences) => !showDifferences);
    }

    protected toggleComparisonView(): void {
        if (!this.isMatrixOnlyViewport()) {
            this.matrixViewPreference.update((isMatrixView) => !isMatrixView);
        }
    }

    protected getGameAbbreviationById(gameId: string): string {
        return this.gameAbbreviationsById().get(gameId) ?? '';
    }

    protected getTrackAbbreviationById(trackId: string): string {
        return this.trackAbbreviationsById().get(trackId) ?? '';
    }

    protected getCarName(carId: string): string {
        return this.carNamesById().get(carId) ?? '';
    }

    protected updateSetupsToCompare(setups: PublicSetup[]): void {
        if (setups.length > MAX_SETUPS_TO_COMPARE) {
            this.commonService.openSnackBar(
                `You can only select ${MAX_SETUPS_TO_COMPARE} setups to compare`,
            );
            return;
        }

        const comparisonSetups = setups.map(toSetupComparisonItem);
        this.setupsToCompareState.set(comparisonSetups);
        this.commonService.setSetupsToCompare(comparisonSetups);
    }

    protected getRemainingSetupObjects(): SetupComparisonItem[] {
        return this.remainingSetupObjects();
    }

    protected getRemainingSetupOptions(): string[] {
        return this.remainingSetupOptions();
    }

    protected addSelectedSetup(setupId: string): void {
        const setup = this.comparisonData().setups.find(({ id }) => id === setupId);
        if (!setup || this.setupsToCompareState().some(({ id }) => id === setupId)) {
            return;
        }

        this.updateSetupsToCompare([...this.setupsToCompareState(), setup]);
    }

    protected selectMatrixSetup(slotIndex: number, setupId: string): void {
        const selectedSetup = this.comparisonData().setups.find(({ id }) => id === setupId);
        const currentSetups = this.setupsToCompareState();

        if (
            !selectedSetup ||
            slotIndex < 0 ||
            slotIndex > currentSetups.length ||
            slotIndex >= MAX_SETUPS_TO_COMPARE ||
            currentSetups.some(({ id }, index) => index !== slotIndex && id === setupId)
        ) {
            return;
        }

        const updatedSetups = [...currentSetups];
        if (slotIndex === updatedSetups.length) {
            updatedSetups.push(selectedSetup);
        } else {
            updatedSetups[slotIndex] = selectedSetup;
        }

        this.updateSetupsToCompare(updatedSetups);
    }

    protected removeMatrixSetup(slotIndex: number): void {
        const currentSetups = this.setupsToCompareState();
        if (slotIndex < 0 || slotIndex >= currentSetups.length) {
            return;
        }

        this.updateSetupsToCompare(
            currentSetups.filter((_, selectedIndex) => selectedIndex !== slotIndex),
        );
    }

    protected formatMatrixValue(setupValue: SetupValueWithoutId | null): string {
        if (setupValue === null) {
            return '-';
        }

        const roundedValue = Number.isFinite(setupValue.value)
            ? Math.round(setupValue.value * 100) / 100
            : setupValue.value;
        const additionalValue = setupValue.additionalValue
            ? ` (${setupValue.additionalValue})`
            : '';

        return `${roundedValue}${setupValue.unit ?? ''}${additionalValue}`;
    }

    private getSetupOptionLabel(setup: PublicSetup): string {
        return `${setup.name} - ${this.getGameAbbreviationById(setup.gameId)} - ${this.getTrackAbbreviationById(setup.trackId)} - ${capitalizeFirstCharacter(setup.conditions)}`;
    }

    private getMatrixValueId(setupValue: Pick<SetupValueWithoutId, 'category' | 'key'>): string {
        return `${setupValue.category}\u0000${setupValue.key}`;
    }
}
