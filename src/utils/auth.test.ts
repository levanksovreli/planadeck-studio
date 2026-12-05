import test from 'node:test';
import assert from 'node:assert/strict';
import { PRIVACY_VERSION, TERMS_VERSION } from '../types/auth';
import {
  deriveLocalPasswordVerifier,
  getUserInitials,
  suggestWorkspaceName,
  validateLoginInput,
  validateNewPassword,
  validatePasswordResetEmail,
  validateSignUpInput,
} from './auth';

test('suggestWorkspaceName and getUserInitials format names cleanly', () => {
  assert.equal(suggestWorkspaceName('Alex Rivera'), "Alex's Workspace");
  assert.equal(suggestWorkspaceName('Chris Lee'), "Chris' Workspace");
  assert.equal(suggestWorkspaceName('   '), '');

  assert.equal(getUserInitials('Alex Rivera'), 'AR');
  assert.equal(getUserInitials('Maya'), 'MA');
  assert.equal(getUserInitials(''), 'U');
});

test('validateSignUpInput validates Individual account fields properly', () => {
  const emptyResult = validateSignUpInput({
    accountType: 'individual',
    fullName: '',
    workspaceName: '',
    companySize: '',
    role: '',
    email: 'invalid-email',
    password: '123',
    acceptedLegal: false,
  });
  assert.equal(emptyResult.valid, false);
  assert.ok(emptyResult.errors.fullName);
  assert.ok(emptyResult.errors.workspaceName);
  assert.ok(emptyResult.errors.email);
  assert.ok(emptyResult.errors.password);
  assert.ok(emptyResult.errors.acceptedLegal);
  assert.equal(emptyResult.errors.companySize, undefined);
  assert.equal(emptyResult.errors.role, undefined);

  const missingConsent = validateSignUpInput({
    accountType: 'individual',
    fullName: 'Alex Rivera',
    workspaceName: "Alex's Workspace",
    companySize: '',
    role: '',
    email: 'alex@gmail.com',
    password: 'password123',
    acceptedLegal: false,
  });
  assert.equal(missingConsent.valid, false);
  assert.ok(missingConsent.errors.acceptedLegal);

  const validIndividual = validateSignUpInput({
    accountType: 'individual',
    fullName: 'Alex Rivera',
    workspaceName: "Alex's Workspace",
    companySize: '',
    role: '',
    email: 'alex@gmail.com',
    password: 'password123',
    acceptedLegal: true,
  });
  assert.equal(validIndividual.valid, true);
  assert.deepEqual(validIndividual.errors, {});
});

test('validateSignUpInput requires Company Size and Role for Company accounts', () => {
  const missingCompanyFields = validateSignUpInput({
    accountType: 'company',
    fullName: 'Jordan Kim',
    workspaceName: 'Northstar Labs',
    companySize: '',
    role: '',
    email: 'jordan@northstar.io',
    password: 'password123',
    acceptedLegal: true,
  });
  assert.equal(missingCompanyFields.valid, false);
  assert.ok(missingCompanyFields.errors.companySize);
  assert.ok(missingCompanyFields.errors.role);

  const validCompany = validateSignUpInput({
    accountType: 'company',
    fullName: 'Jordan Kim',
    workspaceName: 'Northstar Labs',
    companySize: '11–50',
    role: 'Product Manager',
    email: 'jordan@northstar.io',
    password: 'password123',
    acceptedLegal: true,
  });
  assert.equal(validCompany.valid, true);
});

test('legal document versions are defined for consent persistence', () => {
  assert.ok(TERMS_VERSION.length > 0);
  assert.ok(PRIVACY_VERSION.length > 0);
});

test('validateLoginInput and password verifier behave deterministically', () => {
  const bad = validateLoginInput({ email: '', password: '' });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.email);
  assert.ok(bad.errors.password);

  const good = validateLoginInput({
    email: 'Alex@Example.com',
    password: 'secret',
  });
  assert.equal(good.valid, true);

  const v1 = deriveLocalPasswordVerifier('Alex@Example.com', 'secret123');
  const v2 = deriveLocalPasswordVerifier('alex@example.com', 'secret123');
  const v3 = deriveLocalPasswordVerifier('alex@example.com', 'different');
  assert.equal(v1, v2);
  assert.notEqual(v1, v3);
});

test('validatePasswordResetEmail and validateNewPassword enforce rules', () => {
  assert.equal(validatePasswordResetEmail('').valid, false);
  assert.equal(validatePasswordResetEmail('not-an-email').valid, false);
  assert.equal(validatePasswordResetEmail('alex@example.com').valid, true);

  const tooShort = validateNewPassword('12345', '12345');
  assert.equal(tooShort.valid, false);
  assert.ok(tooShort.errors.password);

  const mismatch = validateNewPassword('password123', 'password456');
  assert.equal(mismatch.valid, false);
  assert.ok(mismatch.errors.confirmPassword);

  const valid = validateNewPassword('password123', 'password123');
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.errors, {});
});
