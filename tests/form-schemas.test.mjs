import assert from 'node:assert/strict';
import test from 'node:test';
import {
  categoryFormSchema,
  createOperatorFormSchema,
  createRecyclingFormSchema,
  isValidOptionalPhoneInput,
  parsePaymentReturnParams,
  paymentReturnParamsSchema,
  signInSchema,
  signUpSchema,
} from '../src/lib/form-schemas.ts';
import { isValidOptionalPhone } from '../src/lib/phone.ts';

const requestId = '64b7f0c2a1b2c3d4e5f60718';

test('form phone validation agrees with the canonical phone helper', () => {
  for (const value of [
    '',
    '   ',
    '01700000000',
    '8801700000000',
    '+8801700000000',
    '+880 170 000 0000',
    '+14155550123',
    '12345',
    'abc',
  ]) {
    assert.equal(
      isValidOptionalPhoneInput(value),
      isValidOptionalPhone(value),
      `disagreement for ${JSON.stringify(value)}`,
    );
  }
});

test('sign-up requires a name, a valid email, a valid phone and 8+ character password', () => {
  const base = { name: 'A', email: 'a@b.co', phone: '01700000000', password: '12345678' };
  assert.equal(signUpSchema.safeParse(base).success, true);
  assert.equal(signUpSchema.safeParse({ ...base, name: '' }).success, false);
  assert.equal(signUpSchema.safeParse({ ...base, email: 'not-an-email' }).success, false);
  assert.equal(signUpSchema.safeParse({ ...base, password: 'short' }).success, false);
  assert.equal(signUpSchema.safeParse({ ...base, phone: '' }).success, false);
  assert.equal(signUpSchema.safeParse({ name: 'A', email: 'a@b.co', password: '12345678' }).success, false);
});

test('sign-in requires both credentials without counting password length', () => {
  assert.equal(signInSchema.safeParse({ email: 'a@b.co', password: 'x' }).success, true);
  assert.equal(signInSchema.safeParse({ email: '', password: 'x' }).success, false);
  assert.equal(signInSchema.safeParse({ email: 'a@b.co', password: '' }).success, false);
  for (const email of ['plainaddress', 'a@b', '@b.co', '   ']) {
    assert.equal(signInSchema.safeParse({ email, password: 'x' }).success, false);
  }
});

test('category form mirrors the server price range and required name', () => {
  const base = { name: 'Plastic', pricePerKg: '12.5', description: '', acceptedExamples: '', isActive: true };
  assert.equal(categoryFormSchema.safeParse(base).success, true);
  assert.equal(categoryFormSchema.safeParse({ ...base, pricePerKg: '0' }).success, true);
  assert.equal(categoryFormSchema.safeParse({ ...base, pricePerKg: '-1' }).success, false);
  assert.equal(categoryFormSchema.safeParse({ ...base, pricePerKg: 'abc' }).success, false);
  assert.equal(categoryFormSchema.safeParse({ ...base, pricePerKg: '1000001' }).success, false);
  assert.equal(categoryFormSchema.safeParse({ ...base, name: '   ' }).success, false);
});

test('operator create requires identity fields, edit does not', () => {
  const base = {
    name: '',
    email: '',
    password: '',
    phone: '01700000000',
    serviceAreaId: '',
    recyclingCenterId: '',
    isActive: true,
  };

  assert.equal(createOperatorFormSchema('edit').safeParse(base).success, true);
  assert.equal(createOperatorFormSchema('create').safeParse(base).success, false);
  assert.equal(
    createOperatorFormSchema('create').safeParse({
      ...base,
      name: 'Operator One',
      email: 'operator@ecotrash.example',
      password: '12345678',
    }).success,
    true,
  );
});

test('operator phone accepts 01XXXXXXXXX and rejects malformed numbers', () => {
  const values = {
    name: 'Operator One',
    email: 'operator@ecotrash.example',
    password: '12345678',
    serviceAreaId: '',
    recyclingCenterId: '',
    isActive: true,
  };
  const schema = createOperatorFormSchema('create');

  assert.equal(schema.safeParse({ ...values, phone: '01700000000' }).success, true);
  assert.equal(schema.safeParse({ ...values, phone: '' }).success, false);
  for (const phone of ['0123', '0170000000', '017000000000', 'abc']) {
    assert.equal(schema.safeParse({ ...values, phone }).success, false, phone);
  }
});

function recyclingRow(overrides = {}) {
  return {
    categoryId: requestId,
    actualWeightKg: '10',
    recyclableWeightKg: '6',
    nonRecyclableWeightKg: '4',
    recyclingCenterId: '',
    processingNotes: '',
    processingStatus: 'PROCESSED',
    ...overrides,
  };
}

const recyclingItems = [{ categoryId: requestId, categoryName: 'Plastic' }];

test('recycling split must equal the actual weight per material', () => {
  const schema = createRecyclingFormSchema(recyclingItems);

  assert.equal(
    schema.safeParse({ recyclingCenterId: '', items: [recyclingRow()] }).success,
    true,
  );
  assert.equal(
    schema.safeParse({
      recyclingCenterId: '',
      items: [recyclingRow({ nonRecyclableWeightKg: '9' })],
    }).success,
    false,
  );
});

test('recycling rejects missing rows, foreign categories and negative weights', () => {
  const schema = createRecyclingFormSchema(recyclingItems);

  assert.equal(schema.safeParse({ recyclingCenterId: '', items: [] }).success, false);
  assert.equal(
    schema.safeParse({
      recyclingCenterId: '',
      items: [recyclingRow({ categoryId: '64b7f0c2a1b2c3d4e5f60719' })],
    }).success,
    false,
  );
  assert.equal(
    schema.safeParse({
      recyclingCenterId: '',
      items: [recyclingRow({ recyclableWeightKg: '-1', nonRecyclableWeightKg: '11' })],
    }).success,
    false,
  );
});

test('payment return params drop malformed ids and unknown outcomes', () => {
  const parsed = parsePaymentReturnParams((key) =>
    key === 'paymentId'
      ? 'not-an-id'
      : key === 'requestId'
        ? requestId
        : key === 'outcome'
          ? 'success'
          : key === 'reason'
            ? 'x'.repeat(400)
            : null,
  );

  assert.equal(parsed.paymentId, undefined);
  assert.equal(parsed.requestId, requestId);
  assert.equal(parsed.outcome, 'success');
  assert.equal(parsed.reason, undefined);
});

test('payment return params default an unknown outcome', () => {
  const parsed = paymentReturnParamsSchema.parse({ outcome: 'weird' });
  assert.equal(parsed.outcome, 'unknown');
});

test('payment return params drop unsafe paths and oversized gateway text', () => {
  const parsed = parsePaymentReturnParams((key) => {
    switch (key) {
      case 'requestId':
        return 'javascript:alert(1)';
      case 'paymentId':
        return '//api/v1/assistant/chat';
      case 'tranId':
        return 'T'.repeat(65);
      case 'reason':
        return 'r'.repeat(301);
      case 'outcome':
        return 'success<script>';
      default:
        return null;
    }
  });

  assert.equal(parsed.requestId, undefined);
  assert.equal(parsed.paymentId, undefined);
  assert.equal(parsed.tranId, undefined);
  assert.equal(parsed.reason, undefined);
  assert.equal(parsed.outcome, 'unknown');
});
