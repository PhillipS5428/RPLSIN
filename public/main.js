const grid = document.querySelector('#product-grid');
const status = document.querySelector('#catalog-status');
const retry = document.querySelector('#retry-products');
const count = document.querySelector('#product-count');
const dialog = document.querySelector('#product-dialog');
const sizeFilter = document.querySelector('#filter-size');
const categoryFilter = document.querySelector('#filter-category');
const sortProducts = document.querySelector('#sort-products');
const isShop = Boolean(sizeFilter);
let nextPage = 1;
const products = [];
let currency = 'USD';

document.querySelector('#year').textContent = new Date().getFullYear();

function priceFor(variants) {
    const prices = availableVariants({ variants })
        .filter((variant) => Number.isInteger(variant.price) && variant.price >= 0)
        .map((variant) => variant.price);
    if (!prices.length) return 'Unavailable';
    const price = new Intl.NumberFormat('en', { style: 'currency', currency }).format(Math.min(...prices) / 100);
    return prices.some((value) => value !== prices[0]) ? `From ${price}` : price;
}

function makeImage(product) {
    const image = (product.images || []).find((item) => item.is_default && item.src)
        || (product.images || []).find((item) => item.src);
    const wrapper = document.createElement('div');
    let url;
    try {
        url = image && new URL(image.src);
    } catch {
        url = null;
    }
    if (url && url.protocol === 'https:') {
        const img = document.createElement('img');
        img.src = url.href;
        img.alt = product.title;
        img.loading = 'lazy';
        wrapper.append(img);
    } else {
        const placeholder = document.createElement('span');
        placeholder.textContent = 'IMAGE COMING SOON';
        wrapper.append(placeholder);
    }
    return wrapper;
}

function showProduct(product) {
    document.querySelector('#dialog-title').textContent = product.title;
    document.querySelector('#dialog-price').textContent = priceFor(product.variants);
    const description = new DOMParser().parseFromString(product.description, 'text/html');
    description.querySelectorAll('script, style').forEach((element) => element.remove());
    document.querySelector('#dialog-description').textContent = description.body.textContent.trim();
    const image = makeImage(product);
    document.querySelector('#dialog-image').replaceChildren(...image.childNodes);
    const variants = document.querySelector('#dialog-variants');
    variants.replaceChildren();
    const available = availableVariants(product);
    for (const variant of available) {
        const item = document.createElement('li');
        item.textContent = `${variant.title} — ${priceFor([variant])}`;
        variants.append(item);
    }
    if (!available.length) {
        const item = document.createElement('li');
        item.textContent = 'No options currently available.';
        variants.append(item);
    }
    dialog.showModal();
}

function addProduct(product) {
    const card = document.createElement('article');
    card.className = 'product-card';
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', `View details for ${product.title}`);
    const image = makeImage(product);
    image.className = 'product-image';
    const info = document.createElement('div');
    info.className = 'product-info';
    const title = document.createElement('span');
    title.textContent = product.title;
    const price = document.createElement('span');
    price.className = 'product-price';
    price.textContent = priceFor(product.variants);
    info.append(title, price);
    const meta = document.createElement('p');
    meta.className = 'product-meta';
    meta.textContent = 'VIEW DETAILS ↗';
    button.append(image, info, meta);
    button.addEventListener('click', () => showProduct(product));
    card.append(button);
    grid.append(card);
}

function renderShop() {
    const selected = selectProducts(products, {
        size: sizeFilter.value,
        category: categoryFilter.value,
        sort: sortProducts.value
    });
    grid.replaceChildren();
    selected.forEach(addProduct);
    count.textContent = `${selected.length} ${selected.length === 1 ? 'PIECE' : 'PIECES'}`;
    status.textContent = selected.length ? '' : (products.length
        ? 'No pieces match these filters. Try another selection.'
        : 'The collection is coming soon. Check back later.');
}

function finishShop() {
    const sizes = [...new Set(products.flatMap((product) =>
        availableVariants(product).map((variant) => variant.size).filter(Boolean)
    ))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    for (const size of sizes) {
        const option = document.createElement('option');
        option.value = size;
        option.textContent = size;
        sizeFilter.append(option);
    }
    [sizeFilter, categoryFilter, sortProducts].forEach((control) => { control.disabled = false; });
    renderShop();
}

async function loadProducts() {
    retry.hidden = true;
    retry.disabled = true;
    status.textContent = 'Loading the collection...';
    try {
        let hasMore;
        do {
            const response = await fetch(`/api/products?page=${nextPage}`);
            if (!response.ok) throw new Error('Products request failed');
            const data = await response.json();
            currency = data.currency;
            products.push(...data.products);
            nextPage += 1;
            hasMore = data.hasMore;
            if (!isShop) {
                const featured = data.products.find((product) => availableVariants(product).length);
                if (featured) {
                    addProduct(featured);
                    status.textContent = '';
                    return;
                }
            }
        } while (hasMore);
        if (isShop) finishShop();
        else status.textContent = 'The collection is coming soon. Check back later.';
    } catch (error) {
        console.error('Could not load products:', error);
        status.textContent = 'The collection could not be loaded. Please try again.';
        retry.hidden = false;
    } finally {
        retry.disabled = false;
    }
}

if (retry) retry.addEventListener('click', loadProducts);
if (isShop) [sizeFilter, categoryFilter, sortProducts].forEach((control) => control.addEventListener('change', renderShop));
if (dialog) document.querySelector('.close-dialog')?.addEventListener('click', () => dialog.close());
document.querySelector('#open-account')?.addEventListener('click', () => document.querySelector('#account-dialog').showModal());
document.querySelector('#open-cart')?.addEventListener('click', () => document.querySelector('#cart-dialog').showModal());
if (grid) loadProducts();
