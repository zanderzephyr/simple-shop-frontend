import { Component, ChangeDetectionStrategy } from '@angular/core';
import { HeaderCompanyLogoComponent } from './header-company-logo/header-company-logo';
import { HeaderSearchBarComponent } from './header-search-bar/header-search-bar';
import { HeaderSessionComponent } from './header-session/header-session';

@Component({
	selector: 'app-header',
	imports: [HeaderSessionComponent, HeaderCompanyLogoComponent, HeaderSearchBarComponent],
	templateUrl: './app-header.html',
	changeDetection: ChangeDetectionStrategy.Eager,
	styleUrl: './app-header.scss',
})
export class AppHeaderComponent {
	public constructor() {
		// Nothing to do so far
	}
}
