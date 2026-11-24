const grid = document.querySelector('#product-grid');
const status = document.querySelector('#catalog-status');
const loadMore = document.querySelector('#load-more');
const count = document.querySelector('#product-count');
const dialog = document.querySelector('#product-dialog');
let nextPage = 1;
let productCount = 0;
let currency = 'USD';

document.querySelector('#year').textContent = new Date().getFullYear();

function priceFor(variants) {
    const prices = variants
        .filter((variant) => variant.is_available !== false && Number.isInteger(variant.price) && variant.price >= 0)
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
    const available = product.variants.filter((variant) => variant.is_available !== false);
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

async function loadProducts() {
    loadMore.disabled = true;
    status.textContent = 'Loading the collection...';
    try {
        const response = await fetch(`/api/products?page=${nextPage}`);
        if (!response.ok) throw new Error('Products request failed');
        const data = await response.json();
        currency = data.currency;
        data.products.forEach(addProduct);
        productCount += data.products.length;
        nextPage += 1;
        count.textContent = `${productCount} ${productCount === 1 ? 'PIECE' : 'PIECES'}${data.hasMore ? ' + MORE' : ''}`;
        status.textContent = productCount ? '' : (data.hasMore ? 'No pieces on this page. Explore more below.' : 'The collection is coming soon. Check back later.');
        loadMore.hidden = !data.hasMore;
        loadMore.firstChild.textContent = 'SHOW MORE ';
    } catch (error) {
        console.error('Could not load products:', error);
        status.textContent = 'The collection could not be loaded. Please try again.';
        loadMore.hidden = false;
        loadMore.firstChild.textContent = 'TRY AGAIN ';
    } finally {
        loadMore.disabled = false;
    }
}

loadMore.addEventListener('click', loadProducts);
document.querySelector('.close-dialog').addEventListener('click', () => dialog.close());
document.querySelector('#open-account').addEventListener('click', () => document.querySelector('#account-dialog').showModal());
document.querySelector('#open-cart').addEventListener('click', () => document.querySelector('#cart-dialog').showModal());
loadProducts();
