import { Component, ChangeDetectionStrategy } from '@angular/core';
import { InventoryTableAction } from '@features/app-body/inventory/inventory-table-action';
import { TableCellEditorComponent } from '@ui/table/interface/table-cell-editor';

@Component({
	selector: 'app-inventory-table-action-editor',
	imports: [],
	templateUrl: './inventory-table-action-editor.html',
	changeDetection: ChangeDetectionStrategy.Eager,
	styleUrl: './inventory-table-action-editor.scss',
})
export class InventoryTableActionEditorComponent extends TableCellEditorComponent<
	Map<InventoryTableAction, (columnViewIndex: number, rowViewIndex: number) => void>
> {
	public constructor() {
		super();
	}
}
