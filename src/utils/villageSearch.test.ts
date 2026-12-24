import test from 'node:test';
import assert from 'node:assert/strict';
import { filterVillages } from './villageSearch';
import type { VillageRecord } from '../types/app';

const village = (id: string, en: string, gu: string): VillageRecord => ({
  id,
  name: { en, gu, hi: en },
  type: 'village',
  pincode: null,
  verificationStatus: 'needs_review',
});
const LIST = [village('a', 'Kotha Ranjit', 'કોઠા રણજીત'), village('b', 'Ranjitnagar', 'રણજીતનગર'), village('c', 'Vav', 'વાવ')];

test('village filter matches English and Gujarati, prefix matches first', () => {
  assert.deepEqual(filterVillages(LIST, 'ranjit').map((v) => v.id), ['b', 'a']);
  assert.deepEqual(filterVillages(LIST, 'RANJIT NAGAR').map((v) => v.id), ['b']);
  assert.deepEqual(filterVillages(LIST, 'રણજીત').map((v) => v.id), ['b', 'a']);
});

test('village filter returns nothing for unknown names and honours the limit', () => {
  assert.equal(filterVillages(LIST, 'zzz').length, 0);
  assert.equal(filterVillages(LIST, '', 2).length, 2);
  assert.equal(filterVillages([], 'vav').length, 0);
});
