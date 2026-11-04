import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { User } from '../../services/user';
import { Menu } from './menu';

describe('Menu', () => {
    let component: Menu;
    let fixture: ComponentFixture<Menu>;
    const isAuthenticated = signal(false);

    beforeEach(async () => {
        isAuthenticated.set(false);

        await TestBed.configureTestingModule({
            imports: [Menu],
            providers: [
                provideRouter([]),
                {
                    provide: User,
                    useValue: { isAuthenticated: isAuthenticated.asReadonly() },
                },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(Menu);
        component = fixture.componentInstance;
        fixture.detectChanges();
        await fixture.whenStable();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('links guest users to Home', () => {
        const link = fixture.nativeElement.querySelector('nav a') as HTMLAnchorElement;

        expect(link.getAttribute('href')).toBe('/home');
        expect(link.getAttribute('aria-label')).toBe('Home');
        expect(link.textContent).toContain('Home');
    });

    it('replaces Home with Dashboard when the user becomes authenticated', () => {
        isAuthenticated.set(true);
        fixture.detectChanges();

        const link = fixture.nativeElement.querySelector('nav a') as HTMLAnchorElement;

        expect(link.getAttribute('href')).toBe('/dashboard');
        expect(link.getAttribute('aria-label')).toBe('Dashboard');
        expect(link.textContent).toContain('Dashboard');
    });
});
