const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");

const source = path.join(__dirname, "..", "src", "store.cob");
const compiler = spawnSync("cobc", ["--version"], { encoding: "utf8" });
const hasCompiler = !compiler.error && compiler.status === 0;

test("COBOL catalog and checkout calculations", { skip: !hasCompiler }, async (suite) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "northstar-cobol-"));
  const executable = path.join(directory, "store");
  try {
    const compile = spawnSync("cobc", ["-x", "-free", "-o", executable, source], { encoding: "utf8" });
    assert.equal(compile.status, 0, compile.stderr || "COBOL compilation failed");
    const run = (input) => spawnSync(executable, [], { input, encoding: "utf8" });

    await suite.test("catalog is supplied by the COBOL program", () => {
      const result = run("L\n");
      assert.equal(result.status, 0, result.stderr);
      assert.equal(result.stdout.trim().split(/\r?\n/).length, 19);
      assert.match(result.stdout, /^P\|FIELD-01\|Studio Wireless Headphones\|1099900\|8\|/m);
      assert.match(result.stdout, /^P\|FIELD-08\|Studio Wireless Headphones\|1099900\|7\|Audio\|/m);
      assert.match(result.stdout, /^P\|FIELD-19\|Travel Tripod\|634500\|7\|Photo\|/m);
    });

    await suite.test("all catalog products use their COBOL-listed prices at checkout", () => {
      const catalog = run("L\n");
      assert.equal(catalog.status, 0, catalog.stderr);
      const products = catalog.stdout.trim().split(/\r?\n/).map((line) => {
        const [, sku, , price] = line.split("|");
        return { sku, price: Number(price) };
      });
      const orderInput = `O\n${String(products.length).padStart(2, "0")}\n${products.map(({ sku }) => `${sku} 001`).join("\n")}\n`;
      const order = run(orderInput);
      assert.equal(order.status, 0, order.stderr);
      const lines = order.stdout.trim().split(/\r?\n/).filter((line) => line.startsWith("LINE|"));
      assert.equal(lines.length, products.length);
      lines.forEach((line, index) => {
        const [, sku, , unitPrice] = line.split("|");
        assert.equal(sku, products[index].sku);
        assert.equal(Number(unitPrice), products[index].price);
      });
    });

    await suite.test("calculates line subtotals, rounded tax, and total in cents", () => {
      const result = run("O\n02\nFIELD-02 002\nFIELD-03 001\n");
      assert.equal(result.status, 0, result.stderr);
      assert.match(result.stdout, /^LINE\|FIELD-02\|002\|0762700\|001525400$/m);
      assert.match(result.stdout, /^LINE\|FIELD-03\|001\|0442200\|000442200$/m);
      assert.match(result.stdout, /^TOTAL\|001967600\|000162327\|002129927$/m);
    });

    await suite.test("rejects quantities beyond available inventory", () => {
      const result = run("O\n01\nFIELD-05 007\n");
      assert.notEqual(result.status, 0);
      assert.match(result.stdout, /^ERROR\|That quantity is more than we have in stock\.$/m);
    });

    await suite.test("rejects duplicate products and unknown product IDs", () => {
      const duplicate = run("O\n02\nFIELD-02 001\nFIELD-02 001\n");
      assert.notEqual(duplicate.status, 0);
      assert.match(duplicate.stdout, /^ERROR\|Add each product to your order only once\.$/m);

      const unknown = run("O\n01\nUNKNOWN 001\n");
      assert.notEqual(unknown.status, 0);
      assert.match(unknown.stdout, /^ERROR\|That product is not in our shop\.$/m);
    });
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});
