import { render, screen, fireEvent } from "@testing-library/react";
import App from "../App";

let fetchMock: jest.Mock<ReturnType<typeof fetch>, Parameters<typeof fetch>, unknown>;

beforeEach(() => {
    fetchMock = jest.fn();
    (globalThis as unknown as { fetch: jest.Mock }).fetch = fetchMock;
});

afterEach(() => {
    jest.resetAllMocks();
});

test("測試 App.tsx 頁面是否正常運作", async () => {
    render(<App />);
    expect(true).toBeTruthy();
});
test("測試 App.tsx 的按鈕數量是否正常", async () => {
    render(<App />);
    const buttons = await screen.findAllByRole("button");
    expect(buttons.length).toEqual(2);
});
test("測試 App.tsx 的按鈕文字顯示是否正常", async () => {
    render(<App />);
    const btn_echo = await screen.findByTestId("post_echo");
    expect(btn_echo.innerHTML).toBe("POST /api/echo");
    const btn_item = await screen.findByTestId("post_items");
    expect(btn_item.innerHTML).toBe("POST /api/items");
});

test("renders health and items from API", async () => {
    const items = [{ id: 1, name: "First Item" }];
    fetchMock.mockImplementation((url: RequestInfo | URL) => {
        if (typeof url === "string" && url.endsWith("/api/health")) {
            return Promise.resolve({
                ok: true,
                status: 200,
                json: async () => ({ status: "ok" }),
                text: async () => JSON.stringify({ status: "ok" }),
            } as Response);
        }
        if (typeof url === "string" && url.endsWith("/api/items")) {
            return Promise.resolve({
                ok: true,
                status: 200,
                json: async () => items,
                text: async () => JSON.stringify(items),
            } as Response);
        }
        return Promise.reject(new Error("unexpected fetch: " + url));
    });

    render(<App />);

    // health text appears
    expect(await screen.findByText("Health: ok")).toBeDefined();
    // item appears in list
    expect(await screen.findByText("1: First Item")).toBeDefined();
});

test("POST /api/echo sends body and shows echoed result", async () => {
    fetchMock.mockImplementation((url: RequestInfo | URL, opts?: RequestInit) => {
        if (typeof url === "string" && url.endsWith("/api/health")) {
            return Promise.resolve({
                ok: true,
                status: 200,
                json: async () => ({ status: "ok" }),
                text: async () => "ok",
            } as Response);
        }
        if (typeof url === "string" && url.endsWith("/api/items")) {
            return Promise.resolve({
                ok: true,
                status: 200,
                json: async () => [],
                text: async () => "[]",
            } as Response);
        }
        if (typeof url === "string" && url.endsWith("/api/echo") && opts?.method === "POST") {
            const body = opts.body && typeof opts.body === "string" ? JSON.parse(opts.body) : null;
            return Promise.resolve({
                ok: true,
                status: 200,
                json: async () => ({ received: body }),
                text: async () => JSON.stringify({ received: body }),
            } as Response);
        }
        return Promise.reject(new Error("unexpected fetch: " + url));
    });

    render(<App />);

    // wait for initial health to settle
    expect(await screen.findByText("Health: ok")).toBeDefined();

    // Clear call history so we only assert the echo call below
    fetchMock.mockClear();

    // ensure initial pre shows null
    expect((await screen.findByRole("show")).textContent).toMatch("null");

    // click echo button
    fireEvent.click(await screen.findByTestId("post_echo"));

    // wait for the echoed result to appear in the DOM (async update)
    // 由於 echo 按鈕對 pre 的修改並非即時，此時 findByRole("show") 的文字不一定符合期望
    // 所以先等到文字出現
    await screen.findByText(/"msg"\s*:\s*"Hello Flask!"/);

    // assert fetch was called for echo with POST and correct body
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [calledUrl, calledOpts] = fetchMock.mock.calls[0];
    expect(calledUrl).toBe("http://localhost:5000/api/echo");
    expect(calledOpts).toBeDefined();
    expect(calledOpts).toEqual(expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ msg: "Hello Flask!" }),
        headers: expect.objectContaining({
            'Content-Type': 'application/json'
        })
    }));
});

test("POST /api/items adds an item and refreshes the list", async () => {
    const items: { id: number; name: string }[] = [];

    fetchMock.mockImplementation((url: RequestInfo | URL, opts?: RequestInit) => {
        if (typeof url === "string" && url.endsWith("/api/health")) {
            return Promise.resolve({
                ok: true,
                status: 200,
                json: async () => ({ status: "ok" }),
                text: async () => "ok",
            } as Response);
        }
        // GET items
        if (typeof url === "string" && url.endsWith("/api/items") && (!opts || !opts.method || opts.method === "GET")) {
            return Promise.resolve({
                ok: true,
                status: 200,
                json: async () => items.slice(),
                text: async () => JSON.stringify(items),
            } as Response);
        }
        // POST create item
        if (typeof url === "string" && url.endsWith("/api/items") && opts?.method === "POST") {
            const body = opts.body && typeof opts.body === "string" ? JSON.parse(opts.body) : { name: "" };
            const newItem = { id: items.length + 1, name: body.name };
            items.push(newItem);
            return Promise.resolve({
                ok: true,
                status: 201,
                json: async () => newItem,
                text: async () => JSON.stringify(newItem),
            } as Response);
        }
        return Promise.reject(new Error("unexpected fetch: " + url));
    });

    render(<App />);

    // wait for initial health and items (initially empty)
    expect(await screen.findByText("Health: ok")).toBeDefined();

    // change input to a new name
    const input = await screen.findByRole("input");
    fireEvent.change(input, { target: { value: "New Item Name" } });

    // clear calls to isolate the add-item flow assertions
    fetchMock.mockClear();

    // click add-item button
    fireEvent.click(await screen.findByTestId("post_items"));

    // after clicking, App will POST then re-fetch items; wait for new list entry
    expect(await screen.findByText("1: New Item Name")).toBeDefined();

    // assert that a POST was made to create the item
    // there may be two calls (POST + GET), so find the POST call
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const calls = fetchMock.mock.calls;
    const postCall = calls.find((c) => typeof c[1] === "object" && c[1].method === "POST");
    expect(postCall).toBeDefined();
    const [postUrl, postOpts] = postCall!;
    expect(postUrl).toBe("http://localhost:5000/api/items");
    expect(postOpts).toBeDefined();
    expect(postOpts).toEqual(expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ name: "New Item Name" }),
        headers: expect.objectContaining({
            'Content-Type': 'application/json'
        })
    }));
});