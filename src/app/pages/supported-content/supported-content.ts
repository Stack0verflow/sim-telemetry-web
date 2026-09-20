import { Component } from '@angular/core';
import { ConvertToPathPipe } from '../../shared/pipes/convert-to-path-pipe';
import { environment } from '../../../environments/environment';
import type { TrackLayoutCard, CarClassGroup } from '../../shared/interfaces/SupportedContent';

const sortByName = (first: string, second: string): number =>
    first.localeCompare(second, undefined, { sensitivity: 'base' });

@Component({
    imports: [ConvertToPathPipe],
    selector: 'app-supported-content',
    styleUrl: './supported-content.scss',
    templateUrl: './supported-content.html',
})
export class SupportedContent {
    protected readonly trackLayouts: readonly TrackLayoutCard[] = environment.supportedTrackLayouts;
    protected readonly trackLayoutsWithMaps: readonly TrackLayoutCard[] = this.trackLayouts
        .filter(({ imagePath }) => imagePath)
        .sort((first, second) => sortByName(first.name, second.name));

    protected readonly remainingTrackLayouts: readonly TrackLayoutCard[] = this.trackLayouts
        .filter(({ imagePath }) => !imagePath)
        .map(({ name, country }) => ({ name, country }))
        .sort((first, second) => sortByName(first.name, second.name));

    protected readonly carClasses: readonly CarClassGroup[] = Object.entries(
        environment.supportedCars,
    )
        .map(([name, cars]) => ({
            cars: [...cars].sort(sortByName),
            name,
        }))
        .sort((first, second) => sortByName(first.name, second.name));

    protected readonly totalTrackLayouts = this.trackLayouts.length;
    protected readonly totalCarClasses = this.carClasses.length;
    protected readonly totalCars = this.carClasses.reduce(
        (total, carClass) => total + carClass.cars.length,
        0,
    );

    protected getCountryFlagPath(country: string, isWide = true): string {
        return `country-flags/${isWide ? 'wide' : 'square'}/${country}.svg`;
    }
}
