import { IllegalStateError } from '@core/utils/common-errors';
import { isBlank } from '@core/utils/string-utils';
import { LocalDateTime } from '@js-joda/core';

const secretKey: symbol = Symbol('secretKey');

interface ServiceErrorResponseData {
	[secretKey]: true; // Marker to prevent external construction
	detail: string;
	httpState: number;
	message: string;
	timestamp: LocalDateTime;
}

export class ServiceErrorResponse {
	readonly #detail: string;
	readonly #httpState: number;
	readonly #message: string;
	readonly #timestamp: LocalDateTime;

	public constructor(serviceErrorResponseData: ServiceErrorResponseData) {
		this.#detail = serviceErrorResponseData.detail;
		this.#httpState = serviceErrorResponseData.httpState;
		this.#message = serviceErrorResponseData.message;
		this.#timestamp = serviceErrorResponseData.timestamp;

		Object.freeze(this);
	}

	public getDetail(): string {
		return this.#detail;
	}

	public getHttpState(): number {
		return this.#httpState;
	}

	public getMessage(): string {
		return this.#message;
	}

	public getTimestamp(): LocalDateTime {
		return this.#timestamp;
	}
}

export class ServiceErrorResponseBuilder {
	#detail?: string;
	#httpState?: number;
	#message?: string;
	#timestamp?: LocalDateTime;

	public constructor() {
		// Nothing to do so far
	}

	public getDetail(): string | undefined {
		return this.#detail;
	}

	public setDetail(detail: string | undefined): this {
		this.#detail = detail;
		return this;
	}

	public getHttpState(): number | undefined {
		return this.#httpState;
	}

	public setHttpState(httpState: number | undefined): this {
		this.#httpState = httpState;
		return this;
	}

	public getMessage(): string | undefined {
		return this.#message;
	}

	public setMessage(message: string | undefined): this {
		this.#message = message;
		return this;
	}

	public getTimestamp(): LocalDateTime | undefined {
		return this.#timestamp;
	}

	public setTimestamp(timestamp: LocalDateTime | undefined): this {
		this.#timestamp = timestamp;
		return this;
	}

	#createServiceErrorResponseData(): ServiceErrorResponseData {
		this.#validate();

		// Existence of fields relies on the validation above.
		return {
			[secretKey]: true,
			detail: this.#detail!,
			httpState: this.#httpState!,
			message: this.#message!,
			timestamp: this.#timestamp!,
		};
	}

	#validate(): void {
		if (this.#detail === undefined || isBlank(this.#detail)) {
			throw new IllegalStateError('Invalid detail!');
		}

		if (this.#httpState === undefined || this.#httpState < 0) {
			throw new IllegalStateError('Invalid HTTP state!');
		}

		if (this.#message === undefined || isBlank(this.#message)) {
			throw new IllegalStateError('No message!');
		}

		if (this.#timestamp === undefined) {
			throw new IllegalStateError('No timestamp!');
		}
	}

	public build(): ServiceErrorResponse {
		return new ServiceErrorResponse(this.#createServiceErrorResponseData());
	}
}
