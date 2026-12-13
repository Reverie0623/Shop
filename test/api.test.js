const assert = require("node:assert/strict");
const http = require("node:http");
const test = require("node:test");
const { createRequestHandler, parseCatalog } = require("../server");

const products = [
  {
    id: "FIELD-02",
    name: "Type 01 Mechanical Keyboard",
    price: 11900,
    stock: 12,
    category: "Desk",
    description: "A thoughtful desk upgrade.",
    image: "/assets/keyboard.jpg",
    photographer: "Jay Zhang",
    photoUrl: "https://unsplash.com/photos/white-green-and-blue-computer-keyboard-ZByWaPXD2fU",
    imagePosition: 50,
  },
];

test("catalog parser preserves COBOL prices, inventory, and photo credits", () => {
  const [product] = parseCatalog([
    "P|FIELD-01|Studio Wireless Headphones|1099900|8|Audio|All-day comfort.|/assets/headphones.jpg|Luke Peterson|https://unsplash.com/photos/black-wireless-headphones-on-white-table-lUMj2Zv5HUE|56",
  ]);
  assert.equal(product.price, 1099900);
  assert.equal(product.stock, 8);
  assert.equal(product.image, "/assets/headphones.jpg");
  assert.equal(product.photographer, "Luke Peterson");
  assert.equal(product.imagePosition, 56);
});

async function withServer(handler, callback) {
  const server = http.createServer(handler);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  try {
    await callback(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
}

test("products API serves the catalog returned by COBOL", async () => {
  await withServer(createRequestHandler(products), async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/products`);
    assert.equal(response.status, 200);
    assert.deepEqual((await response.json()).products, products);
  });
});

test("image API serves the local product photography", async () => {
  await withServer(createRequestHandler(products), async (baseUrl) => {
    const response = await fetch(`${baseUrl}/assets/headphones.jpg`);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("content-type"), "image/jpeg");
    const imageBytes = new Uint8Array(await response.arrayBuffer());
    assert.deepEqual([...imageBytes.slice(0, 3)], [0xff, 0xd8, 0xff]);
  });
});

test("checkout API forwards item IDs and quantities to COBOL and returns its totals", async () => {
  let receivedInput;
  const orderRunner = async (input) => {
    receivedInput = input;
    return [
      "LINE|FIELD-02|002|0011900|000023800",
      "TOTAL|000023800|000001964|000025764",
    ];
  };

  await withServer(createRequestHandler(products, orderRunner), async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/checkout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: [{ sku: "FIELD-02", quantity: 2 }] }),
    });
    const result = await response.json();
    assert.equal(response.status, 200);
    assert.equal(receivedInput, "O\n01\nFIELD-02 002\n");
    assert.deepEqual(result.items, [{
      sku: "FIELD-02",
      name: "Type 01 Mechanical Keyboard",
      quantity: 2,
      unitPriceCents: 11900,
      subtotalCents: 23800,
    }]);
    assert.equal(result.subtotalCents, 23800);
    assert.equal(result.taxCents, 1964);
    assert.equal(result.totalCents, 25764);
  });
});

test("checkout API returns COBOL business-validation errors as unprocessable orders", async () => {
  const orderRunner = async () => {
    throw Object.assign(new Error("That quantity is more than we have in stock."), { businessError: true });
  };
  await withServer(createRequestHandler(products, orderRunner), async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/checkout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: [{ sku: "FIELD-02", quantity: 99 }] }),
    });
    assert.equal(response.status, 422);
    assert.deepEqual(await response.json(), { error: "That quantity is more than we have in stock." });
  });
});
