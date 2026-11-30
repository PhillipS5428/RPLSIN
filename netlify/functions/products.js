const json = (statusCode, body, headers = {}) => ({
    statusCode,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers },
    body: JSON.stringify(body)
});

exports.handler = async (event) => {
    if (event.httpMethod !== 'GET') {
        return json(405, { error: 'Method not allowed.' }, { Allow: 'GET' });
    }

    const pageValue = event.queryStringParameters?.page || '1';
    if (!/^[1-9]\d{0,3}$/.test(pageValue)) {
        return json(400, { error: 'Invalid page.' });
    }

    const token = process.env.PRINTIFY_API_TOKEN;
    const shopId = process.env.PRINTIFY_SHOP_ID;
    const currency = process.env.STORE_CURRENCY || 'USD';
    if (!token || !shopId || !/^\d+$/.test(shopId) || !/^[A-Z]{3}$/.test(currency)) {
        console.error('Printify catalog configuration is missing or invalid.');
        return json(503, { error: 'The collection is not configured yet.' });
    }

    try {
        const url = `https://api.printify.com/v1/shops/${shopId}/products.json?limit=50&page=${pageValue}`;
        const response = await fetch(url, {
            headers: { Authorization: `Bearer ${token}`, 'User-Agent': 'RPLSIN storefront', Accept: 'application/json' },
            signal: AbortSignal.timeout(10000)
        });
        if (!response.ok) {
            console.error(`Printify products request failed with status ${response.status}.`);
            return json(502, { error: 'The collection is temporarily unavailable.' });
        }

        const data = await response.json();
        if (!Array.isArray(data.data) || !Number.isInteger(data.last_page) || data.last_page < 1) {
            throw new Error('Invalid Printify products response.');
        }
        const products = data.data.filter((product) => product.visible === true).map((product) => {
            const sizeOption = (product.options || []).find((option) => option.type === 'size');
            const sizeValues = new Map((sizeOption?.values || []).map(({ id, title }) => [id, title]));
            const categories = [...new Set((product.tags || []).map((tag) => {
                if (typeof tag !== 'string') return null;
                const normalized = tag.trim().toLowerCase().replace(/['’\s-]/g, '');
                if (['men', 'mens', 'male'].includes(normalized)) return 'men';
                if (['women', 'womens', 'female'].includes(normalized)) return 'women';
                if (normalized === 'unisex') return 'unisex';
                return null;
            }).filter(Boolean))];
            return {
                id: product.id,
                title: product.title,
                description: product.description || '',
                categories,
                images: (product.images || []).map(({ src, is_default }) => ({ src, is_default })),
                variants: (product.variants || [])
                    .filter((variant) => variant.is_enabled === true)
                    .map(({ title, price, is_available, options }) => ({
                        title, price, is_available,
                        size: (options || []).map((id) => sizeValues.get(id)).find((value) => typeof value === 'string') || null
                    }))
            };
        });
        return json(200, {
            products,
            currency,
            hasMore: Number(pageValue) < data.last_page
        }, { 'Cache-Control': 'public, max-age=60' });
    } catch (error) {
        console.error('Unable to retrieve Printify products:', error.message);
        return json(502, { error: 'The collection is temporarily unavailable.' });
    }
};
