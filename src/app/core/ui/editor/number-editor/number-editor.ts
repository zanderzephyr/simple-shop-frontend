import { Component, ChangeDetectionStrategy } from '@angular/core';
import { DefaultEditor } from '@ui/editor/default-editor';

@Component({
	selector: 'app-number-editor',
	imports: [],
	templateUrl: './number-editor.html',
	changeDetection: ChangeDetectionStrategy.Eager,
	styleUrl: './number-editor.scss',
})
export class NumberEditorComponent extends DefaultEditor<number> {
	public constructor() {
		super();
	}
}
