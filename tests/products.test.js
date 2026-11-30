const test = require('node:test');
const assert = require('node:assert/strict');
const { handler } = require('../netlify/functions/products');

const originalFetch = global.fetch;
const originalEnv = { ...process.env };
const event = (page) => ({ httpMethod: 'GET', queryStringParameters: page ? { page } : null });

test.afterEach(() => {
    global.fetch = originalFetch;
    process.env = { ...originalEnv };
});

function configure() {
    process.env.PRINTIFY_API_TOKEN = 'test-secret';
    process.env.PRINTIFY_SHOP_ID = '123';
    process.env.STORE_CURRENCY = 'USD';
}

test('returns only public product information and tracks pagination', async () => {
    configure();
    global.fetch = async (url, options) => {
        assert.equal(url, 'https://api.printify.com/v1/shops/123/products.json?limit=50&page=2');
        assert.equal(options.headers.Authorization, 'Bearer test-secret');
        return {
            ok: true,
            json: async () => ({
                last_page: 3,
                data: [
                    { id: 'public', title: 'Tee', visible: true, description: 'Hello', user_id: 42, tags: ['Women', 'unisex', 'private-tag'], options: [{ type: 'size', values: [{ id: 1, title: 'S' }, { id: 2, title: 'L' }] }], images: [{ src: 'https://images.printify.com/a.png', is_default: true }], variants: [
                        { title: 'Small', price: 2500, is_enabled: true, is_available: true, cost: 800, options: [1] },
                        { title: 'Large', price: 3000, is_enabled: false, options: [2] }
                    ] },
                    { id: 'hidden', visible: false, variants: [] }
                ]
            })
        };
    };
    const result = await handler(event('2'));
    assert.equal(result.statusCode, 200);
    assert.deepEqual(JSON.parse(result.body), {
        currency: 'USD',
        hasMore: true,
        products: [{
            id: 'public', title: 'Tee', description: 'Hello', categories: ['women', 'unisex'],
            images: [{ src: 'https://images.printify.com/a.png', is_default: true }],
            variants: [{ title: 'Small', price: 2500, is_available: true, size: 'S' }]
        }]
    });
    assert.doesNotMatch(result.body, /test-secret|cost|user_id|hidden|private-tag/);
});

test('rejects invalid requests and missing configuration before calling Printify', async () => {
    delete process.env.PRINTIFY_API_TOKEN;
    delete process.env.PRINTIFY_SHOP_ID;
    global.fetch = () => assert.fail('should not call Printify');
    assert.equal((await handler({ httpMethod: 'POST' })).statusCode, 405);
    assert.equal((await handler(event('0'))).statusCode, 400);
    assert.equal((await handler(event('1&other=2'))).statusCode, 400);
    assert.equal((await handler(event())).statusCode, 503);
});

test('reports upstream failures without exposing credentials or upstream response', async () => {
    configure();
    global.fetch = async () => ({ ok: false, status: 401 });
    const result = await handler(event());
    assert.equal(result.statusCode, 502);
    assert.doesNotMatch(result.body, /test-secret|401/);
});

test('handles empty final pages and malformed upstream responses', async () => {
    configure();
    global.fetch = async () => ({ ok: true, json: async () => ({ data: [], last_page: 1 }) });
    const result = await handler(event());
    assert.deepEqual(JSON.parse(result.body), { products: [], currency: 'USD', hasMore: false });
    global.fetch = async () => ({ ok: true, json: async () => ({ data: null }) });
    assert.equal((await handler(event())).statusCode, 502);
});
