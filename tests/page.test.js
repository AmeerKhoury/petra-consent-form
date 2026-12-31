// The page, field by field. For every wrong answer: the exact message appears, it stays
// after Submit, after a second Submit and after other fields change, nothing is sent,
// and it goes away only when the answer is right.
const { test, before, after } = require("node:test"),
  assert = require("node:assert");
const { start, stop, open, day } = require("./browser"),
  cases = require("./cases");
before(start);
after(stop);

// the typing filter takes some signs away while typing, so these arrive already clean
const GOOD = {
  name: "John Smith",
  artist: "Sam",
  price: "150",
  deposit: "50",
  service: "Rose tattoo",
  address: "12 Main St",
  phone: "5865551234",
  email: "jo@gmail.com",
  guardian_name: "Mary Smith",
};
const part = (list, n) =>
  Array.from({ length: Math.ceil(list.length / n) }, (_, i) =>
    list.slice(i * n, i * n + n),
  );

test(
  "wrong answers stay wrong until they are fixed",
  { concurrency: 4 },
  async (t) => {
    await Promise.all(
      Object.keys(cases).flatMap((k) =>
        part(cases[k].bad, 12).map((bad, i) =>
          t.test(`${k} ${i + 1}`, async () => {
            const f = await open();
            await f.fill(
              k === "guardian_name"
                ? { dob: day(16), guardian_name: "Mary Smith" }
                : k === "deposit"
                  ? { price: "99999.99" }
                  : {},
            );
            for (const [v, msg, fix] of bad) {
              const at = `${k} "${v.slice(0, 30)}"`,
                wrong = async (when) => {
                  assert.equal(await f.message(k), msg, at + when);
                  assert.equal(await f.red(k), true, at + when + ", red");
                };
              await f.page.locator(`[name=${k}]`).fill(v);
              await f.leave();
              await wrong(" after leaving");
              await f.submit();
              await wrong(" after Submit");
              assert.match(await f.status(), /^NOT sent yet\. /, at);
              assert.equal(
                await f.page.evaluate(() => document.activeElement.name),
                k,
                at + " gets the focus",
              );
              await f.page
                .locator(k === "service" ? "[name=artist]" : "[name=service]")
                .fill(k === "service" ? "Bob" : "Rose tattoo " + v.length);
              await wrong(" after another field changed");
              await f.submit();
              await wrong(" after a second Submit");
              assert.equal(f.posts.length, 0, at + " was sent");
              if (fix) {
                await f.page.locator("#msg_email button").tap();
                assert.equal(await f.value(k), fix);
              } else await f.page.locator(`[name=${k}]`).fill(GOOD[k]);
              assert.equal(await f.message(k), "", at + " fixed");
              assert.equal(await f.red(k), false, at + " fixed, not red");
              assert.equal(
                await f.status(),
                "All fixed. Press Submit form to send.",
                at,
              );
            }
            await f.submit();
            assert.equal(f.g.pdfs.length, 1, "the fixed form is saved");
            assert.deepEqual([f.errors, f.dialogs], [[], []]);
            await f.close();
          }),
        ),
      ),
    );
  },
);

test("right answers get their final shape", { concurrency: 4 }, async (t) => {
  await Promise.all(
    Object.keys(cases).map((k) =>
      t.test(k, async () => {
        const f = await open();
        if (k === "guardian_name") await f.page.fill("#dob", day(16));
        if (k === "deposit") await f.type("price", "99999.99");
        for (const [v, shape] of cases[k].good) {
          if (!v) continue;
          await f.type(k, v);
          await f.leave();
          assert.equal(await f.value(k), shape, `${k} "${v}"`);
          assert.equal(await f.message(k), "", `${k} "${v}"`);
        }
        assert.deepEqual(f.errors, []);
        await f.close();
      }),
    ),
  );
});

test("signs that do not belong cannot be typed, and are named", async () => {
  const f = await open();
  await f.page.fill("#dob", day(16));
  for (const [k, typed, left, hint] of [
    ["price", "1x", "1", 'Numbers only. "x" was removed'],
    ["deposit", "1-", "1", 'Numbers only. "-" was removed'],
    ["phone", "58a", "58", 'Numbers only. "a" was removed'],
    ["name", "Jo3", "Jo", 'Letters only. "3" was removed'],
    ["artist", "Sam@", "Sam", 'Letters only. "@" was removed'],
    ["guardian_name", "Ma9", "Ma", 'Letters only. "9" was removed'],
  ]) {
    await f.type(k, typed);
    assert.equal(await f.value(k), left);
    assert.equal(await f.message(k), hint);
  }
  await f.type("service", "Rose #2, 3x4");
  await f.type("address", "12-B Main #4");
  assert.equal(await f.value("service"), "Rose #2, 3x4");
  assert.equal(await f.value("address"), "12-B Main #4");
  await f.close();
});

test("typing in the middle, deleting, and pasting", async () => {
  const f = await open(),
    { page } = f;
  await f.type("phone", "5865551234");
  assert.equal(await f.value("phone"), "(586) 555-1234");
  for (let i = 0; i < 4; i++) await page.keyboard.press("Backspace");
  await page.keyboard.type("9999");
  assert.equal(await f.value("phone"), "(586) 555-9999");
  await page.locator("[name=phone]").evaluate((e) => e.setSelectionRange(2, 2));
  await page.keyboard.press("Backspace");
  await page.keyboard.type("7");
  await f.leave();
  assert.equal(await f.value("phone"), "(786) 555-9999");
  await f.type("name", "John Smith");
  await page.locator("[name=name]").evaluate((e) => e.setSelectionRange(4, 4));
  await page.keyboard.type("9ny");
  assert.equal(await f.value("name"), "Johnny Smith");
  await page.locator("[name=price]").fill("$1,150.50 cash");
  assert.equal(await f.value("price"), "1150.50");
  // keyboards that build a letter in steps are left alone until the letter is finished
  assert.deepEqual(
    await page.evaluate(() => {
      const e = document.getElementById("f").elements.name;
      e.value = "Kim3 Lee";
      e.dispatchEvent(
        new InputEvent("input", { bubbles: true, isComposing: true }),
      );
      const during = e.value;
      e.dispatchEvent(
        new CompositionEvent("compositionend", { bubbles: true }),
      );
      return [during, e.value];
    }),
    ["Kim3 Lee", "Kim Lee"],
  );
  await f.close();
});

test("a required field that is left empty is marked, optional ones are not", async () => {
  const f = await open();
  for (const k of ["name", "address", "phone"]) {
    await f.page.locator(`[name=${k}]`).focus();
    await f.leave();
    assert.notEqual(await f.message(k), "", k);
  }
  for (const k of ["artist", "price", "service", "deposit", "email"]) {
    await f.page.locator(`[name=${k}]`).focus();
    await f.leave();
    assert.equal(await f.message(k), "", k);
  }
  await f.close();
});

test("date of birth, age and the guardian's part", async () => {
  const f = await open();
  for (const [v, msg, tip, guardian] of [
    [day(0, 1), "The date of birth cannot be in the future"],
    [day(), "This is today's date. Enter the date of birth"],
    [day(0, -30), "This date makes the age less than 1 year. Check the year"],
    [day(121), "This date makes the age 121. Check the year"],
    [day(18), "", "", false],
    [day(18, 1), "", "", true],
    [day(5), "", "The age is 5. Please check that the date is right.", true],
    [
      day(105),
      "",
      "The age is 105. Please check that the date is right.",
      false,
    ],
    [day(40), "", "", false],
  ]) {
    await f.page.fill("#dob", v);
    assert.equal(await f.message("dob"), msg || tip, v);
    assert.equal(await f.red("dob"), !!msg, v);
    assert.equal((await f.value("age")) === "", !!msg, v);
    assert.equal(await f.page.locator("#guardian").isVisible(), !!guardian, v);
  }
  await f.page.fill("#dob", day(0, 1));
  await f.submit();
  await f.submit();
  assert.equal(
    await f.message("dob"),
    "The date of birth cannot be in the future",
  );
  await f.page.fill("#dob", "");
  assert.equal(await f.message("dob"), "Enter the date of birth");
  await f.page.locator("#dob").focus();
  await f.page.keyboard.type("05");
  await f.submit();
  assert.equal(
    await f.message("dob"),
    "Enter the full date: month, day and year",
  );
  await f.close();
});

test("appointment date", async () => {
  const f = await open();
  await f.fill();
  for (const [v, msg] of [
    [day(0, -1), "The appointment date is in the past"],
    [
      day(0, 500),
      "The appointment date is more than a year away. Check the year",
    ],
  ]) {
    await f.page.fill("[name=appointment_date]", v);
    await f.submit();
    await f.submit();
    assert.equal(await f.message("appointment_date"), msg);
    assert.equal(await f.red("appointment_date"), true);
    assert.equal(f.posts.length, 0);
  }
  await f.page.fill("[name=appointment_date]", day(0, 7));
  assert.equal(await f.message("appointment_date"), "");
  await f.close();
});

test("price, deposit and balance move together", async () => {
  const f = await open();
  await f.type("price", "150");
  assert.equal(await f.value("balance"), "150");
  await f.type("deposit", "50.25");
  assert.equal(await f.value("balance"), "99.75");
  await f.type("deposit", "200");
  await f.leave();
  assert.equal(
    await f.message("deposit"),
    "The deposit (200) is more than the price (150)",
  );
  assert.equal(await f.value("balance"), "");
  await f.type("price", "300");
  assert.equal(
    await f.message("deposit"),
    "",
    "a higher price fixes the deposit",
  );
  assert.equal(await f.value("balance"), "100");
  await f.type("price", "");
  await f.leave();
  assert.equal(
    await f.message("price"),
    "Enter the price too, because there is a deposit",
  );
  await f.type("deposit", "");
  assert.equal(await f.message("price"), "");
  assert.equal(
    await f.page.locator("[name=balance]").evaluate((e) => e.readOnly),
    true,
  );
  await f.close();
});

test("each Y or N question", async () => {
  const f = await open();
  await f.fill();
  // an answered question cannot be emptied by hand, so it is emptied here
  for (const k of f.questions) {
    await f.page.evaluate(
      (k) =>
        document
          .getElementById("f")
          .elements[k].forEach((e) => (e.checked = false)),
      k,
    );
    await f.submit();
    await f.submit();
    assert.equal(await f.message(k), "Choose Y or N", k);
    assert.equal(await f.red(k), true, k);
    await f.page.locator(`[name=${k}][value=Y]`).tap();
    assert.equal(await f.message(k), "", k);
  }
  assert.equal(f.posts.length, 0);
  await f.close();
});

test("photos", async () => {
  const f = await open(),
    { page } = f;
  await f.fill({ dob: day(16), guardian_name: "Mary Smith" });
  const bad = [
    [
      Buffer.from("not a picture"),
      "This file is not a photo that opens. Take a new photo",
    ],
    [
      await f.draw("small", 150, 100),
      "This photo is too small to read. Take a new photo",
    ],
    [await f.draw(""), "This photo is empty or too dark. Take a new photo"],
  ];
  for (const [k, what] of [
    ["idphoto", "the customer ID"],
    ["guardian_id", "the parent or guardian ID"],
    ["birth_cert", "the birth certificate"],
  ]) {
    for (const [buffer, msg] of bad) {
      await f.photo(k, "", buffer);
      await f.submit();
      await f.submit();
      assert.equal(await f.message(k), msg, k);
      assert.equal(await f.red(k), true, k);
    }
    await page.setInputFiles("#" + k, []);
    await f.submit();
    assert.equal(await f.message(k), "Take a photo of " + what);
    await f.photo(k, "new " + k);
    assert.equal(await f.message(k), "", k);
  }
  await f.photo("birth_cert", "new idphoto");
  await f.submit();
  assert.match(await f.message("birth_cert"), /^This is the same photo/);
  assert.equal(f.posts.length, 0);
  assert.deepEqual(f.dialogs, []);
  await f.close();
});

test("signatures", async () => {
  const f = await open(),
    { page } = f;
  await f.fill({ dob: day(16), guardian_name: "Mary Smith" });
  for (const [k, who] of [
    ["sig1", "Customer"],
    ["sig2", "Parent or guardian"],
  ]) {
    await page.locator(`#${k} ~ button`).first().tap();
    await f.submit();
    await f.submit();
    assert.equal(await f.message(k), who + " signature is missing");
    assert.equal(await f.red(k), true);
    await f.sign(k, 10);
    assert.equal(
      await f.message(k),
      who + " signature is too short. Press Clear and sign again",
    );
    await f.sign(k);
    assert.equal(await f.message(k), "");
  }
  assert.equal(f.posts.length, 0);
  // the dates next to the signatures cannot be changed
  for (const k of ["sign_date", "guardian_date"]) {
    await page.evaluate((k) => {
      const e = document.getElementById(k);
      e.value = "2020-01-01";
      e.dispatchEvent(new Event("change", { bubbles: true }));
    }, k);
    assert.equal(await f.value(k), day());
  }
  await f.close();
});

test("an empty form: everything required is marked, the page goes to the first", async () => {
  const f = await open();
  await f.submit();
  assert.equal(await f.page.locator(".msg").count(), 24);
  assert.equal(
    await f.status(),
    "NOT sent yet. 24 fields need fixing, they are marked in red.",
  );
  assert.equal(
    await f.page.evaluate(() => document.activeElement.name),
    "name",
  );
  assert.ok(
    await f.page.evaluate(() => {
      const b = document.querySelector("[name=name]").getBoundingClientRect();
      return b.top > 0 && b.bottom < innerHeight;
    }),
  );
  await f.type("name", "John Smith");
  assert.match(
    await f.status(),
    /^NOT sent yet\. 23 fields/,
    "the count stays and goes down",
  );
  assert.equal(f.posts.length, 0);
  await f.close();
});

test("no field is wider than the page", async () => {
  for (const device of [
    "iPad (gen 7)",
    "iPad (gen 7) landscape",
    "iPhone 13",
  ]) {
    const f = await open({ device });
    await f.page.fill("#dob", day(16));
    await f.submit();
    assert.deepEqual(
      await f.page.evaluate(() =>
        [...document.querySelectorAll("#f input, #f canvas, #f .msg")]
          .filter(
            (e) =>
              e.getBoundingClientRect().right >
              document.body.getBoundingClientRect().right - 10,
          )
          .map((e) => e.name || e.id),
      ),
      [],
      device,
    );
    await f.close();
  }
});
