import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { Common } from '../../shared/services/common';
import {
    AbstractControl,
    FormControl,
    FormGroup,
    ReactiveFormsModule,
    ValidationErrors,
    ValidatorFn,
    Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { environment } from '../../../environments/environment';
import { User } from '../../shared/services/user';
import { ApiError } from '../../shared/interfaces/User';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
    imports: [
        MatButtonModule,
        MatFormFieldModule,
        MatIconModule,
        MatInputModule,
        ReactiveFormsModule,
        RouterLink,
    ],
    selector: 'app-signup',
    styleUrl: './signup.scss',
    templateUrl: './signup.html',
})
export class Signup implements OnInit {
    private readonly destroyRef = inject(DestroyRef);
    protected readonly userService = inject(User);
    protected readonly commonService = inject(Common);
    private readonly router = inject(Router);
    protected readonly passwordHidden = signal(true);
    protected readonly passwordConfirmationHidden = signal(true);

    passwordMatches: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
        const password = control.parent?.get('password')?.value;
        const confirmation = control.value;

        if (!password || !confirmation || password === confirmation) {
            return null;
        }

        return { passwordMismatch: true };
    };

    protected readonly signupForm = new FormGroup({
        username: new FormControl('', {
            nonNullable: true,
            validators: [Validators.required, Validators.minLength(5)],
        }),
        email: new FormControl('', {
            nonNullable: true,
            validators: [Validators.required, Validators.email],
        }),
        password: new FormControl('', {
            nonNullable: true,
            validators: [
                Validators.required,
                Validators.minLength(8),
                Validators.pattern(environment.regex.password),
            ],
        }),
        passwordConfirmation: new FormControl('', {
            nonNullable: true,
            validators: [Validators.required, this.passwordMatches],
        }),
    });

    constructor() {
        this.signupForm.controls.password.valueChanges
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => {
                this.signupForm.controls.passwordConfirmation.updateValueAndValidity({
                    emitEvent: false,
                });
            });
    }

    ngOnInit(): void {
        this.userService.me().subscribe((user) => {
            if (user) {
                void this.router.navigate(['/dashboard']);
            }
        });
    }

    protected onSubmit(): void {
        if (this.signupForm.valid) {
            this.userService.signup(this.signupForm.getRawValue()).subscribe({
                next: (user) => {
                    if (user) {
                        void this.router.navigate(['/dashboard']);
                    }
                },
                error: (httpError: HttpErrorResponse) => {
                    const apiError = httpError.error as ApiError;
                    const message = apiError.error?.message ?? 'Signup failed';

                    console.error(httpError);
                    this.commonService.openSnackBar(message, 'error');
                },
            });
        }
    }
}
