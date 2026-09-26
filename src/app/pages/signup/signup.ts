import { Component, DestroyRef, inject, signal } from '@angular/core';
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
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { environment } from '../../../environments/environment';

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
export class Signup {
    private readonly destroyRef = inject(DestroyRef);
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

    protected onSubmit(): void {
        if (this.signupForm.valid) {
            console.log('Signup form is valid:', this.signupForm.value);
        }
    }
}
