import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Selector } from './selector';

describe('Selector', () => {
    let host: HTMLElement;
    let component: Selector;
    let fixture: ComponentFixture<Selector>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [Selector],
        }).compileComponents();

        fixture = TestBed.createComponent(Selector);
        component = fixture.componentInstance;
        host = fixture.nativeElement;
        component.options = ['Alpha', 'Beta'];
    });

    it('closes an open dropdown only for outside clicks', () => {
        const child = document.createElement('span');
        host.appendChild(child);

        component.closeDropdownOnOutsideClick({
            target: document.body,
        } as unknown as MouseEvent);
        expect(component.isOpen).toBeFalse();

        component.isOpen = true;
        component.closeDropdownOnOutsideClick({
            target: child,
        } as unknown as MouseEvent);
        expect(component.isOpen).toBeTrue();

        component.closeDropdownOnOutsideClick({
            target: document.body,
        } as unknown as MouseEvent);
        expect(component.isOpen).toBeFalse();
    });

    it('toggles the dropdown state', () => {
        component.toggleDropdown();
        expect(component.isOpen).toBeTrue();

        component.toggleDropdown();
        expect(component.isOpen).toBeFalse();
    });

    it('does not open or emit while disabled', () => {
        const emit = spyOn(component.selectedChange, 'emit');
        component.isOpen = true;
        component.disabled = true;

        component.toggleDropdown();
        component.selectOption('Beta');
        fixture.detectChanges();

        expect(component.isOpen).toBeFalse();
        expect(component.selectedOption).toBeNull();
        expect(emit).not.toHaveBeenCalled();
        expect(host.querySelector('.selector-header')?.getAttribute('aria-disabled')).toBe('true');
        expect(host.querySelector('.selector-header')?.getAttribute('tabindex')).toBe('-1');
    });

    it('adds a placeholder only when configured', () => {
        expect(component.getOptions()).toEqual(['Alpha', 'Beta']);

        component.placeholder = 'All';
        expect(component.getOptions()).toEqual(['All', 'Alpha', 'Beta']);
    });

    it('selects and emits a plain option', () => {
        const emit = spyOn(component.selectedChange, 'emit');

        component.isOpen = true;
        component.selectOption('Beta');

        expect(component.selectedOption).toBe('Beta');
        expect(emit).toHaveBeenCalledWith('Beta');
        expect(component.isOpen).toBeFalse();
    });

    it('emits the matching object id when data objects are supplied', () => {
        const emit = spyOn(component.selectedChange, 'emit');
        component.dataObjects = [{ id: 'a' }, { id: 'b' }];

        component.selectOption('Beta');
        expect(emit).toHaveBeenCalledWith('b');

        component.dataObjects = [{ id: '' }, {}];
        component.selectOption('Alpha');
        expect(emit).toHaveBeenCalledWith('Alpha');
    });
});
