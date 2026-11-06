import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';
import { catchError, map, of, startWith, type Observable } from 'rxjs';
import type { DashboardData } from '../../shared/interfaces/Dashboard';
import { TimeAgoPipe } from '../../shared/pipes/time-ago-pipe';
import { Dashboard as DashboardService } from '../../shared/services/dashboard';
import { User } from '../../shared/services/user';

type DashboardPageState =
    { status: 'loading' } | { status: 'error' } | { status: 'loaded'; data: DashboardData };

@Component({
    imports: [MatButtonModule, MatIconModule, TimeAgoPipe],
    selector: 'app-dashboard',
    styleUrl: './dashboard.scss',
    templateUrl: './dashboard.html',
})
export class Dashboard {
    private readonly dashboardService = inject(DashboardService);
    private readonly userService = inject(User);
    private readonly router = inject(Router);

    private readonly stateSource: Observable<DashboardPageState> = this.dashboardService
        .getDashboardData()
        .pipe(
            map((data): DashboardPageState => ({ status: 'loaded', data })),
            catchError(() => of({ status: 'error' } as DashboardPageState)),
            startWith({ status: 'loading' } as DashboardPageState),
        );

    protected readonly pageState = toSignal(this.stateSource, {
        initialValue: { status: 'loading' } as DashboardPageState,
    });

    protected readonly dashboardData = computed(() => {
        const state = this.pageState();
        return state.status === 'loaded' ? state.data : null;
    });

    protected readonly username = computed(() => this.userService.currentUser()?.username ?? '');

    protected viewLatestSession(): void {
        const latestSession = this.dashboardData()?.latestSession;
        if (latestSession) {
            void this.router.navigate(['/session', latestSession.id]);
        }
    }

    protected viewSessionOnboarding(): void {
        void this.router.navigate(['/download']);
    }

    protected continueComparison(): void {
        const comparisonCount = this.dashboardData()?.comparisonSetups.length ?? 0;
        const destination = comparisonCount >= 2 ? '/setup-comparison' : '/setups';

        void this.router.navigate([destination]);
    }

    protected viewLatestSessionLeaderboard(): void {
        const data = this.dashboardData();
        if (!data?.latestSession) {
            return;
        }

        const action = data.latestSessionLeaderboard;
        if (action?.queryParams) {
            void this.router.navigate(['/leaderboards'], { queryParams: action.queryParams });
            return;
        }

        void this.router.navigate(['/leaderboards']);
    }

    protected viewAllSessions(): void {
        void this.router.navigate(['/my-sessions']);
    }

    protected viewAllSetups(): void {
        void this.router.navigate(['/my-setups']);
    }

    protected formatCompactDuration(milliseconds: number): string {
        if (!Number.isFinite(milliseconds) || milliseconds < 0) {
            return 'Unknown';
        }

        const totalMinutes = Math.floor(milliseconds / 60000);
        if (totalMinutes === 0) {
            return milliseconds === 0 ? '0m' : '<1m';
        }

        const hours = Math.floor(totalMinutes / 60);
        const minutes = totalMinutes % 60;

        if (hours === 0) {
            return `${minutes}m`;
        }

        return minutes === 0 ? `${hours}h` : `${hours}h ${minutes}m`;
    }
}
