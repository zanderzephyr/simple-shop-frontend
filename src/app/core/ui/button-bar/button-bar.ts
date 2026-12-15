import { Component, input, InputSignal, ChangeDetectionStrategy } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { ButtonBarConfiguration } from './button-bar-configuration';

@Component({
	selector: 'app-button-bar',
	imports: [MatButtonModule],
	templateUrl: './button-bar.html',
	changeDetection: ChangeDetectionStrategy.Eager,
	styleUrl: './button-bar.scss',
})
export class ButtonBarComponent {
	public readonly config: InputSignal<ButtonBarConfiguration> =
		input.required<ButtonBarConfiguration>();

	public constructor() {}
}
