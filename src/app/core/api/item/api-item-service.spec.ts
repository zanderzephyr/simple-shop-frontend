import { provideHttpClient } from '@angular/common/http';
import {
	HttpTestingController,
	provideHttpClientTesting,
	TestRequest,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ApiItemService } from '@api/item/api-item-service';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Item, ItemBuilder, zodItem } from '@api/item/model/item';
import * as ItemDto from '@api/item/dto/item-dto';
import { MediaType } from '@api/item/model/media-type';
import { InvalidRequestError, ObjectNotFoundError } from '@core/utils/api-errors';
import { ItemSerializer } from '@api/item/serializer/item-serializer';
import {
	ServiceErrorResponse,
	ServiceErrorResponseBuilder,
} from '@api/shared/model/service-error-response';
import { LocalDateTime } from '@js-joda/core';
import { ServiceErrorResponseSerializer } from '@api/shared/serializer/service-error-response-serializer';
import { PageConfig } from '@core/utils/page/page-config';
import { Page, zodPage } from '@core/utils/page/page';
import { PageDto } from '@core/utils/page/page-dto';
import { PageMetaDataDto } from '@core/utils/page/page-meta-data-dto';
import { PageMetaData } from '@core/utils/page/page-meta-data';
import { IllegalArgumentError } from '@core/utils/common-errors';

function createBasicItemBuilder(): ItemBuilder {
	return new ItemBuilder()
		.setTitle('Test Book')
		.setMediaType(MediaType.BOOK)
		.setStock(3)
		.setPrice(999)
		.setDescription('that is a book you really should read.');
}

function createItemForRequesting(itemId: bigint | undefined): Item {
	return createBasicItemBuilder()
		.setId(itemId)
		.setLastChange(LocalDateTime.now())
		.setLastChangedBy(1n)
		.setVersion(2n)
		.build();
}

// Creates some page with or without content according to pageContentSize.
// The page metadata is determined based on pageConfig. The returned object doesn't make sense in
// every parameter constellation and it isn't supposed to. It just creates a page dto with the
// specified size.
function createItemPageResponse(
	pageContentSize: number,
	pageConfig: PageConfig,
): PageDto<ItemDto.ItemDto> {
	const content: ItemDto.ItemDto[] = [];
	for (let i: number = 1; i <= pageContentSize; i++) {
		const item: Item = createItemForRequesting(BigInt(i));
		const itemDto: ItemDto.ItemDto = ItemSerializer.toDto(item);
		content.push(itemDto);
	}

	const pageMetaDataDto: PageMetaDataDto = {
		number: pageConfig.getPageIndex(),
		size: pageConfig.getPageSize(),
		totalElements: 1000,
		totalPages: 100,
	};

	return {
		content: content,
		page: pageMetaDataDto,
	};
}

function createItemNotFoundResponse(itemId: bigint): ServiceErrorResponse {
	return new ServiceErrorResponseBuilder()
		.setDetail("Didn't find item with ID " + itemId.toString() + '!')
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

function validatePageMapping(expectedPage: Page<Item>, actualPage: Page<Item>): void {
	const actualContent: readonly Item[] = actualPage.getContent();
	const expectedContent: readonly Item[] = expectedPage.getContent();
	expect(actualContent).toStrictEqual(expectedContent);
	for (let i: number = 0; i < actualContent.length; i++) {
		validateItemMapping(expectedContent[i], actualContent[i]);
	}

	const actualMetaData: PageMetaData = actualPage.getPageMetaData();
	const expectedMetaData: PageMetaData = expectedPage.getPageMetaData();
	expect(actualMetaData).toStrictEqual(expectedMetaData);
	expect(actualMetaData.getPageIndex()).toStrictEqual(expectedMetaData.getPageIndex());
	expect(actualMetaData.getPageSize()).toStrictEqual(expectedMetaData.getPageSize());
	expect(actualMetaData.getTotalElements()).toStrictEqual(expectedMetaData.getTotalElements());
	expect(actualMetaData.getTotalPages()).toStrictEqual(expectedMetaData.getTotalPages());
}

function validateItemMapping(expectedItem: Item, actualItem: Item): void {
	expect(actualItem.getDescription()).toStrictEqual(expectedItem.getDescription());
	expect(actualItem.getId()).toStrictEqual(expectedItem.getId());
	expect(actualItem.getMediaType()).toStrictEqual(expectedItem.getMediaType());
	expect(actualItem.getPrice()).toStrictEqual(expectedItem.getPrice());
	expect(actualItem.getStock()).toStrictEqual(expectedItem.getStock());
	expect(actualItem.getTitle()).toStrictEqual(expectedItem.getTitle());
	expect(actualItem.getVersion()).toStrictEqual(expectedItem.getVersion());
	expect(actualItem.getLastChange()).toStrictEqual(expectedItem.getLastChange());
	expect(actualItem.getLastChangedBy()).toStrictEqual(expectedItem.getLastChangedBy());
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
		const itemToRequest: Item = createItemForRequesting(42n);

		const itemPromise: Promise<Item> = service.getItemById(itemToRequest.getId()!);

		const req: TestRequest = httpTesting.expectOne(
			'/api/items/v1/regular/get-item/' + itemToRequest.getId()!.toString(),
		);
		expect(req.request.method).toStrictEqual('GET');

		req.flush(ItemSerializer.toDto(itemToRequest));

		const actualItem: Item = await itemPromise;
		validateItemMapping(itemToRequest, actualItem);
	});

	it('getItemById: rejects with ObjectNotFoundError when the item is not found (404)', async (): Promise<void> => {
		const itemId: bigint = 42n;
		const itemPromise: Promise<Item> = service.getItemById(itemId);

		const req: TestRequest = httpTesting.expectOne(
			'/api/items/v1/regular/get-item/' + itemId.toString(),
		);
		expect(req.request.method).toStrictEqual('GET');

		const serviceErrorResponse: ServiceErrorResponse = createItemNotFoundResponse(itemId);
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
		expect(req.request.method).toStrictEqual('POST');
		expect(req.request.body).toStrictEqual(ItemSerializer.serialize(itemToCreate));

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
		expect(req.request.method).toStrictEqual('POST');
		expect(req.request.body).toStrictEqual(ItemSerializer.serialize(itemToCreate));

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

	it('getItems: requests the items and parses the returned DTOs', async (): Promise<void> => {
		const pageConfigs: PageConfig[] = [];
		pageConfigs.push(new PageConfig(1, 10));
		pageConfigs.push(new PageConfig(2, 99));

		let firstRequest: boolean = true;
		for (const pageConfig of pageConfigs) {
			const itemPagePromise: Promise<Page<Item>> = service.getItems(pageConfig);

			const req: TestRequest = httpTesting.expectOne(
				'/api/items/v1/regular/get-items?pageIndex=' +
					pageConfig.getPageIndex() +
					'&pageSize=' +
					pageConfig.getPageSize(),
			);
			expect(req.request.method).toStrictEqual('GET');

			let pageDto: PageDto<ItemDto.ItemDto>;
			if (firstRequest) {
				firstRequest = false;
				pageDto = createItemPageResponse(0, pageConfig);
			} else {
				pageDto = createItemPageResponse(2, pageConfig);
			}

			req.flush(pageDto);

			const expectedPage: Page<Item> = zodPage(zodItem()).parse(pageDto);
			const actualPage: Page<Item> = await itemPagePromise;
			validatePageMapping(expectedPage, actualPage);
		}
	});

	it('modifyItem: requests the modification of an item and parses the returned DTO', async (): Promise<void> => {
		const itemToModify: Item = createItemForRequesting(42n);
		const modifiedItem: Item = createItemForRequesting(43n);

		const itemPromise: Promise<Item> = service.modifyItem(itemToModify);

		const req: TestRequest = httpTesting.expectOne(
			'/api/items/v1/regular/modify-item/' + itemToModify.getId()!.toString(),
		);
		expect(req.request.method).toStrictEqual('PUT');
		expect(req.request.body).toStrictEqual(ItemSerializer.serialize(itemToModify));

		req.flush(ItemSerializer.toDto(modifiedItem));

		const actualItem: Item = await itemPromise;
		validateItemMapping(modifiedItem, actualItem);
	});

	it('modifyItem: requests the modification of an item without item ID', async (): Promise<void> => {
		const itemToModify: Item = createItemForRequesting(undefined);

		try {
			await service.modifyItem(itemToModify);
			expect.unreachable('Expected modifyItem to reject');
		} catch (error: unknown) {
			expect(error).toBeInstanceOf(IllegalArgumentError);
			expect(error).toMatchObject({
				message: 'Item ID is undefined. Cannot modify item without ID.',
			});
		}
	});

	it('modifyItem: rejects with ObjectNotFoundError when the item is not found (404)', async (): Promise<void> => {
		const itemToModify: Item = createItemForRequesting(42n);
		const itemPromise: Promise<Item> = service.modifyItem(itemToModify);

		const req: TestRequest = httpTesting.expectOne(
			'/api/items/v1/regular/modify-item/' + itemToModify.getId()!.toString(),
		);
		expect(req.request.method).toStrictEqual('PUT');
		expect(req.request.body).toStrictEqual(ItemSerializer.serialize(itemToModify));

		const serviceErrorResponse: ServiceErrorResponse = createItemNotFoundResponse(
			itemToModify.getId()!,
		);
		const options = {
			status: serviceErrorResponse.getHttpState(),
			statusText: 'Not Found',
		};
		req.flush(ServiceErrorResponseSerializer.toDto(serviceErrorResponse), options);

		try {
			await itemPromise;
			expect.unreachable('Expected modifyItem to reject');
		} catch (error: unknown) {
			expect(error).toBeInstanceOf(ObjectNotFoundError);
			expect(error).toMatchObject({
				message: 'Item not found!',
			});
		}
	});

	it('deleteItem: requests the deletion of an item', async (): Promise<void> => {
		const itemId: bigint = 42n;
		const resultPromise: Promise<void> = service.deleteItem(itemId);

		const req: TestRequest = httpTesting.expectOne(
			'/api/items/v1/regular/delete-item/' + itemId.toString(),
		);
		expect(req.request.method).toStrictEqual('DELETE');

		req.flush(null);

		await resultPromise;
	});

	it("deleteItem: doesn't throw ObjectNotFoundError when the item is not found", async (): Promise<void> => {
		const itemId: bigint = 42n;
		const resultPromise: Promise<void> = service.deleteItem(itemId);

		const req: TestRequest = httpTesting.expectOne(
			'/api/items/v1/regular/delete-item/' + itemId.toString(),
		);
		expect(req.request.method).toStrictEqual('DELETE');

		const serviceErrorResponse: ServiceErrorResponse = createItemNotFoundResponse(itemId);
		const options = {
			status: serviceErrorResponse.getHttpState(),
			statusText: 'Not Found',
		};
		req.flush(ServiceErrorResponseSerializer.toDto(serviceErrorResponse), options);

		try {
			await resultPromise;
		} catch (error: unknown) {
			expect.unreachable('Expected deleteItem to not reject');
		}
	});
});
