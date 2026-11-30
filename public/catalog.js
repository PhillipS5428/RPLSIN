function availableVariants(product) {
    return product.variants.filter((variant) => variant.is_available !== false);
}

function minimumPrice(product) {
    const prices = availableVariants(product)
        .map((variant) => variant.price)
        .filter((price) => Number.isInteger(price) && price >= 0);
    return prices.length ? Math.min(...prices) : null;
}

function selectProducts(products, { size, category, sort }) {
    const selected = products.filter((product) =>
        (!size || availableVariants(product).some((variant) => variant.size === size)) &&
        (!category || product.categories.includes(category) || product.categories.includes('unisex'))
    );
    if (sort === 'price-low' || sort === 'price-high') {
        selected.sort((a, b) => {
            const aPrice = minimumPrice(a);
            const bPrice = minimumPrice(b);
            if (aPrice === null) return bPrice === null ? 0 : 1;
            if (bPrice === null) return -1;
            return sort === 'price-low' ? aPrice - bPrice : bPrice - aPrice;
        });
    } else if (sort === 'name') {
        selected.sort((a, b) => a.title.localeCompare(b.title));
    }
    return selected;
}

if (typeof module !== 'undefined') module.exports = { availableVariants, minimumPrice, selectProducts };
