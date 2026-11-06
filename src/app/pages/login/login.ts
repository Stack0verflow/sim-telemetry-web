import { Component, OnInit, signal, inject } from '@angular/core';
import type { HttpErrorResponse } from '@angular/common/http';
import { Common } from '../../shared/services/common';
import { User } from '../../shared/services/user';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { Router, RouterLink } from '@angular/router';
import { environment } from '../../../environments/environment';
import { ApiError } from '../../shared/interfaces/User';

@Component({
    imports: [
        MatButtonModule,
        MatFormFieldModule,
        MatIconModule,
        MatInputModule,
        ReactiveFormsModule,
        RouterLink,
    ],
    selector: 'app-login',
    styleUrl: './login.scss',
    templateUrl: './login.html',
})
export class Login implements OnInit {
    protected readonly userService = inject(User);
    protected readonly commonService = inject(Common);
    private readonly router = inject(Router);

    protected readonly passwordHidden = signal(true);

    protected readonly loginForm = new FormGroup({
        username: new FormControl('', {
            nonNullable: true,
            validators: [Validators.required, Validators.minLength(5)],
        }),
        password: new FormControl('', {
            nonNullable: true,
            validators: [
                Validators.required,
                Validators.minLength(8),
                Validators.pattern(environment.regex.password),
            ],
        }),
    });

    ngOnInit(): void {
        this.userService.me().subscribe((user) => {
            if (user) {
                void this.router.navigate(['/dashboard']);
            }
        });
    }

    protected onSubmit(): void {
        if (this.loginForm.valid) {
            this.userService.login(this.loginForm.getRawValue()).subscribe({
                next: (user) => {
                    if (user) {
                        void this.router.navigate(['/dashboard']);
                    }
                },
                error: (httpError: HttpErrorResponse) => {
                    const apiError = httpError.error as ApiError;
                    const message = apiError.error?.message ?? 'Login failed';

                    console.error(httpError);
                    this.commonService.openSnackBar(message, 'error');
                },
            });
        }
    }
}
