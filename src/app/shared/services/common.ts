import { inject, Service } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

@Service()
export class Common {
    private readonly snackBar = inject(MatSnackBar);

    openSnackBar(message: string, panelType = 'info', actionText = 'Close', duration = 3000) {
        this.snackBar.open(message, actionText, {
            duration: duration,
            verticalPosition: 'top',
            horizontalPosition: 'right',
            panelClass: `snackbar-${panelType}`,
        });
    }
}
