import assert from 'node:assert/strict';
import test from 'node:test';
import { buildCategoryUpdateInput } from '../src/lib/category-edit.ts';

const source = { id: 'category-1', isActive: false, imagePublicId: 'old/asset' };
const values = {
  name: '  Plastic  ',
  pricePerKg: '2.5',
  description: '  Bottles and packaging  ',
  isActive: false,
};
const oldImage = {
  publicId: 'old/asset',
  url: 'https://res.cloudinary.com/demo/image/upload/old/asset.png',
};

test('an untouched edit never sends isActive or image fields', () => {
  const input = buildCategoryUpdateInput(values, source, oldImage);

  assert.equal('isActive' in input, false);
  assert.equal('image' in input, false);
  assert.equal('imagePublicId' in input, false);
  assert.equal(input.name, 'Plastic');
  assert.equal(input.pricePerKg, 2.5);
  assert.equal(input.description, 'Bottles and packaging');
});

test('an explicit toggle is the only way isActive is sent', () => {
  const activated = buildCategoryUpdateInput({ ...values, isActive: true }, source, undefined);
  const deactivated = buildCategoryUpdateInput(
    { ...values, isActive: false },
    { ...source, isActive: true },
    undefined,
  );

  assert.equal(activated.isActive, true);
  assert.equal(deactivated.isActive, false);
});

test('replacing the image preserves isActive and includes the new asset', () => {
  const input = buildCategoryUpdateInput(values, source, {
    publicId: 'new/asset',
    url: 'https://res.cloudinary.com/demo/image/upload/new/asset.png',
  });

  assert.equal('isActive' in input, false);
  assert.equal(input.imagePublicId, 'new/asset');
  assert.equal(input.image, 'https://res.cloudinary.com/demo/image/upload/new/asset.png');
});

test('a removed image is not sent, so it cannot clear the stored image', () => {
  const input = buildCategoryUpdateInput(values, source, null);

  assert.equal('image' in input, false);
  assert.equal('imagePublicId' in input, false);
});
