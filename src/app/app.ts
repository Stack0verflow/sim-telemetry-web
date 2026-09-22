import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Menu } from './shared/menu/menu/menu';

@Component({
    imports: [RouterOutlet, Menu],
    selector: 'app-root',
    styleUrl: './app.scss',
    templateUrl: './app.html',
})
export class App {
    protected readonly title = signal('sim-telemetry-web');

    protected scrollToTop(container: HTMLElement): void {
        container.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    }
}
