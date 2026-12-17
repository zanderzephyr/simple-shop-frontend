import { PageMetaData, zodPageMetaData } from '@core/utils/page/page-meta-data';
import { PageMetaDataDto } from '@core/utils/page/page-meta-data-dto';
import { z, ZodType } from 'zod';

export interface PageDto<T> {
	content: T[];
	page: PageMetaDataDto;
}

interface PageRawDto<T> {
	content: T[];
	page: PageMetaData;
}

export function zodPageDto<T>(innerSchema: ZodType<T>): ZodType<PageRawDto<T>> {
	return z.object({
		content: z.array(innerSchema),
		page: zodPageMetaData(),
	});
}
