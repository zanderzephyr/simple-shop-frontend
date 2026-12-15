import { UnsupportedOperationError } from '@core/utils/common-errors';
import { localDateTimeToString } from '@core/utils/data-type-utils';
import { ServiceErrorResponse } from '@api/shared/model/service-error-response';
import { ServiceErrorResponseDto } from '@api/shared/dto/service-error-response-dto';

export class ServiceErrorResponseSerializer {
	constructor() {
		throw new UnsupportedOperationError();
	}

	public static toDto(serviceErrorResponse: ServiceErrorResponse): ServiceErrorResponseDto {
		return {
			detail: serviceErrorResponse.getDetail(),
			httpState: serviceErrorResponse.getHttpState(),
			message: serviceErrorResponse.getMessage(),
			timestamp: localDateTimeToString(serviceErrorResponse.getTimestamp()),
		};
	}

	public static serialize(serviceErrorResponse: ServiceErrorResponse): string {
		const serviceErrorResponseDto: ServiceErrorResponseDto =
			ServiceErrorResponseSerializer.toDto(serviceErrorResponse);
		return JSON.stringify(serviceErrorResponseDto);
	}
}
