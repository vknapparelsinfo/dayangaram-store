import { http, HttpResponse } from 'msw';
import { mockBackend } from '../../api/mockServer';
import type { CartLine, CreateOrderRequest } from '../../types/domain';

export const API_TEST_ORIGIN = 'https://api.dayangaram.test';

export const handlers = [
  http.get(`${API_TEST_ORIGIN}/public/settings`, async () => {
    return HttpResponse.json(await mockBackend.getPublicSettings());
  }),

  http.get(`${API_TEST_ORIGIN}/public/stock`, async () => {
    return HttpResponse.json(await mockBackend.getPublicStock());
  }),

  http.post(`${API_TEST_ORIGIN}/checkout/quote`, async ({ request }) => {
    const body = (await request.json()) as { lines: CartLine[] };
    return HttpResponse.json(await mockBackend.createQuote(body.lines));
  }),

  http.post(`${API_TEST_ORIGIN}/checkout/orders`, async ({ request }) => {
    const body = (await request.json()) as CreateOrderRequest;
    return HttpResponse.json(await mockBackend.createOrder(body));
  }),

  http.get(`${API_TEST_ORIGIN}/orders/:orderId/payment`, async ({ params }) => {
    return HttpResponse.json(await mockBackend.getPaymentStatus(String(params.orderId)));
  }),

  http.post(`${API_TEST_ORIGIN}/orders/lookup`, async ({ request }) => {
    const body = (await request.json()) as { orderId: string; mobile: string };
    return HttpResponse.json(await mockBackend.lookupOrder(body.orderId, body.mobile));
  }),

  http.get(`${API_TEST_ORIGIN}/orders/:orderId`, async ({ params }) => {
    return HttpResponse.json(await mockBackend.getOrderDetail(String(params.orderId)));
  }),

  http.post(`${API_TEST_ORIGIN}/certificates/verify`, async ({ request }) => {
    const body = (await request.json()) as { code: string };
    return HttpResponse.json(await mockBackend.verifyCertificate(body.code));
  }),

  http.post(`${API_TEST_ORIGIN}/queue/join`, async () => {
    return HttpResponse.json(await mockBackend.joinQueue());
  }),

  http.get(`${API_TEST_ORIGIN}/queue/status`, async ({ request }) => {
    const url = new URL(request.url);
    return HttpResponse.json(await mockBackend.getQueueStatus(url.searchParams.get('ticket') ?? ''));
  }),
];
