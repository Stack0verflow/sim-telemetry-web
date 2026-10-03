import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import {
    AbstractControl,
    FormControl,
    FormGroup,
    ReactiveFormsModule,
    ValidationErrors,
    ValidatorFn,
    Validators,
} from '@angular/forms';
import { Router } from '@angular/router';
import { User } from '../../shared/services/user';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { ConfirmDialog } from '../../shared/elements/confirm-dialog/confirm-dialog';
import { ApiError } from '../../shared/interfaces/User';
import { Common } from '../../shared/services/common';
import { environment } from '../../../environments/environment';
import { finalize } from 'rxjs/operators';

type AccountMode = 'view' | 'profile' | 'password';

@Component({
    imports: [
        MatButtonModule,
        MatDialogModule,
        MatFormFieldModule,
        MatIconModule,
        MatInputModule,
        ReactiveFormsModule,
    ],
    selector: 'app-account',
    styleUrl: './account.scss',
    templateUrl: './account.html',
})
export class Account implements OnInit {
    private readonly destroyRef = inject(DestroyRef);
    private readonly userService = inject(User);
    private readonly commonService = inject(Common);
    private readonly router = inject(Router);
    private readonly dialog = inject(MatDialog);

    protected readonly user = this.userService.currentUser;
    protected readonly mode = signal<AccountMode>('view');
    protected readonly isSubmitting = signal(false);
    protected readonly currentPasswordHidden = signal(true);
    protected readonly newPasswordHidden = signal(true);
    protected readonly passwordConfirmationHidden = signal(true);

    protected readonly passwordMatches: ValidatorFn = (
        control: AbstractControl,
    ): ValidationErrors | null => {
        const password = control.parent?.get('newPassword')?.value;
        const confirmation = control.value;

        if (!password || !confirmation || password === confirmation) {
            return null;
        }

        return { passwordMismatch: true };
    };

    protected readonly profileForm = new FormGroup({
        username: new FormControl('', {
            nonNullable: true,
            validators: [Validators.required, Validators.minLength(5)],
        }),
        email: new FormControl('', {
            nonNullable: true,
            validators: [Validators.required, Validators.email],
        }),
    });

    protected readonly passwordForm = new FormGroup({
        currentPassword: new FormControl('', {
            nonNullable: true,
            validators: [Validators.required],
        }),
        newPassword: new FormControl('', {
            nonNullable: true,
            validators: [
                Validators.required,
                Validators.minLength(8),
                Validators.pattern(environment.regex.password),
            ],
        }),
        passwordConfirmation: new FormControl('', {
            nonNullable: true,
            validators: [
                Validators.required,
                Validators.minLength(8),
                Validators.pattern(environment.regex.password),
                this.passwordMatches,
            ],
        }),
    });

    constructor() {
        this.passwordForm.controls.newPassword.valueChanges
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => {
                this.passwordForm.controls.passwordConfirmation.updateValueAndValidity({
                    emitEvent: false,
                });
            });
    }

    ngOnInit(): void {
        this.userService.me().subscribe((user) => {
            if (user === null) {
                void this.router.navigate(['/login']);
                return;
            }

            this.resetProfileForm();
        });
    }

    protected editProfile(): void {
        this.resetProfileForm();
        this.mode.set('profile');
    }

    protected editPassword(): void {
        this.passwordForm.reset();
        this.currentPasswordHidden.set(true);
        this.newPasswordHidden.set(true);
        this.passwordConfirmationHidden.set(true);
        this.mode.set('password');
    }

    protected cancelEdit(): void {
        if (this.mode() === 'profile') {
            this.resetProfileForm();
        } else if (this.mode() === 'password') {
            this.passwordForm.reset();
        }

        this.mode.set('view');
    }

    protected isProfileChanged(): boolean {
        const user = this.user();
        const profile = this.profileForm.getRawValue();

        return Boolean(
            user && (profile.username !== user.username || profile.email !== user.email),
        );
    }

    protected updateProfile(): void {
        if (this.profileForm.invalid || !this.isProfileChanged() || this.isSubmitting()) {
            return;
        }

        this.isSubmitting.set(true);
        this.userService
            .updateProfile(this.profileForm.getRawValue())
            .pipe(finalize(() => this.isSubmitting.set(false)))
            .subscribe({
                next: () => {
                    this.resetProfileForm();
                    this.mode.set('view');
                    this.commonService.openSnackBar('Profile updated successfully', 'success');
                },
                error: (httpError: HttpErrorResponse) => {
                    this.handleError(httpError, 'Profile update failed');
                },
            });
    }

    protected changePassword(): void {
        if (this.passwordForm.invalid || this.isSubmitting()) {
            return;
        }

        this.isSubmitting.set(true);
        this.userService
            .changePassword(this.passwordForm.getRawValue())
            .pipe(finalize(() => this.isSubmitting.set(false)))
            .subscribe({
                next: () => {
                    this.passwordForm.reset();
                    this.mode.set('view');
                    this.commonService.openSnackBar('Password changed successfully', 'success');
                },
                error: (httpError: HttpErrorResponse) => {
                    this.handleError(httpError, 'Password change failed');
                },
            });
    }

    protected logout(): void {
        const dialogRef = this.dialog.open(ConfirmDialog, {
            panelClass: 'confirm-dialog-panel',
        });

        dialogRef.componentRef?.setInput('title', 'Log out from profile');
        dialogRef.componentRef?.setInput(
            'description',
            'Are you sure you want to log out from your profile?',
        );

        dialogRef.afterClosed().subscribe((confirmed: boolean | undefined) => {
            if (confirmed) {
                this.userService.logout().subscribe(() => {
                    void this.router.navigate(['/login']);
                });
            }
        });
    }

    /**
     * Resets the profile form to the current user's information.
     */
    private resetProfileForm(): void {
        const user = this.user();

        if (user) {
            this.profileForm.setValue({
                username: user.username,
                email: user.email,
            });
            this.profileForm.markAsPristine();
        }
    }

    /**
     * Handles an HTTP error by logging it and displaying a fallback message if necessary.
     * @param httpError The HTTP error response received from the server.
     * @param fallbackMessage The fallback message to display if the error does not contain a specific message.
     */
    private handleError(httpError: HttpErrorResponse, fallbackMessage: string): void {
        const apiError = httpError.error as ApiError;
        const message = apiError?.error?.message ?? fallbackMessage;

        console.error(httpError);
        this.commonService.openSnackBar(message, 'error');
    }
}
