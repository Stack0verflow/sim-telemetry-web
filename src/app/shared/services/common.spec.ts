import { TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Common } from './common';

describe('Common', () => {
    let service: Common;
    let snackBar: jasmine.SpyObj<MatSnackBar>;

    beforeEach(() => {
        snackBar = jasmine.createSpyObj<MatSnackBar>('MatSnackBar', ['open']);

        TestBed.configureTestingModule({
            providers: [{ provide: MatSnackBar, useValue: snackBar }],
        });

        service = TestBed.inject(Common);
    });

    it('should open an info snack bar with the default options', () => {
        service.openSnackBar('Saved successfully');

        expect(snackBar.open).toHaveBeenCalledOnceWith('Saved successfully', 'Close', {
            duration: 3000,
            verticalPosition: 'top',
            horizontalPosition: 'right',
            panelClass: 'snackbar-info',
        });
    });

    it('should open a snack bar with custom options', () => {
        service.openSnackBar('Unable to save', 'error', 'Retry', 5000);

        expect(snackBar.open).toHaveBeenCalledOnceWith('Unable to save', 'Retry', {
            duration: 5000,
            verticalPosition: 'top',
            horizontalPosition: 'right',
            panelClass: 'snackbar-error',
        });
    });
});
