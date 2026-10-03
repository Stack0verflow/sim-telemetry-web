import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { User as UserModel } from '../../shared/interfaces/User';
import { Common } from '../../shared/services/common';
import { User } from '../../shared/services/user';
import { Signup } from './signup';

describe('Signup', () => {
    let component: Signup;
    let fixture: ComponentFixture<Signup>;
    let element: HTMLElement;
    let router: Router;
    let userService: jasmine.SpyObj<User>;
    let commonService: jasmine.SpyObj<Common>;

    const user: UserModel = {
        id: 'user-1',
        username: 'driver',
        email: 'driver@example.com',
        createdAt: '2026-10-03T10:00:00.000Z',
        updatedAt: '2026-10-03T10:00:00.000Z',
    };

    beforeEach(async () => {
        userService = jasmine.createSpyObj<User>('User', ['me', 'signup']);
        commonService = jasmine.createSpyObj<Common>('Common', ['openSnackBar']);
        userService.me.and.returnValue(of(null));

        await TestBed.configureTestingModule({
            imports: [Signup],
            providers: [
                provideRouter([]),
                { provide: User, useValue: userService },
                { provide: Common, useValue: commonService },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(Signup);
        component = fixture.componentInstance;
        element = fixture.nativeElement as HTMLElement;
        router = TestBed.inject(Router);

        fixture.detectChanges();
        await fixture.whenStable();
    });

    function fillValidForm(): void {
        component['signupForm'].setValue({
            email: 'driver@example.com',
            password: 'Strong1!',
            passwordConfirmation: 'Strong1!',
            username: 'driver',
        });
    }

    it('should redirect an authenticated user to the dashboard', () => {
        userService.me.and.returnValue(of(user));
        const navigateSpy = spyOn(router, 'navigate').and.resolveTo(true);
        const authenticatedFixture = TestBed.createComponent(Signup);

        authenticatedFixture.detectChanges();

        expect(userService.me).toHaveBeenCalled();
        expect(navigateSpy).toHaveBeenCalledOnceWith(['/dashboard']);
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

    it('should not submit an invalid form', () => {
        component['onSubmit']();

        expect(userService.signup).not.toHaveBeenCalled();
    });

    it('should sign up and navigate to the dashboard', () => {
        fillValidForm();
        userService.signup.and.returnValue(of(user));
        const navigateSpy = spyOn(router, 'navigate').and.resolveTo(true);

        component['onSubmit']();

        expect(userService.signup).toHaveBeenCalledOnceWith({
            email: 'driver@example.com',
            password: 'Strong1!',
            passwordConfirmation: 'Strong1!',
            username: 'driver',
        });
        expect(navigateSpy).toHaveBeenCalledOnceWith(['/dashboard']);
    });

    it('should not navigate when signup returns no user', () => {
        fillValidForm();
        userService.signup.and.returnValue(of(null as unknown as UserModel));
        const navigateSpy = spyOn(router, 'navigate').and.resolveTo(true);

        component['onSubmit']();

        expect(navigateSpy).not.toHaveBeenCalled();
    });

    it('should display the API message when signup fails', () => {
        fillValidForm();
        const httpError = new HttpErrorResponse({
            error: {
                error: {
                    code: 'USERNAME_TAKEN',
                    message: 'Username is already taken',
                },
            },
            status: 409,
        });
        userService.signup.and.returnValue(throwError(() => httpError));
        const consoleErrorSpy = spyOn(console, 'error');

        component['onSubmit']();

        expect(consoleErrorSpy).toHaveBeenCalledOnceWith(httpError);
        expect(commonService.openSnackBar).toHaveBeenCalledOnceWith(
            'Username is already taken',
            'error',
        );
    });

    it('should display a fallback message when signup fails without an API message', () => {
        fillValidForm();
        const httpError = new HttpErrorResponse({ error: {}, status: 500 });
        userService.signup.and.returnValue(throwError(() => httpError));
        spyOn(console, 'error');

        component['onSubmit']();

        expect(commonService.openSnackBar).toHaveBeenCalledOnceWith('Signup failed', 'error');
    });
});
