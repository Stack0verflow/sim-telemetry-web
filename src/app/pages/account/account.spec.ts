import { signal, WritableSignal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { User as UserModel } from '../../shared/interfaces/User';
import { Common } from '../../shared/services/common';
import { User } from '../../shared/services/user';
import { Account } from './account';

describe('Account', () => {
    let component: Account;
    let fixture: ComponentFixture<Account>;
    let router: Router;
    let userService: jasmine.SpyObj<User>;
    let commonService: jasmine.SpyObj<Common>;
    let currentUser: WritableSignal<UserModel | null>;
    let element: HTMLElement;

    const user: UserModel = {
        id: 'user-1',
        username: 'driver',
        email: 'driver@example.com',
        createdAt: '2026-10-03T10:00:00.000Z',
        updatedAt: '2026-10-03T10:00:00.000Z',
    };

    beforeEach(async () => {
        currentUser = signal<UserModel | null>(user);
        userService = jasmine.createSpyObj<User>(
            'User',
            ['me', 'updateProfile', 'changePassword', 'logout'],
            { currentUser: currentUser.asReadonly() },
        );
        commonService = jasmine.createSpyObj<Common>('Common', ['openSnackBar']);
        userService.me.and.returnValue(of(user));
        userService.logout.and.returnValue(of(void 0));

        await TestBed.configureTestingModule({
            imports: [Account],
            providers: [
                provideRouter([]),
                { provide: User, useValue: userService },
                { provide: Common, useValue: commonService },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(Account);
        component = fixture.componentInstance;
        element = fixture.nativeElement as HTMLElement;
        router = TestBed.inject(Router);

        fixture.detectChanges();
        await fixture.whenStable();
    });

    /**
     * Helper function to fill the profile form with valid data.
     */
    function fillValidProfileForm(): void {
        component['profileForm'].setValue({
            username: 'faster-driver',
            email: 'faster-driver@example.com',
        });
    }

    /**
     * Helper function to fill the password form with valid data.
     */
    function fillValidPasswordForm(): void {
        component['passwordForm'].setValue({
            currentPassword: 'Strong1!',
            newPassword: 'Changed1!',
            passwordConfirmation: 'Changed1!',
        });
    }

    it('should load and display the authenticated user', () => {
        const image = element.querySelector<HTMLImageElement>('.profile-picture');

        expect(userService.me).toHaveBeenCalled();
        expect(component['user']()).toEqual(user);
        expect(element.querySelector('#account-title')?.textContent).toContain('driver');
        expect(element.querySelector('#profile-username')?.textContent?.trim()).toBe('driver');
        expect(element.querySelector('#profile-email')?.textContent?.trim()).toBe(
            'driver@example.com',
        );
        expect(image?.getAttribute('alt')).toBe('Profile picture');
        expect(image?.width).toBe(200);
        expect(image?.height).toBe(200);
    });

    it('should navigate to login when no authenticated user is present', () => {
        currentUser.set(null);
        userService.me.and.returnValue(of(null));
        const navigateSpy = spyOn(router, 'navigate').and.resolveTo(true);
        const signedOutFixture = TestBed.createComponent(Account);

        signedOutFixture.detectChanges();

        expect(navigateSpy).toHaveBeenCalledOnceWith(['/login']);
        expect(component['user']()).toBeNull();
    });

    it('should initialize profile editing and cancel without saving', () => {
        component['editProfile']();

        expect(component['mode']()).toBe('profile');
        expect(component['profileForm'].getRawValue()).toEqual({
            username: 'driver',
            email: 'driver@example.com',
        });
        expect(component['isProfileChanged']()).toBeFalse();

        component['profileForm'].setValue({
            username: 'other-driver',
            email: 'other@example.com',
        });
        component['cancelEdit']();

        expect(component['mode']()).toBe('view');
        expect(component['profileForm'].getRawValue()).toEqual({
            username: 'driver',
            email: 'driver@example.com',
        });
        expect(userService.updateProfile).not.toHaveBeenCalled();
    });

    it('should keep the edit modes mutually exclusive', () => {
        component['editProfile']();
        expect(component['mode']()).toBe('profile');

        component['editPassword']();
        expect(component['mode']()).toBe('password');

        component['editProfile']();
        expect(component['mode']()).toBe('profile');
    });

    it('should clear password edits when password editing is cancelled', () => {
        component['editPassword']();
        fillValidPasswordForm();

        component['cancelEdit']();

        expect(component['mode']()).toBe('view');
        expect(component['passwordForm'].getRawValue()).toEqual({
            currentPassword: '',
            newPassword: '',
            passwordConfirmation: '',
        });
    });

    it('should validate profile fields and reject invalid or unchanged submissions', () => {
        component['editProfile']();
        component['updateProfile']();
        expect(userService.updateProfile).not.toHaveBeenCalled();

        component['profileForm'].setValue({ username: 'sim', email: 'invalid' });

        expect(component['profileForm'].controls.username.hasError('minlength')).toBeTrue();
        expect(component['profileForm'].controls.email.hasError('email')).toBeTrue();

        component['updateProfile']();
        expect(userService.updateProfile).not.toHaveBeenCalled();
    });

    it('should update the profile, refresh displayed data and report success', () => {
        const updatedUser: UserModel = {
            ...user,
            username: 'faster-driver',
            email: 'faster-driver@example.com',
        };

        userService.updateProfile.and.callFake(() => {
            currentUser.set(updatedUser);
            return of(updatedUser);
        });

        component['editProfile']();
        fillValidProfileForm();

        component['updateProfile']();
        fixture.detectChanges();

        expect(userService.updateProfile).toHaveBeenCalledOnceWith({
            username: 'faster-driver',
            email: 'faster-driver@example.com',
        });
        expect(component['mode']()).toBe('view');
        expect(element.querySelector('#profile-username')?.textContent?.trim()).toBe(
            'faster-driver',
        );
        expect(commonService.openSnackBar).toHaveBeenCalledOnceWith(
            'Profile updated successfully',
            'success',
        );
    });

    it('should block duplicate profile submissions while a request is active', () => {
        const response = new Subject<UserModel>();
        userService.updateProfile.and.returnValue(response);
        component['editProfile']();
        fillValidProfileForm();

        component['updateProfile']();
        component['updateProfile']();

        expect(userService.updateProfile).toHaveBeenCalledTimes(1);
        expect(component['isSubmitting']()).toBeTrue();

        response.next(user);
        response.complete();
        expect(component['isSubmitting']()).toBeFalse();
    });

    it('should retain profile edits and display the API error message after failure', () => {
        const httpError = new HttpErrorResponse({
            error: {
                error: {
                    code: 'USERNAME_TAKEN',
                    message: 'Username is already taken',
                },
            },
            status: 409,
        });

        userService.updateProfile.and.returnValue(throwError(() => httpError));
        spyOn(console, 'error');

        component['editProfile']();
        fillValidProfileForm();

        component['updateProfile']();

        expect(component['mode']()).toBe('profile');
        expect(component['profileForm'].getRawValue()).toEqual({
            username: 'faster-driver',
            email: 'faster-driver@example.com',
        });
        expect(commonService.openSnackBar).toHaveBeenCalledOnceWith(
            'Username is already taken',
            'error',
        );
    });

    it('should validate strong, matching passwords', () => {
        component['editPassword']();
        const form = component['passwordForm'];

        expect(form.invalid).toBeTrue();

        form.controls.currentPassword.setValue('Strong1!');
        form.controls.newPassword.setValue('weak');
        form.controls.passwordConfirmation.setValue('different');

        expect(form.controls.newPassword.hasError('minlength')).toBeTrue();
        expect(form.controls.newPassword.hasError('pattern')).toBeTrue();
        expect(form.controls.passwordConfirmation.hasError('passwordMismatch')).toBeTrue();

        form.controls.newPassword.setValue('Changed1!');
        form.controls.passwordConfirmation.setValue('Changed1!');

        expect(form.valid).toBeTrue();
    });

    it('should reject invalid and duplicate password submissions', () => {
        component['editPassword']();
        component['changePassword']();
        expect(userService.changePassword).not.toHaveBeenCalled();

        fillValidPasswordForm();
        component['isSubmitting'].set(true);
        component['changePassword']();

        expect(userService.changePassword).not.toHaveBeenCalled();
    });

    it('should toggle password visibility', () => {
        component['editPassword']();
        fixture.detectChanges();
        const currentPassword = element.querySelector<HTMLInputElement>(
            'input[formControlName="currentPassword"]',
        );
        const toggle = element.querySelector<HTMLButtonElement>(
            'button[aria-label="Show current password"]',
        );

        toggle?.click();
        fixture.detectChanges();

        expect(currentPassword?.type).toBe('text');
        expect(toggle?.getAttribute('aria-pressed')).toBe('true');
    });

    it('should change the password, clear the form and report success', () => {
        userService.changePassword.and.returnValue(of(void 0));

        component['editPassword']();
        fillValidPasswordForm();

        component['changePassword']();

        expect(userService.changePassword).toHaveBeenCalledOnceWith({
            currentPassword: 'Strong1!',
            newPassword: 'Changed1!',
            passwordConfirmation: 'Changed1!',
        });
        expect(component['mode']()).toBe('view');
        expect(component['passwordForm'].getRawValue()).toEqual({
            currentPassword: '',
            newPassword: '',
            passwordConfirmation: '',
        });
        expect(commonService.openSnackBar).toHaveBeenCalledOnceWith(
            'Password changed successfully',
            'success',
        );
    });

    it('should retain passwords and display a fallback message after failure', () => {
        const httpError = new HttpErrorResponse({ error: {}, status: 500 });
        userService.changePassword.and.returnValue(throwError(() => httpError));
        spyOn(console, 'error');

        component['editPassword']();
        fillValidPasswordForm();

        component['changePassword']();

        expect(component['mode']()).toBe('password');
        expect(component['passwordForm'].getRawValue()).toEqual({
            currentPassword: 'Strong1!',
            newPassword: 'Changed1!',
            passwordConfirmation: 'Changed1!',
        });
        expect(commonService.openSnackBar).toHaveBeenCalledOnceWith(
            'Password change failed',
            'error',
        );
    });

    it('should preserve the confirmed logout flow', () => {
        const openSpy = spyOn(component['dialog'], 'open').and.returnValue({
            componentRef: null,
            afterClosed: () => of(true),
        } as never);
        const navigateSpy = spyOn(router, 'navigate').and.resolveTo(true);

        component['logout']();

        expect(openSpy).toHaveBeenCalled();
        expect(userService.logout).toHaveBeenCalledOnceWith();
        expect(navigateSpy).toHaveBeenCalledOnceWith(['/login']);
    });
});
