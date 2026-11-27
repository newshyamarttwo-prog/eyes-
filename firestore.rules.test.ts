import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rulesContent = fs.readFileSync('firestore.rules', 'utf8');

test('firestore.rules enforces rules_version 2 and default deny catch-all', () => {
  assert.match(rulesContent, /rules_version\s*=\s*'2';/);
  assert.match(rulesContent, /match \/\{document=\*\*\} \{\s*allow read, write: if false;\s*\}/);
});

test('firestore.rules blocks user listing and enforces email_verified', () => {
  assert.match(rulesContent, /allow list:\s*if false;/);
  assert.match(rulesContent, /request\.auth\.token\.email_verified\s*==\s*true/);
});

test('firestore.rules enforces isValidId, action-based updates, and query ownership', () => {
  assert.match(rulesContent, /function isValidId\(id\)/);
  assert.match(rulesContent, /affectedKeys\(\)\.hasOnly\(/);
  assert.match(rulesContent, /resource\.data\.userId\s*==\s*request\.auth\.uid/);
  assert.match(rulesContent, /incoming\(\)\.createdAt\s*==\s*request\.time/);
});
