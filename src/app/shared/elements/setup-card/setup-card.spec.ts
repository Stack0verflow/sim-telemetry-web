import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { of } from 'rxjs';
import { SetupCard } from './setup-card';
import type { PublicSetup } from '../../interfaces/Setup';
import { ConfirmDialog } from '../confirm-dialog/confirm-dialog';

describe('SetupCard', () => {
    let dialog: jasmine.SpyObj<MatDialog>;
    let setInput: jasmine.Spy;

    /**
     * Creates a new `PublicSetup` object with the specified parameters.
     * @param id The ID of the setup.
     * @param value The value for the setup's tyre pressure.
     * @returns A new `PublicSetup` object.
     */
    function makeSetup(id: string, value = 1): PublicSetup {
        return {
            id,
            name: `Setup ${id}`,
            username: 'Driver A',
            userId: 'driver-a',
            gameId: 'game-a',
            trackId: 'track-a',
            carId: 'car-a',
            conditions: 'dry',
            sourcePath: 'remote-path',
            valuesHash: 'hash-a',
            createdAt: '2026-09-01',
            lastUpdatedAt: '2026-09-01',
            isPublic: false,
            values: [
                { category: 'Tyres', key: 'pressure', value, additionalValue: null, unit: null },
                {
                    category: 'Alignment',
                    key: 'camber',
                    value: -3.5,
                    additionalValue: null,
                    unit: null,
                },
            ],
        };
    }

    /**
     * Creates a new `SetupCard` component instance.
     * @returns A new `SetupCard` component instance.
     */
    function createComponent(): SetupCard {
        const component = TestBed.createComponent(SetupCard).componentInstance;
        component.setup = makeSetup('setup-a');
        component.favoriteSetups = [];
        component.setupsToCompare = [];

        return component;
    }

    beforeEach(async () => {
        dialog = jasmine.createSpyObj<MatDialog>('MatDialog', ['open']);
        setInput = jasmine.createSpy('setInput');
        dialog.open.and.returnValue({
            componentRef: { setInput },
            afterClosed: () => of(true),
        } as never);

        TestBed.configureTestingModule({
            imports: [SetupCard],
        });
        TestBed.overrideProvider(MatDialog, { useValue: dialog });
        await TestBed.compileComponents();
    });

    it('emits close and delete actions', () => {
        const component = createComponent();

        const close = spyOn(component.closeAction, 'emit');
        const deleteSetup = spyOn(component.deleteAction, 'emit');

        component.closeCard();
        component.deleteSetup();

        expect(close).toHaveBeenCalled();
        expect(deleteSetup).toHaveBeenCalled();
    });

    it('groups setup values by category', () => {
        const component = createComponent();
        component.setup.values.push({
            category: 'Tyres',
            key: 'toe',
            value: 0.1,
            additionalValue: null,
            unit: null,
        });

        const groups = component.getGroupedValues();

        expect(groups.map((group) => group.category)).toEqual(['Tyres', 'Alignment']);
        expect(groups[0].items.length).toBe(2);
        expect(groups[1].items.length).toBe(1);
    });

    it('reports favorite and comparison selection state', () => {
        const component = createComponent();

        expect(component.isSetupFavorite()).toBeFalse();
        expect(component.isSetupSelectedToCompare()).toBeFalse();

        component.favoriteSetups = [component.setup.id];
        component.setupsToCompare = [component.setup];

        expect(component.isSetupFavorite()).toBeTrue();
        expect(component.isSetupSelectedToCompare()).toBeTrue();
    });

    it('requests a favorite status update without mutating the favorites input', () => {
        const component = createComponent();
        const favoriteSetups = component.favoriteSetups;

        const emit = spyOn(component.updateFavoriteStatus, 'emit');

        component.toggleFavoriteStatus();
        expect(component.favoriteSetups).toBe(favoriteSetups);
        expect(emit).toHaveBeenCalledOnceWith('setup-a');
    });

    it('confirms making a private setup public', () => {
        const component = createComponent();
        const emit = spyOn(component.toggleVisibility, 'emit');

        component.toggleSetupVisibility();

        expect(dialog.open).toHaveBeenCalledOnceWith(ConfirmDialog, {
            panelClass: 'confirm-dialog-panel',
        });
        expect(setInput).toHaveBeenCalledWith('title', 'Change setup visibility');
        expect(setInput).toHaveBeenCalledWith(
            'description',
            jasmine.stringContaining('change the visibility to public'),
        );
        expect(setInput).toHaveBeenCalledWith(
            'description',
            jasmine.stringContaining('visible to all users'),
        );
        expect(setInput).toHaveBeenCalledWith('cancelButtonTitle', 'Cancel');
        expect(setInput).toHaveBeenCalledWith('confirmButtonTitle', 'Change');
        expect(emit).toHaveBeenCalledOnceWith();
    });

    it('confirms making a public setup private', () => {
        const component = createComponent();
        component.setup.isPublic = true;

        component.toggleSetupVisibility();

        expect(setInput).toHaveBeenCalledWith(
            'description',
            jasmine.stringContaining('change the visibility to private'),
        );
        expect(setInput).toHaveBeenCalledWith(
            'description',
            jasmine.stringContaining('Other users will not be able to see this setup'),
        );
    });

    it('does not emit destructive actions when dialogs are cancelled', () => {
        dialog.open.and.returnValue({ afterClosed: () => of(false) } as never);
        const component = createComponent();
        const toggleVisibility = spyOn(component.toggleVisibility, 'emit');
        const deleteSetup = spyOn(component.deleteAction, 'emit');

        component.toggleSetupVisibility();
        component.deleteSetup();

        expect(toggleVisibility).not.toHaveBeenCalled();
        expect(deleteSetup).not.toHaveBeenCalled();
    });

    it('adds and removes the setup from comparison', () => {
        const component = createComponent();

        const emit = spyOn(component.updateCompareStatus, 'emit');

        component.toggleCompareStatus();
        expect(component.setupsToCompare).toEqual([component.setup]);
        expect(emit).toHaveBeenCalledWith([component.setup]);

        component.toggleCompareStatus();
        expect(component.setupsToCompare).toEqual([]);
        expect(emit).toHaveBeenCalledWith([]);
    });

    it('emits an oversized comparison without changing a full selection', () => {
        const component = createComponent();
        const existing = [makeSetup('setup-b'), makeSetup('setup-c'), makeSetup('setup-d')];
        component.setupsToCompare = existing;

        const emit = spyOn(component.updateCompareStatus, 'emit');

        component.toggleCompareStatus();

        expect(component.setupsToCompare).toBe(existing);
        expect(emit).toHaveBeenCalledWith([component.setup, ...existing]);
    });

    it('detects differing comparison values only when enabled', () => {
        const component = createComponent();
        component.setupsToCompare = [makeSetup('setup-a', 1), makeSetup('setup-b', 2)];

        expect(component.isValueDifferent('pressure')).toBeFalse();

        component.showDifferences = true;
        expect(component.isValueDifferent('pressure')).toBeTrue();
        expect(component.isValueDifferent('camber')).toBeFalse();
    });

    it('rounds finite values and preserves non-finite values', () => {
        const component = createComponent();

        expect(component.getRoundedValue(1.236)).toBe(1.24);
        expect(component.getRoundedValue(Number.POSITIVE_INFINITY)).toBe(Number.POSITIVE_INFINITY);
    });
});
