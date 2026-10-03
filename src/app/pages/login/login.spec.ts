import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { User as UserModel } from '../../shared/interfaces/User';
import { Common } from '../../shared/services/common';
import { User } from '../../shared/services/user';
import { Login } from './login';

describe('Login', () => {
    let component: Login;
    let fixture: ComponentFixture<Login>;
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
        userService = jasmine.createSpyObj<User>('User', ['login', 'me']);
        commonService = jasmine.createSpyObj<Common>('Common', ['openSnackBar']);
        userService.me.and.returnValue(of(null));

        await TestBed.configureTestingModule({
            imports: [Login],
            providers: [
                provideRouter([]),
                { provide: User, useValue: userService },
                { provide: Common, useValue: commonService },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(Login);
        component = fixture.componentInstance;
        element = fixture.nativeElement as HTMLElement;
        router = TestBed.inject(Router);

        fixture.detectChanges();
        await fixture.whenStable();
    });

    /**
     * Helper function to fill the login form with valid credentials.
     */
    function fillValidForm(): void {
        component['loginForm'].setValue({
            username: 'driver',
            password: 'Strong1!',
        });
    }

    it('should redirect an authenticated user to the dashboard', () => {
        userService.me.and.returnValue(of(user));
        const navigateSpy = spyOn(router, 'navigate').and.resolveTo(true);
        const authenticatedFixture = TestBed.createComponent(Login);

        authenticatedFixture.detectChanges();

        expect(userService.me).toHaveBeenCalled();
        expect(navigateSpy).toHaveBeenCalledOnceWith(['/dashboard']);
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

    it('should not submit an invalid form', () => {
        component['onSubmit']();

        expect(userService.login).not.toHaveBeenCalled();
    });

    it('should log in and navigate to the dashboard', () => {
        fillValidForm();
        userService.login.and.returnValue(of(user));
        const navigateSpy = spyOn(router, 'navigate').and.resolveTo(true);

        component['onSubmit']();

        expect(userService.login).toHaveBeenCalledOnceWith({
            username: 'driver',
            password: 'Strong1!',
        });
        expect(navigateSpy).toHaveBeenCalledOnceWith(['/dashboard']);
    });

    it('should not navigate when login returns no user', () => {
        fillValidForm();
        userService.login.and.returnValue(of(null as unknown as UserModel));
        const navigateSpy = spyOn(router, 'navigate').and.resolveTo(true);

        component['onSubmit']();

        expect(navigateSpy).not.toHaveBeenCalled();
    });

    it('should display the API message when login fails', () => {
        fillValidForm();
        const httpError = new HttpErrorResponse({
            error: {
                error: {
                    code: 'INVALID_CREDENTIALS',
                    message: 'Invalid username or password',
                },
            },
            status: 401,
        });
        userService.login.and.returnValue(throwError(() => httpError));
        const consoleErrorSpy = spyOn(console, 'error');

        component['onSubmit']();

        expect(consoleErrorSpy).toHaveBeenCalledOnceWith(httpError);
        expect(commonService.openSnackBar).toHaveBeenCalledOnceWith(
            'Invalid username or password',
            'error',
        );
    });

    it('should display a fallback message when login fails without an API message', () => {
        fillValidForm();
        const httpError = new HttpErrorResponse({ error: {}, status: 500 });
        userService.login.and.returnValue(throwError(() => httpError));
        spyOn(console, 'error');

        component['onSubmit']();

        expect(commonService.openSnackBar).toHaveBeenCalledOnceWith('Login failed', 'error');
    });
});
