import { Component, ChangeDetectionStrategy } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ButtonConfiguration } from '@ui/button/button-configuration';
import { MessageDialogComponent } from '@ui/dialog/message-dialog/message-dialog';

@Component({
	selector: 'app-error-dialog',
	imports: [MatIconModule],
	templateUrl: './error-dialog.html',
	changeDetection: ChangeDetectionStrategy.Eager,
	styleUrl: './error-dialog.scss',
})
export class ErrorDialogComponent extends MessageDialogComponent<ErrorDialogComponent> {
	public constructor() {
		super();
	}

	public override createButtonConfigurations(): ButtonConfiguration[] {
		return [this.getConfirmButtonConfiguration()];
	}
}
