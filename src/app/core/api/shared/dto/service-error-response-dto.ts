import { DateTimeFormatter } from '@js-joda/core';

export const dateTimeFormatter: DateTimeFormatter =
	DateTimeFormatter.ofPattern('yyyy-MM-dd HH:mm:ss.SSS');

export interface ServiceErrorResponseDto {
	detail: string;
	httpState: number;
	message: string;
	timestamp: string;
}
