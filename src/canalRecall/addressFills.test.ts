import test from 'node:test';
import assert from 'node:assert/strict';
import { addressFill, addressKey, boardName, placeFront, receiptNames, tradeReceipt, type AddressPlace } from './addressFills.ts';

const place = (o: Partial<AddressPlace>): AddressPlace => ({ name: 'Meester Schoenmaker', lat: 52.3715, lng: 4.8700, address: 'De Clercqstraat 58', labels: ['Business and Professional Services > Shoe Repair Service'], refreshed: '2026-10-02', ...o });
const index = (...ps: AddressPlace[]) => new Map([[addressKey(ps[0].address)!, ps]]);
const at: [number, number] = [4.8701, 52.3715], units = [{ street: 'De Clercqstraat', nr: 58 }], none = () => false;

test('a kind without a template keeps its name on the generic front', () => {
  const f = addressFill(at, units, index(place({})), 'famGoods', none);
  assert.equal(f?.template, 'famGoods');
  assert.equal(f?.word, 'MEESTER');
});
test('a kind with a near template takes it', () => {
  assert.equal(placeFront(place({ name: 'Fabus', labels: ['Dining and Drinking > Bar > Wine Bar'] }), 'famHoreca')?.template, 'cocktailBar');
  assert.equal(placeFront(place({ name: 'Suffren', labels: ['Dining and Drinking > Dessert Shop > Pastry Shop'] }), 'famGoods')?.template, 'bakery');
});
test('old listings, upstairs addresses, far points, firms and shops already lettered nearby are left out', () => {
  const out = (o: Partial<AddressPlace>, lettered = none) => addressFill(at, units, index(place(o)), 'famGoods', lettered);
  assert.equal(out({ refreshed: '2024-03-01' }), null);
  assert.equal(out({ address: 'De Clercqstraat 58 II' }), null);
  assert.equal(out({ lng: 4.88 }), null);
  assert.equal(out({ labels: ['Business and Professional Services > Architecture Firm'] }), null);
  assert.equal(out({}, () => true), null);
});
test('one street, two spellings', () => {
  assert.equal(addressKey('1e van Swindenstraat 379'), addressKey('Eerste Van Swindenstraat 379'));
});
test('the listing that gave a front its trade also gives its name, by address or with a second source', () => {
  const byAddress = tradeReceipt('famGoods -> boutique (-; overture fashion_and_apparel_store "Iittala" at Van Baerlestraat 76 (address))')!;
  assert.deepEqual(byAddress, { name: 'Iittala', address: 'Van Baerlestraat 76', distanceM: null });
  const near = tradeReceipt('famGoods -> toko (-; overture indonesian_restaurant "Warung Marlon" 4.1 m)')!;
  assert.equal(near.distanceM, 4.1);
  assert.equal(tradeReceipt('famGoods -> hardware (IGD; osm shop=glaziery)'), null, 'a row that has its name already');
  assert.equal(receiptNames(byAddress, false, false), true);
  assert.equal(receiptNames(byAddress, true, true), false, 'reported closed');
  assert.equal(receiptNames({ ...byAddress, address: 'Van Baerlestraat 76-2' }, false, false), false, 'upstairs');
  assert.equal(receiptNames(near, false, false), false);
  assert.equal(receiptNames(near, true, false), true);
});
test('a board letters the business, not its legal form, and no half words', () => {
  assert.equal(boardName('V.O.F. Van der Linde'), 'VAN DER LINDE');
  assert.equal(boardName('Waterpijpwinkel'), 'WATERPIJPWINKEL');
  assert.equal(boardName('Yum Yum Thai'), 'YUM YUM THAI');
});
