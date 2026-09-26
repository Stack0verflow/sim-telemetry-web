import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Signup } from './signup';

describe('Signup', () => {
    let component: Signup;
    let fixture: ComponentFixture<Signup>;
    let element: HTMLElement;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [Signup],
            providers: [provideRouter([])],
        }).compileComponents();

        fixture = TestBed.createComponent(Signup);
        component = fixture.componentInstance;
        element = fixture.nativeElement as HTMLElement;

        fixture.detectChanges();
        await fixture.whenStable();
    });

    it('should require every credential and keep submit disabled while invalid', () => {
        const form = component['signupForm'];
        const submit = element.querySelector<HTMLButtonElement>('button[type="submit"]');

        expect(form.invalid).toBeTrue();
        expect(form.controls.username.hasError('required')).toBeTrue();
        expect(form.controls.email.hasError('required')).toBeTrue();
        expect(form.controls.password.hasError('required')).toBeTrue();
        expect(form.controls.passwordConfirmation.hasError('required')).toBeTrue();
        expect(submit?.disabled).toBeTrue();
    });

    it('should validate username and email', () => {
        const form = component['signupForm'];

        form.controls.username.setValue('sim');
        expect(form.controls.username.hasError('minlength')).toBeTrue();

        form.controls.username.setValue('driver');
        expect(form.controls.username.valid).toBeTrue();

        form.controls.email.setValue('not-an-email');
        expect(form.controls.email.hasError('email')).toBeTrue();

        form.controls.email.setValue('driver@example.com');
        expect(form.controls.email.valid).toBeTrue();
    });

    it('should require a strong password', () => {
        const password = component['signupForm'].controls.password;
        const invalidPasswords = ['Ab1!abc', 'abcdefg1!', 'ABCDEFG1!', 'Abcdefgh!', 'Abcdefg12'];

        invalidPasswords.forEach((value) => {
            password.setValue(value);
            expect(password.invalid).withContext(`Expected "${value}" to be invalid`).toBeTrue();
        });

        password.setValue('Strong1!');
        expect(password.valid).toBeTrue();
    });

    it('should require matching passwords and revalidate confirmation when password changes', () => {
        const form = component['signupForm'];

        form.controls.password.setValue('Strong1!');
        form.controls.passwordConfirmation.setValue('Different1!');
        expect(form.controls.passwordConfirmation.hasError('passwordMismatch')).toBeTrue();

        form.controls.passwordConfirmation.setValue('Strong1!');
        expect(form.controls.passwordConfirmation.valid).toBeTrue();

        form.controls.password.setValue('Changed1!');
        expect(form.controls.passwordConfirmation.hasError('passwordMismatch')).toBeTrue();
    });

    it('should enable submit when all fields are valid', () => {
        const form = component['signupForm'];

        form.setValue({
            email: 'driver@example.com',
            password: 'Strong1!',
            passwordConfirmation: 'Strong1!',
            username: 'driver',
        });

        fixture.detectChanges();

        const submit = element.querySelector<HTMLButtonElement>('button[type="submit"]');

        expect(form.valid).toBeTrue();
        expect(submit?.disabled).toBeFalse();
    });

    it('should toggle password fields independently', () => {
        const password = element.querySelector<HTMLInputElement>(
            'input[formControlName="password"]',
        );
        const confirmation = element.querySelector<HTMLInputElement>(
            'input[formControlName="passwordConfirmation"]',
        );
        const passwordToggle = element.querySelector<HTMLButtonElement>(
            'button[aria-label="Show password"]',
        );
        const confirmationToggle = element.querySelector<HTMLButtonElement>(
            'button[aria-label="Show password confirmation"]',
        );

        passwordToggle?.click();
        fixture.detectChanges();

        expect(password?.type).toBe('text');
        expect(confirmation?.type).toBe('password');

        confirmationToggle?.click();
        fixture.detectChanges();

        expect(password?.type).toBe('text');
        expect(confirmation?.type).toBe('text');

        passwordToggle?.click();
        fixture.detectChanges();

        expect(password?.type).toBe('password');
        expect(confirmation?.type).toBe('text');
    });

    it('should link to login', () => {
        const link = element.querySelector<HTMLAnchorElement>('.auth-alternate a');

        expect(link?.getAttribute('href')).toBe('/login');
    });
});
