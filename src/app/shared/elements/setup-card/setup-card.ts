import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatExpansionModule } from '@angular/material/expansion';
import { PublicSetup } from '../../interfaces/Setup';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { CapitalizePipe } from '../../pipes/capitalize-pipe';
import { SetupValueWithoutId } from '../../interfaces/Setup';
import { ConfirmDialog } from '../confirm-dialog/confirm-dialog';

@Component({
    selector: 'app-setup-card',
    imports: [MatIconModule, MatButtonModule, MatDialogModule, CapitalizePipe, MatExpansionModule],
    templateUrl: './setup-card.html',
    styleUrl: './setup-card.scss',
})
export class SetupCard {
    private readonly dialog = inject(MatDialog);

    @Input() setup!: PublicSetup;
    @Input() favoriteSetups: string[] = [];
    @Input() setupsToCompare: PublicSetup[] = [];
    @Input() gameName!: string;
    @Input() trackName!: string;
    @Input() carName!: string;
    @Input() bestLapTime?: string;
    @Input() customClassList?: string = '';
    @Input() showIcons?: boolean = true;
    @Input() isOwnSetup?: boolean = false;
    @Input() showTags?: boolean = true;
    @Input() showBackButton?: boolean = true;
    @Input() showDifferences?: boolean = false;

    @Output() closeAction = new EventEmitter<void>();
    @Output() toggleVisibility = new EventEmitter<void>();
    @Output() updateFavoriteSetups = new EventEmitter<string[]>();
    @Output() updateCompareStatus = new EventEmitter<PublicSetup[]>();
    @Output() deleteAction = new EventEmitter<void>();

    closeCard(): void {
        this.closeAction.emit();
    }

    getGroupedValues() {
        const grouped = this.setup.values.reduce(
            (v, item) => {
                if (!v[item.category]) {
                    v[item.category] = [];
                }

                v[item.category].push(item);
                return v;
            },
            {} as Record<string, SetupValueWithoutId[]>,
        );

        return Object.entries(grouped).map(([category, items]) => ({
            category,
            items,
        }));
    }

    isSetupFavorite(): boolean {
        return this.favoriteSetups.includes(this.setup.id);
    }

    isSetupSelectedToCompare(): boolean {
        return this.setupsToCompare.findIndex((s) => s.id === this.setup.id) !== -1;
    }

    toggleFavoriteStatus(): void {
        const setupId = this.setup.id;
        if (this.favoriteSetups.includes(setupId)) {
            this.favoriteSetups = this.favoriteSetups.filter((s) => s !== setupId);
        } else {
            this.favoriteSetups.push(setupId);
        }

        this.updateFavoriteSetups.emit(this.favoriteSetups);
    }

    toggleSetupVisibility(): void {
        const dialogRef = this.dialog.open(ConfirmDialog, {
            panelClass: 'confirm-dialog-panel',
        });

        dialogRef.componentRef?.setInput('title', 'Change setup visibility');
        dialogRef.componentRef?.setInput(
            'description',
            `Are you sure you want to change the visibility to ${this.setup.isPublic ? 'private' : 'public'}?
            ${this.setup.isPublic ? 'Other users will not be able to see this setup.' : 'This setup will be visible to all users across the app.'}`,
        );
        dialogRef.componentRef?.setInput('cancelButtonTitle', 'Cancel');
        dialogRef.componentRef?.setInput('confirmButtonTitle', 'Change');

        dialogRef.afterClosed().subscribe((confirmed: boolean | undefined) => {
            if (confirmed) {
                this.toggleVisibility.emit();
            }
        });
    }

    toggleCompareStatus(): void {
        const setupIds: string[] = this.setupsToCompare.flatMap((s) => s.id);
        if (setupIds.includes(this.setup.id)) {
            this.setupsToCompare = this.setupsToCompare.filter((s) => s.id !== this.setup.id);
        } else if (this.setupsToCompare.length < 3) {
            this.setupsToCompare.push(this.setup);
        } else {
            // if it's a new setup and there are already 3 saved setups,
            // send back an oversized array to trigger warning message
            this.updateCompareStatus.emit([this.setup, ...this.setupsToCompare]);
            return;
        }

        this.updateCompareStatus.emit(this.setupsToCompare);
    }

    deleteSetup(): void {
        const dialogRef = this.dialog.open(ConfirmDialog, {
            panelClass: 'confirm-dialog-panel',
        });

        dialogRef.componentRef?.setInput('title', 'Delete setup');
        dialogRef.componentRef?.setInput(
            'description',
            `Are you sure you want to delete "${this.setup.name}"? This action cannot be undone.`,
        );
        dialogRef.componentRef?.setInput('cancelButtonTitle', 'Cancel');
        dialogRef.componentRef?.setInput('confirmButtonTitle', 'Delete');

        dialogRef.afterClosed().subscribe((confirmed: boolean | undefined) => {
            if (confirmed) {
                this.deleteAction.emit();
            }
        });
    }

    // checks if the given setup value is different than any other setup value (in the same category)
    isValueDifferent(key: string): boolean {
        if (!this.showDifferences) {
            return false;
        }

        const values = new Set<number>(
            this.setupsToCompare
                .flatMap((s) => s.values)
                .filter((v) => v.key === key)
                .flatMap((v) => v.value),
        );

        return values.size > 1;
    }

    getRoundedValue(value: number): number {
        if (!Number.isFinite(value)) {
            return value;
        }

        return Math.round(value * 100) / 100;
    }
}
