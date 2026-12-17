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
import { parseLocalDateTime } from '@core/utils/data-type-utils';
import { MediaType } from '@api/item/model/media-type';
import { InvalidRequestError, ObjectNotFoundError } from '@core/utils/api-errors';
import { ItemSerializer } from '@api/item/serializer/item-serializer';
import {
	ServiceErrorResponse,
	ServiceErrorResponseBuilder,
} from '@api/shared/model/service-error-response';
import { LocalDateTime } from '@js-joda/core';
import { ServiceErrorResponseSerializer } from '@api/shared/serializer/service-error-response-serializer';

function createBasicItemBuilder(): ItemBuilder {
	return new ItemBuilder()
		.setTitle('Test Book')
		.setMediaType(MediaType.BOOK)
		.setStock(3)
		.setPrice(999)
		.setDescription('that is a book you really should read.');
}

function createItemNotFoundResponse(): ServiceErrorResponse {
	return new ServiceErrorResponseBuilder()
		.setDetail("Didn't find item with ID 42!")
		.setHttpState(404)
		.setMessage('Item not found!')
		.setTimestamp(LocalDateTime.now())
		.build();
}

function createBadRequestResponse_CreateItemWithId(): ServiceErrorResponse {
	return new ServiceErrorResponseBuilder()
		.setDetail('An item to create must not have an ID!')
		.setHttpState(400)
		.setMessage('Invalid message!')
		.setTimestamp(LocalDateTime.now())
		.build();
}

function validateItemMapping(expectedItem: Item, actualItem: Item): void {
	expect(actualItem.getDescription()).toBe(expectedItem.getDescription());
	expect(actualItem.getId()).toBe(expectedItem.getId());
	expect(actualItem.getMediaType()).toBe(expectedItem.getMediaType());
	expect(actualItem.getPrice()).toBe(expectedItem.getPrice());
	expect(actualItem.getStock()).toBe(expectedItem.getStock());
	expect(actualItem.getTitle()).toBe(expectedItem.getTitle());
	expect(actualItem.getVersion()).toBe(expectedItem.getVersion());
	expect(actualItem.getLastChange()).toStrictEqual(expectedItem.getLastChange());
	expect(actualItem.getLastChangedBy()).toBe(expectedItem.getLastChangedBy());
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

	it('getItemById: requests the item by ID and parses the returned DTO', async (): Promise<void> => {
		const itemToRequest: Item = createItemForRequesting();

		const itemPromise: Promise<Item> = service.getItemById(itemToRequest.getId()!);

		const req: TestRequest = httpTesting.expectOne('/api/items/v1/regular/get-item/42');
		expect(req.request.method).toBe('GET');

		req.flush(ItemSerializer.toDto(itemToRequest));

		const actualItem: Item = await itemPromise;
		validateItemMapping(itemToRequest, actualItem);
	});

	function createItemForRequesting(): Item {
		return createBasicItemBuilder()
			.setId(42n)
			.setLastChange(parseLocalDateTime('2026-12-10 11:12:13.123', ItemDto.dateTimeFormatter))
			.setLastChangedBy(1n)
			.setVersion(2n)
			.build();
	}

	it('getItemById: rejects with ObjectNotFoundError when the item is not found (404)', async (): Promise<void> => {
		const itemId: bigint = 42n;
		const itemPromise: Promise<Item> = service.getItemById(itemId);

		const req: TestRequest = httpTesting.expectOne('/api/items/v1/regular/get-item/42');
		expect(req.request.method).toBe('GET');

		const serviceErrorResponse: ServiceErrorResponse = createItemNotFoundResponse();
		const options = {
			status: serviceErrorResponse.getHttpState(),
			statusText: 'Not Found',
		};
		req.flush(ServiceErrorResponseSerializer.toDto(serviceErrorResponse), options);

		try {
			await itemPromise;
			expect.unreachable('Expected getItemById to reject');
		} catch (error: unknown) {
			expect(error).toBeInstanceOf(ObjectNotFoundError);
			expect(error).toMatchObject({
				message: 'Item not found!',
			});
		}
	});

	it('createItem: creates the item and parses the returned DTO', async (): Promise<void> => {
		const itemBuilder: ItemBuilder = createBasicItemBuilder();
		const itemToCreate: Item = itemBuilder.build();

		const itemPromise: Promise<Item> = service.createItem(itemToCreate);

		const req: TestRequest = httpTesting.expectOne('/api/items/v1/regular/create-item');
		expect(req.request.method).toBe('POST');
		expect(req.request.body).toBe(ItemSerializer.serialize(itemToCreate));

		const expectedCreatedItem: Item = itemBuilder
			.setId(2n)
			.setLastChange(LocalDateTime.now())
			.setLastChangedBy(42n)
			.setVersion(1n)
			.build();
		const expectedCreatedItemDto: ItemDto.ItemDto = ItemSerializer.toDto(expectedCreatedItem);
		req.flush(expectedCreatedItemDto);

		const actualCreatedItem: Item = await itemPromise;
		validateItemMapping(expectedCreatedItem, actualCreatedItem);
	});

	// Testing the error path for one case only, that is enough. The case could be totally made up -
	// we just test the right error.
	it('createItem: rejects with InvalidRequestError when the item to create has bad fields (400)', async (): Promise<void> => {
		const itemBuilder: ItemBuilder = createBasicItemBuilder();
		itemBuilder.setId(42n);
		const itemToCreate: Item = itemBuilder.build();

		const itemPromise: Promise<Item> = service.createItem(itemToCreate);

		const req: TestRequest = httpTesting.expectOne('/api/items/v1/regular/create-item');
		expect(req.request.method).toBe('POST');
		expect(req.request.body).toBe(ItemSerializer.serialize(itemToCreate));

		const serviceErrorResponse: ServiceErrorResponse =
			createBadRequestResponse_CreateItemWithId();
		const options = {
			status: serviceErrorResponse.getHttpState(),
			statusText: 'Bad request',
		};
		req.flush(ServiceErrorResponseSerializer.toDto(serviceErrorResponse), options);

		try {
			await itemPromise;
			expect.unreachable('Expected createItem to reject');
		} catch (error: unknown) {
			expect(error).toBeInstanceOf(InvalidRequestError);
			expect(error).toMatchObject({
				message: 'Invalid message!',
			});
		}
	});
});
