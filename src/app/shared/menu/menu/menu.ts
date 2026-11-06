import { Component, computed, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { User } from '../../services/user';

@Component({
    imports: [MatIconModule, RouterLink, RouterLinkActive],
    selector: 'app-menu',
    styleUrl: './menu.scss',
    templateUrl: './menu.html',
})
export class Menu {
    private readonly userService = inject(User);

    protected readonly landingRoute = computed(() =>
        this.userService.isAuthenticated() ? '/dashboard' : '/home',
    );
    protected readonly landingLabel = computed(() =>
        this.userService.isAuthenticated() ? 'Dashboard' : 'Home',
    );
    protected readonly landingIcon = computed(() =>
        this.userService.isAuthenticated() ? 'dashboard' : 'home',
    );
}
