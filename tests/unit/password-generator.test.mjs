import test from "node:test";
import assert from "node:assert/strict";
import { generateSecurePassword } from "../../src/shared/utils/password-generator.ts";

test("generateSecurePassword produces 16+ char high-entropy password with all character classes", () => {
  const pwd1 = generateSecurePassword(16);
  const pwd2 = generateSecurePassword(16);
  assert.equal(pwd1.length, 16);
  assert.notEqual(pwd1, pwd2);
  assert.match(pwd1, /[A-Z]/, "Must contain uppercase letter");
  assert.match(pwd1, /[a-z]/, "Must contain lowercase letter");
  assert.match(pwd1, /[0-9]/, "Must contain digit");
  assert.match(pwd1, /[!@#$%^&*\-_=+]/, "Must contain symbol");
});
