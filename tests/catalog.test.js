const test = require('node:test');
const assert = require('node:assert/strict');
const { selectProducts } = require('../public/catalog');

const products = [
    { title: 'Tee', categories: ['men'], variants: [{ size: 'S', price: 3000, is_available: true }, { size: 'L', price: 2000, is_available: false }] },
    { title: 'Hoodie', categories: ['unisex'], variants: [{ size: 'L', price: 4500, is_available: true }, { size: 'S', price: 4000, is_available: true }] },
    { title: 'Top', categories: ['women'], variants: [{ size: 'S', price: 2500, is_available: true }] },
    { title: 'Other', categories: [], variants: [] }
];
const select = (options = {}) => selectProducts(products, { size: '', category: '', sort: 'featured', ...options }).map((product) => product.title);

test('filters by available size and category, including unisex pieces', () => {
    assert.deepEqual(select({ size: 'L' }), ['Hoodie']);
    assert.deepEqual(select({ category: 'men', size: 'S' }), ['Tee', 'Hoodie']);
    assert.deepEqual(select({ category: 'women', size: 'S' }), ['Hoodie', 'Top']);
    assert.deepEqual(select({ category: 'women', size: 'L' }), ['Hoodie']);
});

test('sorts by lowest available price and puts unavailable items last', () => {
    assert.deepEqual(select({ sort: 'price-low' }), ['Top', 'Tee', 'Hoodie', 'Other']);
    assert.deepEqual(select({ sort: 'price-high' }), ['Hoodie', 'Tee', 'Top', 'Other']);
    assert.deepEqual(select({ sort: 'name' }), ['Hoodie', 'Other', 'Tee', 'Top']);
    assert.deepEqual(select(), ['Tee', 'Hoodie', 'Top', 'Other']);
});
