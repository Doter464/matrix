// @ts-check
// Minimal browser stand-in for `node:test`, mapped in by the import map in tests/index.html.
// Supports the subset the suite uses: test(name, fn) with sync or async fn.

/** @type {{ name: string, fn: () => unknown, file: string }[]} */
const registry = [];
let currentFile = '';

/** @param {string} file */
export function setCurrentFile(file) {
  currentFile = file;
}

/**
 * @param {string} name
 * @param {() => unknown} fn
 */
export function test(name, fn) {
  registry.push({ name, fn, file: currentFile });
}

/** @returns {Promise<{ passed: number, failed: number, failures: { name: string, message: string }[] }>} */
export async function run() {
  const failures = [];
  let passed = 0;
  for (const { name, fn, file } of registry) {
    try {
      await fn();
      passed += 1;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      failures.push({ name: `${file} › ${name}`, message });
    }
  }
  return { passed, failed: failures.length, failures };
}
