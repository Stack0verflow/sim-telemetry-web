import { Component } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
    imports: [MatIconModule, RouterLink, RouterLinkActive],
    selector: 'app-menu',
    styleUrl: './menu.scss',
    templateUrl: './menu.html',
})
export class Menu {}
