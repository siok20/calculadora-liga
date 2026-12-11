import { test } from "node:test";
import assert from "node:assert/strict";

// Confirma que `node --test` encuentra los archivos de tests/web/.
// Si este test deja de aparecer en la salida, el runner no está viendo los tests.
test("el runner encuentra los tests", () => {
  assert.equal(1 + 1, 2);
});
