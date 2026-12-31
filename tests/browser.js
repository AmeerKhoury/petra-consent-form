// Opens the real page at iPad size. Sending goes to the real Code.gs with the
// stand-in Google services, never to the internet.
const { chromium, devices } = require("playwright"),
  fs = require("fs"),
  path = require("path");
const fakeGoogle = require("./fake-google");
const DOCS = path.join(__dirname, "../docs");
let browser;
exports.start = async () => (browser = await chromium.launch());
exports.stop = () => browser.close();

const pad = (n) => String(n).padStart(2, "0");
exports.day = (years = 0, days = 0) => {
  const [y, m, d] = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Detroit",
  })
    .format(new Date())
    .split("-")
    .map(Number);
  const t = new Date(Date.UTC(y - years, m - 1, d + days));
  return (
    t.getUTCFullYear() +
    "-" +
    pad(t.getUTCMonth() + 1) +
    "-" +
    pad(t.getUTCDate())
  );
};

exports.open = async ({
  device = "iPad (gen 7)",
  code = "test-code",
  block,
} = {}) => {
  const context = await browser.newContext({
    ...devices[device],
    timezoneId: "America/Detroit",
  });
  const page = await context.newPage(),
    g = fakeGoogle();
  const t = {
    page,
    g,
    posts: [],
    errors: [],
    dialogs: [],
    mode: "ok",
    reply: null,
  };
  page.on("pageerror", (e) => t.errors.push(e.message));
  page.on("dialog", (d) => {
    t.dialogs.push(d.message());
    d.accept();
  });
  await context.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.host === "form.test") {
      const name = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
      if (name === block) return route.abort();
      if (name === "config.js")
        return route.fulfill({
          contentType: "text/javascript",
          body: 'const SCRIPT_URL = "https://google.test/exec";',
        });
      return route.fulfill({
        contentType: name.endsWith(".js") ? "text/javascript" : "text/html",
        body: fs.readFileSync(path.join(DOCS, name)),
      });
    }
    if (url.host !== "google.test") return route.abort();
    const data = JSON.parse(route.request().postData());
    t.posts.push(data);
    if (t.mode === "offline") return route.abort();
    const out = t.mode === "reply" ? t.reply : g.post(data);
    if (t.mode === "answer lost") return route.abort();
    if (t.mode === "slow") await new Promise((r) => setTimeout(r, 700));
    return route.fulfill({
      headers: { "access-control-allow-origin": "*" },
      contentType: "text/plain",
      body: typeof out === "string" ? out : JSON.stringify(out),
    });
  });
  if (code)
    await page.addInitScript((c) => {
      if (!sessionStorage.opened) localStorage.setItem("petra_code", c);
      sessionStorage.opened = 1;
    }, code);
  await page.goto("https://form.test/");
  if (code && !block) await helpers(t);
  t.close = () => context.close();
  return t;
};

async function helpers(t) {
  const { page } = t;
  // made-up pictures, drawn here because no image files are kept in this repository
  const draw = (words, w = 640, h = 400) =>
    page
      .evaluate(
        ([words, w, h]) => {
          const c = document.createElement("canvas"),
            x = c.getContext("2d");
          c.width = w;
          c.height = h;
          x.fillStyle = "#dde";
          x.fillRect(0, 0, w, h);
          x.fillStyle = "#223";
          x.font = "40px Arial";
          if (words) x.fillText("TEST " + words, 20, h / 2);
          return c.toDataURL("image/png").split(",")[1];
        },
        [words, w, h],
      )
      .then((s) => Buffer.from(s, "base64"));
  t.draw = draw;
  t.value = (k) =>
    page.evaluate((k) => document.getElementById("f").elements[k].value, k);
  t.message = (k) =>
    page.evaluate((k) => {
      const p = document.getElementById("msg_" + k);
      return p ? p.firstChild.textContent : "";
    }, k);
  t.red = (k) =>
    page.evaluate((k) => {
      const e =
        document.getElementById(k) || document.getElementById("f").elements[k];
      const b = e instanceof RadioNodeList ? e[0].closest(".q") : e;
      return (
        b.classList.contains("bad") && b.getAttribute("aria-invalid") === "true"
      );
    }, k);
  t.status = () => page.textContent("#status");
  t.type = async (k, v) => {
    await page.locator(`[name=${k}]`).focus();
    await page.keyboard.press("Control+A");
    await page.keyboard.press("Delete");
    await page.keyboard.type(v);
  };
  t.leave = async () => {
    await page.evaluate(() => document.activeElement.blur());
    await page.waitForTimeout(300);
  };
  t.photo = async (k, words, buffer) => {
    await page.setInputFiles("#" + k, {
      name: "photo.png",
      mimeType: "image/png",
      buffer: buffer || (await draw(words)),
    });
    await page.waitForFunction((k) => {
      const key = { idphoto: "id", guardian_id: "gid", birth_cert: "bc" }[k];
      return shots[key] || shotErr[key];
    }, k);
  };
  t.sign = async (k, length = 150) => {
    const pad = page.locator("#" + k);
    await pad.scrollIntoViewIfNeeded();
    const b = await pad.boundingBox();
    await page.mouse.move(b.x + 40, b.y + 60);
    await page.mouse.down();
    if (length)
      await page.mouse.move(b.x + 40 + length, b.y + 90, { steps: 5 });
    await page.mouse.up();
  };
  t.submit = async () => {
    await page.locator("#submitBtn").tap();
    await page.waitForFunction(
      () =>
        getComputedStyle(document.getElementById("busy")).display === "none",
    );
  };
  t.questions = [
    "may_contact",
    ...Array.from({ length: 17 }, (_, i) => "q" + (i + 1)),
  ];
  t.fill = async (more = {}) => {
    const v = {
      artist: "sam",
      price: "150",
      deposit: "50",
      service: "Rose 2x3",
      name: "john smith",
      address: "12 Main St",
      phone: "5865551234",
      email: "john@gmail.com",
      ...more,
    };
    await page.fill("#dob", v.dob || "1990-05-06");
    for (const k of [
      "artist",
      "price",
      "service",
      "deposit",
      "name",
      "address",
      "phone",
      "email",
    ])
      await t.type(k, v[k]);
    for (const k of t.questions)
      await page
        .locator(`[name=${k}][value=${(v.yes || []).includes(k) ? "Y" : "N"}]`)
        .tap();
    await t.photo("idphoto", "customer");
    await t.sign("sig1");
    if (v.guardian_name) {
      await t.type("guardian_name", v.guardian_name);
      await t.photo("guardian_id", "guardian");
      await t.photo("birth_cert", "birth certificate");
      await t.sign("sig2");
    }
    await t.leave();
  };
}
