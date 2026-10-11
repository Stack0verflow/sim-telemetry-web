import { inject, Service } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Observable } from 'rxjs';
import type { Game, Track, TrackLayout, Car } from '../interfaces/CommonData';
import type { TrackLayoutCard } from '../interfaces/SupportedContent';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { PublicSetup } from '../interfaces/Setup';

@Service()
export class Common {
    private readonly snackBar = inject(MatSnackBar);
    private readonly http = inject(HttpClient);
    private readonly baseUrl = environment.apiBaseUrl;

    openSnackBar(message: string, panelType = 'info', actionText = 'Close', duration = 3000) {
        this.snackBar.open(message, actionText, {
            duration: duration,
            verticalPosition: 'top',
            horizontalPosition: 'right',
            panelClass: `snackbar-${panelType}`,
        });
    }

    getAllGames(): Observable<Game[]> {
        return this.http.get<Game[]>(`${this.baseUrl}/games`);
    }

    getAllTracks(): Observable<Track[]> {
        return this.http.get<Track[]>(`${this.baseUrl}/tracks`);
    }

    getAllTrackLayouts(): Observable<TrackLayout[]> {
        return this.http.get<TrackLayout[]>(`${this.baseUrl}/track-layouts`);
    }

    getAllTrackLayoutCards(): Observable<TrackLayoutCard[]> {
        return this.http.get<TrackLayoutCard[]>(`${this.baseUrl}/track-layout-cards`);
    }

    getAllCars(): Observable<Car[]> {
        return this.http.get<Car[]>(`${this.baseUrl}/cars`);
    }

    getSetupsToCompare(): PublicSetup[] {
        return JSON.parse(localStorage.getItem('setupsToCompare') ?? '[]') || [];
    }

    setSetupsToCompare(setups: PublicSetup[]): void {
        localStorage.setItem('setupsToCompare', JSON.stringify(setups));
    }
}
