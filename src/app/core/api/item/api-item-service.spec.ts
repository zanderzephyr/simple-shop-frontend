import { provideHttpClient } from '@angular/common/http';
import {
	HttpTestingController,
	provideHttpClientTesting,
	TestRequest,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ApiItemService } from '@api/item/api-item-service';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Item, ItemBuilder } from '@api/item/model/item';
import * as ItemDto from '@api/item/dto/item-dto';
import { convertStringToEnum, parseLocalDateTime } from '@core/utils/data-type-utils';
import { MediaType } from '@api/item/model/media-type';
import { ObjectNotFoundError } from '@core/utils/api-errors';
import { ServiceErrorResponseDto } from '@api/shared/dto/service-error-response-dto';
import { ItemSerializer } from '@api/item/serializer/item-serializer';
import {
	ServiceErrorResponse,
	ServiceErrorResponseBuilder,
} from '@api/shared/model/service-error-response';
import { ServiceErrorResponseSerializer } from '@api/shared/serializer/service-error-response-serializer';
import { LocalDateTime } from '@js-joda/core';

function createTestItemDto(): ItemDto.ItemDto {
	const item: Item = new ItemBuilder()
		.setId(42n)
		.setTitle('Test Book')
		.setMediaType(MediaType.BOOK)
		.setStock(3)
		.setPrice(999)
		.setDescription('that is a book you really should read.')
		.setLastChange(parseLocalDateTime('2026-12-10 11:12:13.123', ItemDto.dateTimeFormatter))
		.setLastChangedBy(1n)
		.setVersion(2n)
		.build();
	return ItemSerializer.toDto(item);
}

function createTestServiceErrorResponseDto(): ServiceErrorResponseDto {
	const serviceErrorResponse: ServiceErrorResponse = new ServiceErrorResponseBuilder()
		.setDetail("Didn't find item with ID 42!")
		.setHttpState(404)
		.setMessage('Item not found')
		.setTimestamp(LocalDateTime.now())
		.build();
	return ServiceErrorResponseSerializer.toDto(serviceErrorResponse);
}

function validateItemMapping(itemDto: ItemDto.ItemDto, item: Item): void {
	expect(item.getDescription()).toBe(itemDto.description);
	expect(item.getId()).toBe(BigInt(itemDto.id!));
	expect(item.getMediaType()).toBe(convertStringToEnum(itemDto.mediaType, MediaType)!);
	expect(item.getPrice()).toBe(itemDto.price);
	expect(item.getStock()).toBe(itemDto.stock);
	expect(item.getTitle()).toBe(itemDto.title);
	expect(item.getVersion()).toBe(BigInt(itemDto.version!));
	expect(item.getLastChange()).toStrictEqual(
		parseLocalDateTime(itemDto.lastChange!, ItemDto.dateTimeFormatter),
	);
	expect(item.getLastChangedBy()).toBe(BigInt(itemDto.lastChangedBy!));
}

describe('ApiItemService', (): void => {
	let service: ApiItemService;
	let httpTesting: HttpTestingController;

	beforeEach((): void => {
		TestBed.configureTestingModule({
			providers: [ApiItemService, provideHttpClient(), provideHttpClientTesting()],
		});

		service = TestBed.inject(ApiItemService);
		httpTesting = TestBed.inject(HttpTestingController);
	});

	// httpTesting.verify makes sure, every request was expected and responded to.
	afterEach((): void => httpTesting.verify());

	it('requests the item by ID and parses the returned DTO', async (): Promise<void> => {
		const itemDto: ItemDto.ItemDto = createTestItemDto();

		const itemPromise: Promise<Item> = service.getItemById(BigInt(itemDto.id!));

		const req: TestRequest = httpTesting.expectOne('/api/items/v1/regular/get-item/42');
		expect(req.request.method).toBe('GET');

		req.flush(itemDto);

		const item: Item = await itemPromise;
		validateItemMapping(itemDto, item);
	});

	it('rejects with ObjectNotFoundError when the item is not found (404)', async (): Promise<void> => {
		const itemId: bigint = 42n;
		const itemPromise: Promise<Item> = service.getItemById(itemId);

		const req: TestRequest = httpTesting.expectOne('/api/items/v1/regular/get-item/42');
		expect(req.request.method).toBe('GET');

		const serviceErrorResponseDto: ServiceErrorResponseDto =
			createTestServiceErrorResponseDto();
		const options = {
			status: serviceErrorResponseDto.httpState,
			statusText: 'Not Found',
		};
		req.flush(serviceErrorResponseDto, options);

		try {
			await itemPromise;
			expect.unreachable('Expected getItemById to reject');
		} catch (error: unknown) {
			expect(error).toBeInstanceOf(ObjectNotFoundError);
			expect(error).toMatchObject({
				message: 'Item not found',
			});
		}
	});
});
