import { UnsupportedOperationError } from '@core/utils/common-errors';
import { LoginRequestDto } from '../dto/login-request-dto';
import { LoginRequest } from '../model/login-request';

export class LoginRequestSerializer {
	constructor() {
		throw new UnsupportedOperationError();
	}

	public static toDto(loginRequest: LoginRequest): LoginRequestDto {
		return {
			username: loginRequest.getUsername(),
			passwordHash: loginRequest.getPasswordHash(),
			clientType: loginRequest.getClientType(),
		};
	}

	public static serialize(loginRequest: LoginRequest): string {
		const loginRequestDto: LoginRequestDto = LoginRequestSerializer.toDto(loginRequest);

		return JSON.stringify(loginRequestDto);
	}
}
