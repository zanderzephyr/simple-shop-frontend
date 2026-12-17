import { z, ZodType } from 'zod';

export interface PageMetaDataDto {
	number: number;
	size: number;
	totalElements: number;
	totalPages: number;
}

export function zodPageMetaDataDto(): ZodType<PageMetaDataDto> {
	return z.object({
		number: z.number(),
		size: z.number(),
		totalElements: z.number(),
		totalPages: z.number(),
	});
}
