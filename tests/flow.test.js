// The whole way: the page, the real script, the PDF and the sheet together.
const { test, before, after } = require("node:test"),
  assert = require("node:assert");
const { start, stop, open, day } = require("./browser");
before(start);
after(stop);
const saved = (f) => f.page.locator("#done").waitFor({ state: "visible" });

test("an adult, then the next customer finds a clean form", async () => {
  const f = await open();
  await f.page.fill("[name=appointment_date]", day());
  await f.fill({ yes: ["q4", "q10"], email: "" });
  await f.submit();
  await saved(f);
  const text = f.g.pdfs[0].doc.lines.join("\n");
  for (const s of [
    "Name John Smith ",
    "Phone (586) 555-1234 ",
    "Price 150 ",
    "Balance 100 ",
    "Do you have a heart condition or eye disease? Y",
    "Are you HIV positive? N",
    "X [signature]",
  ])
    assert.ok(text.includes(s), s);
  assert.equal(
    (text.match(/\? [YN]$/gm) || []).length,
    18,
    "all 17 questions and the contact one",
  );
  const row = f.g.rows[1];
  assert.equal(row[1], "John Smith");
  assert.equal(row[11], "100");
  assert.equal(
    row[13],
    "Do you have a heart condition or eye disease?; Do you have allergies or reactions to latex, pigments, dyes, or metals?",
  );
  for (const k of [
    "name",
    "phone",
    "price",
    "balance",
    "dob",
    "age",
    "address",
  ])
    assert.equal(await f.value(k), "", k);
  assert.equal(await f.value("sign_date"), day());
  await f.page.waitForTimeout(400);
  assert.equal(
    await f.page.locator(".msg").count(),
    0,
    "no errors for the next customer",
  );
  assert.equal(await f.status(), "");
  assert.equal(await f.page.locator("#idpreview").isVisible(), false);
  assert.equal(
    await f.page.evaluate(() => sessionStorage.petra_draft),
    undefined,
  );

  await f.fill({ name: "Jane Doe" });
  await f.page.locator("#submitBtn").dblclick();
  await saved(f);
  assert.equal(f.g.pdfs.length, 2, "a double tap saves once");
  assert.equal(f.g.rows[2][1], "Jane Doe");
  assert.deepEqual([f.errors, f.dialogs], [[], []]);
  await f.close();
});

test("the case in the video: gma.com is stopped until it is fixed", async () => {
  const f = await open();
  await f.fill({ email: "john.smith@gma.com" });
  for (let i = 0; i < 3; i++) {
    await f.submit();
    assert.equal(
      await f.message("email"),
      '"gma.com" is not right. Did you mean gmail.com?',
    );
    assert.equal(await f.red("email"), true);
    assert.equal(f.posts.length, 0);
  }
  await f.type("email", "john.smith@gmai.com");
  assert.equal(
    await f.red("email"),
    true,
    "another mistake is still a mistake",
  );
  await f.page.locator("#msg_email button").tap();
  await f.submit();
  await saved(f);
  assert.equal(f.g.rows[1][3], "john.smith@gmail.com");
  await f.close();
});

test("a minor with a guardian", async () => {
  const f = await open();
  await f.fill({ dob: day(16) });
  await f.submit();
  for (const [k, m] of Object.entries({
    guardian_name: "Enter the parent or guardian's first and last name",
    guardian_id: "Take a photo of the parent or guardian ID",
    birth_cert: "Take a photo of the birth certificate",
    sig2: "Parent or guardian signature is missing",
  }))
    assert.equal(await f.message(k), m);
  assert.equal(f.posts.length, 0);
  await f.fill({ dob: day(16), guardian_name: "mary o’brien" });
  await f.submit();
  await saved(f);
  const doc = f.g.pdfs[0].doc;
  assert.ok(doc.lines.join("\n").includes("Guardian name Mary O'Brien "));
  assert.equal(doc.images.length, 5);
  await f.close();
});

test("a minor corrected to an adult sends nothing about the guardian", async () => {
  const f = await open();
  await f.fill({ dob: day(16), guardian_name: "Mary Smith" });
  await f.page.fill("#dob", day(30));
  await f.submit();
  await saved(f);
  assert.equal(f.posts[0].guardian_id, undefined);
  assert.equal(f.posts[0].guardian_signature, undefined);
  assert.equal(f.g.pdfs[0].doc.images.length, 2);
  await f.close();
});

test("no connection keeps everything, and a lost answer does not save twice", async () => {
  const f = await open();
  await f.fill();
  f.mode = "offline";
  await f.submit();
  assert.match(await f.status(), /^NOT saved \(no connection\)/);
  assert.equal(await f.value("name"), "John Smith");
  f.mode = "answer lost";
  await f.submit();
  f.mode = "ok";
  await f.submit();
  await saved(f);
  assert.equal(f.g.pdfs.length, 1);
  assert.equal(f.g.rows.length, 2);
  await f.close();
});

test("strange answers from Google", async () => {
  const f = await open();
  await f.fill();
  f.mode = "reply";
  f.reply = "<html>error</html>";
  await f.submit();
  assert.match(
    await f.status(),
    /^NOT saved \(Google did not answer correctly\)/,
  );
  f.reply = { ok: false, error: "PDF service is down" };
  await f.submit();
  assert.match(await f.status(), /^NOT saved \(PDF service is down\)/);
  assert.equal(await f.page.locator("#submitBtn").isDisabled(), false);
  await f.close();
});

test("what the script refuses stays red until that answer changes", async () => {
  const f = await open();
  await f.fill();
  f.mode = "reply";
  for (const k of ["phone", "artist", "q3"]) {
    f.reply = { ok: false, field: k, error: "Refused " + k };
    await f.submit();
    assert.equal(await f.message(k), "Refused " + k);
    await f.type("service", "Rose " + k + " tattoo");
    assert.equal(
      await f.message(k),
      "Refused " + k,
      "still there after another field changed",
    );
    if (k === "q3") await f.page.locator("[name=q3][value=Y]").tap();
    else await f.type(k, k === "phone" ? "5865559999" : "Bob");
    assert.equal(await f.message(k), "");
  }
  f.mode = "ok";
  await f.submit();
  await saved(f);
  await f.close();
});

test("a reload keeps the answers and marks the mistakes again", async () => {
  const f = await open();
  await f.fill({ email: "jo@gma.com" });
  await f.page.reload();
  assert.equal(await f.value("name"), "John Smith");
  assert.equal(await f.value("balance"), "100");
  assert.equal(
    await f.message("email"),
    '"gma.com" is not right. Did you mean gmail.com?',
  );
  assert.equal(await f.page.locator(".msg").count(), 1, "only the mistake");
  assert.match(
    await f.page.textContent("#note"),
    /photos and signatures must be done again/,
  );
  await f.close();
});

test("the lock", async () => {
  const f = await open({ code: "" }),
    { page } = f;
  assert.equal(await page.locator("#f").isVisible(), false);
  await page.fill("#code_in", "wrong");
  await page.locator("#code_btn").tap();
  await page.waitForFunction(() =>
    /Wrong code/.test(document.getElementById("lock_msg").textContent),
  );
  await page.fill("#code_in", "test-code");
  await page.keyboard.press("Enter");
  await page.locator("#f").waitFor({ state: "visible" });
  await f.close();

  const h = await open();
  await h.fill();
  h.g.props.DEVICE_CODE = "a new code";
  await h.page.locator("#submitBtn").tap();
  await h.page.locator("#lock").waitFor({ state: "visible" });
  assert.equal(h.g.pdfs.length, 0);
  await h.close();
});

test("a retry after midnight is still the same form", async () => {
  const f = await open();
  await f.page.clock.install({ time: new Date() });
  await f.fill();
  f.mode = "answer lost";
  await f.submit();
  await f.page.clock.setFixedTime(new Date(Date.now() + 864e5));
  f.g.now = new Date(Date.now() + 864e5);
  f.mode = "ok";
  await f.submit();
  assert.notEqual(f.posts[0].sign_date, f.posts[1].sign_date);
  assert.equal(f.g.pdfs.length, 1);
  await f.close();
});

test("a page that did not load completely stays closed", async () => {
  for (const block of ["rules.js", "config.js"]) {
    const f = await open({ block });
    assert.match(
      await f.page.textContent("body"),
      /did not load completely/,
      block,
    );
    await f.close();
  }
});
