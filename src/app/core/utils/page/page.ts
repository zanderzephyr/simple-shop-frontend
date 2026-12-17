import { ZodType } from 'zod';
import { PageMetaData } from './page-meta-data';
import { zodPageDto } from '@core/utils/page/page-dto';

export class Page<T> {
	readonly #content: T[];

	readonly #pageMetaData: PageMetaData;

	public constructor(content: T[], pageMetaData: PageMetaData) {
		this.#content = [...content];
		this.#pageMetaData = pageMetaData;

		Object.freeze(this);
	}

	public getContent(): readonly T[] {
		return Object.freeze(this.#content);
	}

	public getPageMetaData(): PageMetaData {
		return this.#pageMetaData;
	}
}

export function zodPage<T>(innerSchema: ZodType<T>): ZodType<Page<T>> {
	return zodPageDto<T>(innerSchema).transform(
		(data): Page<T> => new Page<T>(data.content, data.page),
	);
}
