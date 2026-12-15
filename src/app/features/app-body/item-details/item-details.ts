import { Component, ChangeDetectionStrategy } from '@angular/core';

@Component({
	selector: 'app-item-details',
	imports: [],
	templateUrl: './item-details.html',
	changeDetection: ChangeDetectionStrategy.Eager,
	styleUrl: './item-details.scss',
})
export class ItemDetailsComponent {
	public constructor() {
		// Nothing to do so far
	}
}
