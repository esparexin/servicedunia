import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import {
  API_ENDPOINTS, publishStoreSchema, storeReferenceType, storeSectionSchema, storefrontTemplates, templateKeys,
} from '@servicedunia/contracts';
import app from '../src/app.js';
import Admin from '../src/models/admin.model.js';
import Setting from '../src/models/setting.model.js';
import QuoteProduct from '../src/models/quoteProduct.model.js';
import QuoteCategory from '../src/models/quoteCategory.model.js';
import DeviceBrand from '../src/models/deviceBrand.model.js';
import Storefront from '../src/models/storefront.model.js';

const image = { public_id: 'servicedunia/hero/test', secure_url: '/logo.webp', alt: 'Test asset', width: 600, height: 350, order: 0 };
const tile = { heading: 'Test heading', subtitle: '', description: '', actions: [], x: 50, y: 50, align: 'left', fit: 'contain' };
const draft = { template: 'cards', theme: 'surface', page: 'discovery', order: 5, visible: true, tiles: [tile], references: [] };

test('Storefront rejects unapproved styling, broken CTA references, duplicate references and invalid visibility', () => {
  for (const change of [
    { template: 'custom' }, { css: 'body {}' }, { theme: 'red' }, { ends: new Date(0).toISOString() },
    { tiles: [{ ...tile, heading: '<script>' }] }, { template: 'minimal' },
    { tiles: [{ ...tile, actions: [{ label: 'Open', target: 'products', style: 'solid' }] }] },
    { tiles: [{ ...tile, actions: [{ label: 'Open', target: 'catalogue', style: 'solid', href: '//external' }] }] },
    { template: 'premium', references: [] }, { template: 'specs', references: Array(2).fill('a'.repeat(24)) },
    { tiles: [{ ...tile, desktop: { ...image, width: 1 } }] },
  ]) assert.equal(publishStoreSchema.safeParse({ ...draft, ...change }).success, false);
});

test('Storefront API enforces roles, projects all presets and isolates drafts from published sections', async t => {
  const uri = process.env.MONGODB_TEST_URI;
  if (!uri) return t.skip('Requires MONGODB_TEST_URI');
  process.env.JWT_SECRET ||= randomUUID();
  process.env.NODE_ENV = 'test';
  await mongoose.connect(uri, { dbName: 'storefront_test_' + randomUUID() });
  const server = app.listen(0, '127.0.0.1');
  t.after(async () => {
    server.close();
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
  await new Promise(resolve => server.once('listening', resolve));
  const base = 'http://127.0.0.1:' + server.address().port + '/api';
  const path = API_ENDPOINTS.ADMIN.STOREFRONT;
  const read = () => call('GET', API_ENDPOINTS.PUBLIC.STOREFRONT + '?page=discovery');
  async function call(method, url, token, body, status = 200) {
    const res = await fetch(base + url, {
      method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) },
      body: JSON.stringify(body),
    });
    const result = await res.json();
    assert.equal(res.status, status, method + ' ' + url + ' ' + result.message);
    return result.data;
  }
  async function login(role) {
    const credentials = { email: role + '@test.local', password: randomUUID() };
    await Admin.create({ ...credentials, role: role === 'SUPER_ADMIN' ? role : 'ADMIN',
      appRoles: role === 'SUPER_ADMIN' ? [] : [{ app: 'quote', role }] });
    return (await call('POST', '/admin/login', null, credentials)).token;
  }
  const owner = await login('SUPER_ADMIN');
  const editor = await login('QUOTE_EDITOR');
  await call('GET', path, await login('QUOTE_OPERATOR'), undefined, 403);
  await call('GET', path, null, undefined, 401);
  const category = await QuoteCategory.create({ name: 'Category', slug: 'category', status: 'PUBLISHED' });
  const brand = await DeviceBrand.create({ name: 'Brand', slug: 'brand', publicStatus: 'PUBLISHED', deviceTypes: ['LAPTOP'] });
  const product = await QuoteProduct.create({
    name: 'Product', slug: 'product', categoryIds: [category.id], status: 'PUBLISHED', brandId: brand.id,
  });
  await Setting.create({ heroGallery: [image] });
  const ids = { products: product.id, categories: category.id, brands: brand.id };
  const options = await call('GET', path + '/options', editor);
  assert.equal(options.images[0].public_id, image.public_id);
  assert.equal(options.brands[0].id, brand.id);
  assert.equal(templateKeys.length, 16);
  for (const template of templateKeys) {
    const kind = storeReferenceType(template);
    const input = { ...draft, template, references: kind ? [ids[kind]] : [],
      tiles: [{ ...tile, desktop: image, actions: [{ label: 'View', target: 'products', id: product.id, style: 'outline' }] }] };
    assert.ok(storefrontTemplates[template]);
    const data = storeSectionSchema.parse(await call('POST', path + '/preview', editor, publishStoreSchema.parse(input)));
    assert.equal(data.tiles[0].actions[0].href, '/quote/product');
    if (kind) assert.equal(data[kind][0].id, ids[kind]);
    assert.ok(!JSON.stringify(data).includes('mrpPaise'));
  }
  await DeviceBrand.updateOne({ _id: brand.id }, { publicStatus: 'ARCHIVED' });
  await call('POST', path + '/preview', editor, { ...draft, template: 'brands', references: [brand.id] }, 400);
  await call('POST', path, editor, { version: 0, draft: { ...draft, tiles: [{ ...tile, desktop: { ...image, secure_url: '//external' } }] } }, 400);
  const original = await call('POST', path, editor, { draft, version: 0 });
  const { id, version } = original;
  assert.deepEqual(await read(), []);
  const publish = { id, version, status: 'PUBLISHED' };
  await call('PATCH', path, editor, publish, 403);
  const live = await call('PATCH', path, owner, publish);
  assert.equal((await read())[0].tiles[0].heading, tile.heading);
  await call('POST', path, editor, { id, version, draft }, 409);
  const edit = await call('POST', path, editor, { id, version: live.version, draft: { ...draft, tiles: [{ ...tile, heading: '' }] } });
  await call('PATCH', path, owner, { ...publish, version: edit.version }, 400);
  assert.equal((await read())[0].tiles[0].heading, tile.heading);
  await Storefront.updateOne({ _id: id }, { $set: { 'live.ends': new Date(0).toISOString() } });
  assert.deepEqual(await read(), []);
  await call('PATCH', path, owner, { id, version: edit.version, status: 'ARCHIVED' });
  assert.deepEqual(await read(), []);
  assert.equal((await call('GET', '/admin/publication-audit?entityType=STOREFRONT', owner)).items.length, 2);
});
