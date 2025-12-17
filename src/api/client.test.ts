import { api } from './client';

let fetchMock: jest.Mock<ReturnType<typeof fetch>, Parameters<typeof fetch>, unknown>;

beforeEach(() => {
    fetchMock = jest.fn();
    (globalThis as unknown as { fetch: jest.Mock }).fetch = fetchMock;
});

afterEach(() => {
    jest.resetAllMocks();
});

describe('request (via api)', () => {
    test('GET success parses JSON and sends Content-Type header', async () => {
        const mockResponse = { status: 'ok' };
        fetchMock.mockResolvedValueOnce({
            ok: true,
            status: 200,
            json: async () => mockResponse,
            text: async () => JSON.stringify(mockResponse),
        } as Response);

        const res = await api.health();

        expect(res).toEqual(mockResponse);
        expect(fetchMock).toHaveBeenCalledTimes(1);
        const [url, opts] = fetchMock.mock.calls[0];
        expect(url).toBe('http://localhost:5000/api/health');
        expect(opts).toBeDefined();
        expect(opts).toEqual(expect.objectContaining({
            headers: expect.objectContaining({
                'Content-Type': 'application/json'
            })
        }));
    });

    test('POST sends JSON body and method is POST (echo)', async () => {
        const payload = { foo: 'bar' };
        const mockResponse = { received: payload };
        fetchMock.mockResolvedValueOnce({
            ok: true,
            status: 200,
            json: async () => mockResponse,
            text: async () => JSON.stringify(mockResponse),
        } as Response);

        const res = await api.echo(payload);

        expect(res).toEqual(mockResponse);
        expect(fetchMock).toHaveBeenCalledTimes(1);
        const [url, opts] = fetchMock.mock.calls[0];
        expect(url).toBe('http://localhost:5000/api/echo');
        expect(opts).toBeDefined();
        expect(opts).toEqual(expect.objectContaining({
            method: 'POST',
            body: JSON.stringify(payload),
            headers: expect.objectContaining({
                'Content-Type': 'application/json'
            })
        }));
    });

    test('addItem posts name and returns created item', async () => {
        const name = 'Test Item';
        const mockResponse = { id: 1, name };
        fetchMock.mockResolvedValueOnce({
            ok: true,
            status: 201,
            json: async () => mockResponse,
            text: async () => JSON.stringify(mockResponse),
        } as Response);

        const res = await api.addItem(name);

        expect(res).toEqual(mockResponse);
        expect(fetchMock).toHaveBeenCalledTimes(1);
        const [url, opts] = fetchMock.mock.calls[0];
        expect(url).toBe('http://localhost:5000/api/items');
        expect(opts).toBeDefined();
        expect(opts).toEqual(expect.objectContaining({
            method: 'POST',
            body: JSON.stringify({ name }),
            headers: expect.objectContaining({
                'Content-Type': 'application/json'
            })
        }));
    });

    test('Non-OK response throws Error with status and body text', async () => {
        fetchMock.mockResolvedValueOnce({
            ok: false,
            status: 404,
            json: async () => ({ message: 'Not found' }),
            text: async () => 'Not found',
        } as Response);

        await expect(api.getItems()).rejects.toThrow('HTTP 404: Not found');
        expect(fetchMock).toHaveBeenCalledTimes(1);
        const [url] = fetchMock.mock.calls[0];
        expect(url).toBe('http://localhost:5000/api/items');
    });
});