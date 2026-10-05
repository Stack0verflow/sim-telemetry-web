import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { HttpClient } from '@angular/common/http';
import { forkJoin, map } from 'rxjs';
import { ConvertToPathPipe } from '../../shared/pipes/convert-to-path-pipe';
import type {
    TrackLayoutCardWithMap,
    CarClassGroup,
} from '../../shared/interfaces/SupportedContent';
import { Common } from '../../shared/services/common';

const sortByName = (first: string, second: string): number =>
    first.localeCompare(second, undefined, { sensitivity: 'base' });

@Component({
    imports: [ConvertToPathPipe],
    selector: 'app-supported-content',
    styleUrl: './supported-content.scss',
    templateUrl: './supported-content.html',
})
export class SupportedContent {
    private readonly commonService = inject(Common);
    private readonly http = inject(HttpClient);

    private readonly cars = toSignal(this.commonService.getAllCars(), { initialValue: [] });
    private readonly trackLayouts = toSignal(
        forkJoin({
            availableMapFiles: this.http.get<string[]>('track-layouts/manifest.json'),
            trackLayouts: this.commonService.getAllTrackLayoutCards(),
        }).pipe(
            map(({ availableMapFiles, trackLayouts }) => {
                const availableMaps = new Set(availableMapFiles);

                return trackLayouts.map((trackLayout): TrackLayoutCardWithMap => {
                    const imageFileName = this.getTrackLayoutImageFileName(trackLayout.name);

                    // if the track layout has a corresponding image file, include the imagePath property
                    return availableMaps.has(imageFileName)
                        ? { ...trackLayout, imagePath: `track-layouts/${imageFileName}` }
                        : trackLayout;
                });
            }),
        ),
        { initialValue: [] as TrackLayoutCardWithMap[] },
    );

    protected readonly trackLayoutsWithMaps = computed(() =>
        this.trackLayouts()
            .filter(({ imagePath }) => imagePath)
            .sort((first, second) => sortByName(first.name, second.name)),
    );

    protected readonly remainingTrackLayouts = computed(() =>
        this.trackLayouts()
            .filter(({ imagePath }) => !imagePath)
            .map(({ name, country }) => ({ name, country }))
            .sort((first, second) => sortByName(first.name, second.name)),
    );

    protected readonly carClasses = computed<readonly CarClassGroup[]>(() => {
        const carsByClass = this.cars().reduce<Record<string, string[]>>((groups, car) => {
            (groups[car.class] ??= []).push(car.name);
            return groups;
        }, {});

        return Object.entries(carsByClass)
            .map(([name, cars]) => ({
                cars: cars.sort(sortByName),
                name,
            }))
            .sort((first, second) => sortByName(first.name, second.name));
    });

    protected readonly totalTrackLayouts = computed(() => this.trackLayouts().length);
    protected readonly totalCarClasses = computed(() => this.carClasses().length);
    protected readonly totalCars = computed(() =>
        this.carClasses().reduce((total, carClass) => total + carClass.cars.length, 0),
    );

    /**
     * Helper function to get the path of a country's flag image.
     *
     * @param country The name of the country.
     * @param isWide Whether to use the wide version of the flag image or the square version.
     * Defaults to true.
     *
     * @returns The path to the country's flag image.
     */
    protected getCountryFlagPath(country: string, isWide = true): string {
        return `country-flags/${isWide ? 'wide' : 'square'}/${country}.svg`;
    }

    /**
     * Helper function to get the file name of a track layout's image.
     *
     * @param name The name of the track layout.
     *
     * @returns The file name of the track layout's image.
     */
    private getTrackLayoutImageFileName(name: string): string {
        return `${name.replaceAll(/\s+/g, '_').toLowerCase()}.svg`;
    }
}
