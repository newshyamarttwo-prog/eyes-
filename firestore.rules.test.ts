import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rules = fs.readFileSync('firestore.rules', 'utf8');

test('firestore.rules contains default-deny net and quiz_users collections', () => {
  assert.match(rules, /allow read, write: if false;/);
  assert.match(rules, /match \/quiz_users\/\{userId\}/);
  assert.match(rules, /match \/sessions\/\{sessionId\}/);
});

test('firestore.rules enforces email_verified, strict key allowlists, and server timestamps', () => {
  assert.match(rules, /request\.auth\.token\.email_verified == true/);
  assert.match(rules, /isValidQuizUserProfile/);
  assert.match(rules, /isValidQuizSession/);
  assert.match(rules, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rules, /incoming\(\)\.updatedAt == request\.time/);
  assert.match(rules, /affectedKeys\(\)\.hasOnly/);
});

test('firestore.rules locks sessions update and verifies parent profile existence', () => {
  assert.match(rules, /allow update: if false;/);
  assert.match(rules, /exists\(\/databases\/\$\(database\)\/documents\/quiz_users\/\$\(userId\)\)/);
  assert.match(rules, /resource\.data\.userId == request\.auth\.uid/);
});
