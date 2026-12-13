const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { spawn, spawnSync } = require("node:child_process");
const { randomUUID } = require("node:crypto");

const ROOT = __dirname;
const COBOL_SOURCE = path.join(ROOT, "src", "store.cob");
const COBOL_BINARY = path.join(ROOT, ".build", "northstar-store");
const PORT = Number(process.env.PORT || 3000);
const MAX_BODY_BYTES = 16 * 1024;
const MAX_ORDER_LINES = 20;

function compileCobol() {
  fs.mkdirSync(path.dirname(COBOL_BINARY), { recursive: true });
  const result = spawnSync("cobc", ["-x", "-free", "-o", COBOL_BINARY, COBOL_SOURCE], { encoding: "utf8" });
  if (result.error) {
    throw new Error(`Could not run the COBOL compiler (cobc). Install GnuCOBOL and try again. ${result.error.message}`);
  }
  if (result.status !== 0) {
    throw new Error(`COBOL compilation failed:\n${result.stderr || result.stdout}`);
  }
}

function runCobol(input) {
  return new Promise((resolve, reject) => {
    const process = spawn(COBOL_BINARY, [], { stdio: ["pipe", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    process.stdout.setEncoding("utf8").on("data", (chunk) => { stdout += chunk; });
    process.stderr.setEncoding("utf8").on("data", (chunk) => { stderr += chunk; });
    process.on("error", reject);
    process.on("close", (code) => {
      if (code !== 0) {
        const errorLine = stdout.split(/\r?\n/).find((line) => line.startsWith("ERROR|"));
        reject(Object.assign(new Error(errorLine ? errorLine.slice(6) : (stderr.trim() || "COBOL order processing failed.")), {
          businessError: Boolean(errorLine),
        }));
        return;
      }
      resolve(stdout.trim().split(/\r?\n/).filter(Boolean));
    });
    process.stdin.end(input);
  });
}

function parseCatalog(lines) {
  return lines.map((line) => {
    const [record, id, name, price, stock, category, description, image, photographer, photoUrl, imagePosition] = line.split("|");
    if (record !== "P" || !id || !name || !/^\d+$/.test(price) || !/^\d+$/.test(stock)
      || !/^\/assets\/[a-z-]+\.jpg$/.test(image) || !/^https:\/\/unsplash\.com\/photos\//.test(photoUrl)
      || !/^\d{1,2}$/.test(imagePosition)) {
      throw new Error(`COBOL returned an invalid product record: ${line}`);
    }
    return {
      id,
      name,
      price: Number(price),
      stock: Number(stock),
      category,
      description,
      image,
      photographer,
      photoUrl,
      imagePosition: Number(imagePosition),
    };
  });
}

async function readJson(request) {
  let body = "";
  for await (const chunk of request) {
    body += chunk;
    if (Buffer.byteLength(body) > MAX_BODY_BYTES) {
      throw Object.assign(new Error("That order is a little too large to process."), { status: 413 });
    }
  }
  try {
    return JSON.parse(body);
  } catch {
    throw Object.assign(new Error("Please send a valid order."), { status: 400 });
  }
}

function json(response, status, data) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  response.end(JSON.stringify(data));
}

function createRequestHandler(products, orderRunner = runCobol) {
  const publicFiles = {
    "/": ["index.html", "text/html; charset=utf-8"],
    "/index.html": ["index.html", "text/html; charset=utf-8"],
    "/styles.css": ["styles.css", "text/css; charset=utf-8"],
    "/app.js": ["app.js", "text/javascript; charset=utf-8"],
    "/assets/headphones.jpg": ["assets/headphones.jpg", "image/jpeg"],
    "/assets/hero-headphones.jpg": ["assets/hero-headphones.jpg", "image/jpeg"],
    "/assets/keyboard.jpg": ["assets/keyboard.jpg", "image/jpeg"],
    "/assets/charger.jpg": ["assets/charger.jpg", "image/jpeg"],
    "/assets/speaker.jpg": ["assets/speaker.jpg", "image/jpeg"],
    "/assets/camera.jpg": ["assets/camera.jpg", "image/jpeg"],
    "/assets/dock.jpg": ["assets/dock.jpg", "image/jpeg"],
    "/assets/earbuds.jpg": ["assets/earbuds.jpg", "image/jpeg"],
    "/assets/over-ear-headphones.jpg": ["assets/over-ear-headphones.jpg", "image/jpeg"],
    "/assets/portable-speaker.jpg": ["assets/portable-speaker.jpg", "image/jpeg"],
    "/assets/desk-lamp.jpg": ["assets/desk-lamp.jpg", "image/jpeg"],
    "/assets/wireless-mouse.jpg": ["assets/wireless-mouse.jpg", "image/jpeg"],
    "/assets/portable-ssd.jpg": ["assets/portable-ssd.jpg", "image/jpeg"],
    "/assets/mechanical-keyboard.jpg": ["assets/mechanical-keyboard.jpg", "image/jpeg"],
    "/assets/gan-charger.jpg": ["assets/gan-charger.jpg", "image/jpeg"],
    "/assets/power-bank.jpg": ["assets/power-bank.jpg", "image/jpeg"],
    "/assets/usb-c-cable.jpg": ["assets/usb-c-cable.jpg", "image/jpeg"],
    "/assets/pocket-camera.jpg": ["assets/pocket-camera.jpg", "image/jpeg"],
    "/assets/camera-lens.jpg": ["assets/camera-lens.jpg", "image/jpeg"],
    "/assets/travel-tripod.jpg": ["assets/travel-tripod.jpg", "image/jpeg"],
  };
  const productsById = new Map(products.map((product) => [product.id, product]));

  return async (request, response) => {
    const url = new URL(request.url, "http://localhost");
    if (request.method === "GET" && url.pathname === "/api/products") {
      json(response, 200, { products });
      return;
    }

    if (request.method === "POST" && url.pathname === "/api/checkout") {
      try {
        const body = await readJson(request);
        if (!body || !Array.isArray(body.items) || body.items.length === 0) {
          json(response, 400, { error: "Add at least one thing to your bag first." });
          return;
        }
        if (body.items.length > MAX_ORDER_LINES) {
          json(response, 400, { error: `An order can contain up to ${MAX_ORDER_LINES} different products.` });
          return;
        }

        const rows = body.items.map((item) => {
          const sku = typeof item?.sku === "string" && /^[A-Z0-9-]{1,12}$/.test(item.sku)
            ? item.sku
            : "UNKNOWN";
          const quantity = Number.isSafeInteger(item?.quantity) && item.quantity >= 0 && item.quantity <= 999
            ? String(item.quantity).padStart(3, "0")
            : "XXX";
          return `${sku} ${quantity}`;
        });
        const lines = await orderRunner(`O\n${String(rows.length).padStart(2, "0")}\n${rows.join("\n")}\n`);
        const resultItems = [];
        let totals;
        for (const line of lines) {
          const [record, id, quantity, unitPrice, lineSubtotal, subtotalCents, taxCents, totalCents] = line.split("|");
          if (record === "LINE") {
            const product = productsById.get(id);
            if (!product) throw new Error(`COBOL returned an unknown product: ${id}`);
            resultItems.push({
              sku: id,
              name: product.name,
              quantity: Number(quantity),
              unitPriceCents: Number(unitPrice),
              subtotalCents: Number(lineSubtotal),
            });
          } else if (record === "TOTAL") {
            totals = { subtotalCents: Number(id), taxCents: Number(quantity), totalCents: Number(unitPrice) };
          } else {
            throw new Error(`COBOL returned an invalid checkout result: ${line}`);
          }
        }
        if (!totals || resultItems.length !== rows.length) throw new Error("COBOL returned an incomplete checkout result.");
        json(response, 200, { orderId: randomUUID().slice(0, 8).toUpperCase(), items: resultItems, ...totals });
      } catch (error) {
        if (error.businessError) {
          json(response, 422, { error: error.message });
          return;
        }
        if (error.status) {
          json(response, error.status, { error: error.message });
          return;
        }
        console.error("Order processing failed:", error);
        json(response, 500, { error: "We couldn't process that order just now. Please try again." });
      }
      return;
    }

    if (request.method === "GET" && publicFiles[url.pathname]) {
      const [filename, contentType] = publicFiles[url.pathname];
      try {
        const content = await fs.promises.readFile(path.join(ROOT, filename));
        response.writeHead(200, {
          "Content-Type": contentType,
          "X-Content-Type-Options": "nosniff",
        });
        response.end(content);
      } catch (error) {
        console.error(`Could not serve ${filename}:`, error);
        json(response, 500, { error: "The store page could not be loaded." });
      }
      return;
    }

    json(response, 404, { error: "That page isn't here." });
  };
}

async function startServer() {
  compileCobol();
  const catalogLines = await runCobol("L\n");
  const products = parseCatalog(catalogLines);
  if (products.length === 0) throw new Error("The COBOL catalog is empty.");
  const server = http.createServer(createRequestHandler(products));
  server.listen(PORT, "0.0.0.0", () => {
    console.log(`TechShopniRevs is ready at http://localhost:${PORT}`);
  });
  return server;
}

if (require.main === module) {
  startServer().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

module.exports = { createRequestHandler, parseCatalog, runCobol };
