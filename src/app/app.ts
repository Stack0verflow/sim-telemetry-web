import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Menu } from './shared/menu/menu/menu';
import { User } from './shared/services/user';

@Component({
    imports: [RouterOutlet, Menu],
    selector: 'app-root',
    styleUrl: './app.scss',
    templateUrl: './app.html',
})
export class App implements OnInit {
    private readonly userService = inject(User);

    protected readonly title = signal('sim-telemetry-web');

    ngOnInit(): void {
        this.userService.me().subscribe({
            error: (error: unknown) => console.error('Failed to load current user', error),
        });
    }

    protected scrollToTop(container: HTMLElement): void {
        container.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    }
}
