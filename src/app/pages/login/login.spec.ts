import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Login } from './login';

describe('Login', () => {
    let component: Login;
    let fixture: ComponentFixture<Login>;
    let element: HTMLElement;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [Login],
            providers: [provideRouter([])],
        }).compileComponents();

        fixture = TestBed.createComponent(Login);
        component = fixture.componentInstance;
        element = fixture.nativeElement as HTMLElement;

        fixture.detectChanges();
        await fixture.whenStable();
    });

    it('should require both credentials and keep submit disabled while invalid', () => {
        const form = component['loginForm'];
        const submit = element.querySelector<HTMLButtonElement>('button[type="submit"]');

        expect(form.invalid).toBeTrue();
        expect(form.controls.username.hasError('required')).toBeTrue();
        expect(form.controls.password.hasError('required')).toBeTrue();
        expect(submit?.disabled).toBeTrue();
    });

    it('should enforce the username and password rules', () => {
        const form = component['loginForm'];
        const username = form.controls.username;
        const password = form.controls.password;

        username.setValue('sim');
        expect(username.hasError('minlength')).toBeTrue();

        username.setValue('driver');
        expect(username.valid).toBeTrue();

        const invalidPasswords = ['Ab1!abc', 'abcdefg1!', 'ABCDEFG1!', 'Abcdefgh!', 'Abcdefg12'];

        invalidPasswords.forEach((value) => {
            password.setValue(value);
            expect(password.invalid).withContext(`Expected "${value}" to be invalid`).toBeTrue();
        });

        password.setValue('Strong1!');
        expect(password.valid).toBeTrue();
        expect(form.valid).toBeTrue();
    });

    it('should toggle password visibility', () => {
        const password = element.querySelector<HTMLInputElement>(
            'input[formControlName="password"]',
        );
        const toggle = element.querySelector<HTMLButtonElement>(
            'button[aria-label="Show password"]',
        );

        expect(password?.type).toBe('password');
        expect(toggle?.getAttribute('aria-pressed')).toBe('false');

        toggle?.click();
        fixture.detectChanges();

        expect(password?.type).toBe('text');
        expect(toggle?.getAttribute('aria-label')).toBe('Hide password');
        expect(toggle?.getAttribute('aria-pressed')).toBe('true');
    });

    it('should link to signup', () => {
        const link = element.querySelector<HTMLAnchorElement>('.auth-alternate a');

        expect(link?.getAttribute('href')).toBe('/signup');
    });
});
