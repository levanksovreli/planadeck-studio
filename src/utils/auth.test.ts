import test from 'node:test';
import assert from 'node:assert/strict';
import { PRIVACY_VERSION, TERMS_VERSION } from '../types/auth';
import { createAdaptiveAuthStorage } from '../lib/supabase';
import {
  REMEMBERED_EMAIL_STORAGE_KEY,
  StorageLike,
  combineFullName,
  deriveLocalPasswordVerifier,
  getUserInitials,
  persistRememberedEmail,
  readRememberedEmail,
  suggestWorkspaceName,
  validateLoginInput,
  validateNewPassword,
  validatePasswordResetEmail,
  validateSignUpInput,
} from './auth';

test('suggestWorkspaceName, combineFullName, and getUserInitials format names cleanly', () => {
  assert.equal(combineFullName('  Alex ', ' Rivera  '), 'Alex Rivera');
  assert.equal(combineFullName('Alex', ''), 'Alex');
  assert.equal(suggestWorkspaceName('Alex Rivera'), "Alex's Studio");
  assert.equal(suggestWorkspaceName('Chris Lee'), "Chris' Studio");
  assert.equal(suggestWorkspaceName('   '), '');

  assert.equal(getUserInitials('Alex Rivera'), 'AR');
  assert.equal(getUserInitials('Maya'), 'MA');
  assert.equal(getUserInitials(''), 'U');
});

test('validateSignUpInput validates Individual account fields properly', () => {
  const emptyResult = validateSignUpInput({
    accountType: 'individual',
    firstName: '   ',
    lastName: '',
    workspaceName: '',
    companySize: '',
    role: '',
    email: 'invalid-email',
    password: '123',
    acceptedLegal: false,
  });
  assert.equal(emptyResult.valid, false);
  assert.ok(emptyResult.errors.firstName);
  assert.ok(emptyResult.errors.lastName);
  assert.ok(emptyResult.errors.workspaceName);
  assert.ok(emptyResult.errors.email);
  assert.ok(emptyResult.errors.password);
  assert.ok(emptyResult.errors.acceptedLegal);
  assert.equal(emptyResult.errors.companySize, undefined);
  assert.equal(emptyResult.errors.role, undefined);

  const missingConsent = validateSignUpInput({
    accountType: 'individual',
    firstName: 'Alex',
    lastName: 'Rivera',
    workspaceName: "Alex's Studio",
    companySize: '',
    role: '',
    email: 'alex@gmail.com',
    password: 'password123',
    acceptedLegal: false,
  });
  assert.equal(missingConsent.valid, false);
  assert.ok(missingConsent.errors.acceptedLegal);

  const whitespacePassword = validateSignUpInput({
    accountType: 'individual',
    firstName: 'Alex',
    lastName: 'Rivera',
    workspaceName: "Alex's Studio",
    companySize: '',
    role: '',
    email: 'alex@gmail.com',
    password: '      ',
    acceptedLegal: true,
  });
  assert.equal(whitespacePassword.valid, false);
  assert.ok(whitespacePassword.errors.password);

  const validIndividual = validateSignUpInput({
    accountType: 'individual',
    firstName: 'Alex',
    lastName: 'Rivera',
    workspaceName: "Alex's Studio",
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
    firstName: 'Jordan',
    lastName: 'Kim',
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
    firstName: 'Jordan',
    lastName: 'Kim',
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

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
    removeItem: (key: string) => {
      map.delete(key);
    },
  };
}

test('persistRememberedEmail and readRememberedEmail store normalized email or clear on uncheck', () => {
  const storage = createMemoryStorage();

  assert.equal(readRememberedEmail(storage), '');

  persistRememberedEmail('  Alex.Rivera@Example.com ', true, storage);
  assert.equal(readRememberedEmail(storage), 'alex.rivera@example.com');
  assert.equal(
    storage.getItem(REMEMBERED_EMAIL_STORAGE_KEY),
    'alex.rivera@example.com'
  );

  persistRememberedEmail('alex.rivera@example.com', false, storage);
  assert.equal(readRememberedEmail(storage), '');
  assert.equal(storage.getItem(REMEMBERED_EMAIL_STORAGE_KEY), null);
});

test('createAdaptiveAuthStorage routes tokens to localStorage vs sessionStorage based on session scope', () => {
  const localStore = createMemoryStorage();
  const sessionStore = createMemoryStorage();
  const adaptive = createAdaptiveAuthStorage(localStore, sessionStore);

  // Persistent mode (default): writes to localStorage
  adaptive.setItem('sb-test-auth-token', 'token-persistent');
  assert.equal(localStore.getItem('sb-test-auth-token'), 'token-persistent');
  assert.equal(sessionStore.getItem('sb-test-auth-token'), null);
  assert.equal(adaptive.getItem('sb-test-auth-token'), 'token-persistent');

  // Session-scoped mode (Remember me unchecked): writes only to sessionStorage
  sessionStore.setItem('planadeck_session_scope', 'session');
  adaptive.setItem('sb-test-auth-token', 'token-session');
  assert.equal(sessionStore.getItem('sb-test-auth-token'), 'token-session');
  assert.equal(localStore.getItem('sb-test-auth-token'), null);
  assert.equal(adaptive.getItem('sb-test-auth-token'), 'token-session');

  // Removing clears both stores
  adaptive.removeItem('sb-test-auth-token');
  assert.equal(localStore.getItem('sb-test-auth-token'), null);
  assert.equal(sessionStore.getItem('sb-test-auth-token'), null);
});
