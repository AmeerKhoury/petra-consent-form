// The Google script by itself: what it refuses, and exactly what it saves.
const { test } = require("node:test"),
  assert = require("node:assert");
const fakeGoogle = require("./fake-google"),
  cases = require("./cases");
const p = fakeGoogle.detroit(new Date()),
  TODAY = `${p.year}-${p.month}-${p.day}`;
const shift = (days) =>
  new Date(Date.parse(TODAY) + days * 864e5).toISOString().slice(0, 10);
const yearsAgo = (n, d = TODAY) =>
  String(d.slice(0, 4) - n) + d.slice(4).replace("02-29", "02-28");
const picture =
    "data:image/jpeg;base64," + Buffer.from("photo").toString("base64"),
  ink = "data:image/png;base64," + Buffer.from("ink").toString("base64");
let id = 0;
const adult = (more) => ({
  secret: "test-code",
  submission_id: "form" + ++id,
  appointment_date: TODAY,
  artist: "sam",
  price: "150",
  deposit: "50",
  balance: "999",
  service: "Rose 2x3",
  name: "John Smith",
  address: "12 Main St",
  dob: "1990-05-06",
  age: "1",
  phone: "5865551234",
  email: "john@gmail.com",
  may_contact: "Y",
  questions: Array.from(
    { length: 17 },
    (_, i) => `Question ${i + 1}? ${i === 1 || i === 16 ? "Y" : "N"}`,
  ),
  signature: ink,
  id_photo: picture,
  sign_date: TODAY,
  ...more,
});
const minor = (more) =>
  adult({
    dob: yearsAgo(16),
    guardian_name: "mary o’brien",
    guardian_id: picture,
    birth_cert: picture,
    guardian_signature: ink,
    guardian_date: TODAY,
    ...more,
  });
function refuses(form, field, message) {
  const g = fakeGoogle(),
    r = g.post(form);
  assert.equal(r.ok, false);
  if (field !== undefined) assert.equal(r.field, field);
  if (message) assert.equal(r.error, message);
  assert.equal(
    g.pdfs.length + g.rows.length + g.folders.length,
    0,
    "nothing saved",
  );
  assert.equal(g.locks, 0, "the lock is given back");
}

for (const k of Object.keys(cases))
  test("script, " + k, async (t) => {
    const make = k === "guardian_name" ? minor : adult,
      more =
        k === "deposit"
          ? { price: "99999.99" }
          : k === "price"
            ? { deposit: "" }
            : {};
    for (const [v, msg] of cases[k].bad)
      await t.test(`refuses "${v.slice(0, 30)}"`, () =>
        refuses(make({ ...more, [k]: v }), k, msg),
      );
    for (const [v] of cases[k].good)
      await t.test(`saves "${v}"`, () => {
        const g = fakeGoogle();
        assert.equal(g.post(make({ ...more, [k]: v })).ok, true);
        assert.equal(g.pdfs.length, 1);
      });
  });

test("everything of an adult form is in the PDF and the sheet", () => {
  const g = fakeGoogle(),
    r = g.post(adult());
  assert.equal(r.ok, true);
  assert.equal(r.logged, true);
  assert.match(r.pdfName, /^John Smith \d{4}-\d\d-\d\d \d\d-\d\d\.pdf$/);
  assert.equal(
    Buffer.from(r.pdf, "base64").toString(),
    "bytes of " + r.pdfName,
  );
  assert.equal(g.pdfs[0].parent, g.folders[0]);
  assert.equal(g.folders[0].name + ".pdf", r.pdfName);
  assert.equal(g.folders[0].parent, g.roots[0]);
  const doc = g.pdfs[0].doc,
    all = doc.lines.join("\n"),
    us = TODAY.slice(5, 7) + "/" + TODAY.slice(8) + "/" + TODAY.slice(0, 4);
  for (const s of [
    `Appointment date ${us}  Artist Sam  Price 150 `,
    "Description of service Rose 2x3 ",
    "Deposit  50   Balance 100 ",
    "Name John Smith ",
    "Address 12 Main St ",
    "Date of Birth 05/06/1990 ",
    "Phone (586) 555-1234   Email john@gmail.com ",
    "May we contact you? Y",
    "Question 2? Y",
    "Question 3? N",
    "X [signature]   DATE " + us,
  ])
    assert.ok(all.includes(s), "PDF has: " + s);
  assert.deepEqual(
    doc.images.map((x) => x.name),
    ["signature", "id"],
  );
  assert.ok(!all.includes("Guardian name"));
  assert.equal(g.rows.length, 2, "titles and one customer");
  const row = [...g.rows[1]];
  assert.ok(Object.prototype.toString.call(row[0]) === "[object Date]");
  assert.deepEqual(row.slice(1), [
    "John Smith",
    "(586) 555-1234",
    "john@gmail.com",
    "1990-05-06",
    String(p.year - 1990 - (TODAY.slice(5) < "05-06" ? 1 : 0)),
    TODAY,
    "Sam",
    "Rose 2x3",
    "150",
    "50",
    "100",
    "Y",
    "Question 2?",
    "",
    g.folders[0].getUrl(),
  ]);
  assert.equal(g.rows[0].length, g.rows[1].length);
  assert.equal(g.zone, "America/Detroit");
  assert.ok(
    Object.values(g.files)
      .filter((f) => f.name === "tmp consent form")
      .every((f) => f.trashed),
  );
});
test("a minor's PDF has the guardian, both signatures and three photos", () => {
  const g = fakeGoogle();
  assert.equal(g.post(minor()).ok, true);
  const doc = g.pdfs[0].doc;
  assert.ok(doc.lines.join("\n").includes("Guardian name Mary O'Brien "));
  assert.deepEqual(
    doc.images.map((x) => x.name),
    [
      "signature",
      "guardian-signature",
      "id",
      "guardian-id",
      "birth-certificate",
    ],
  );
});
test("a minor without the guardian's part is refused", () => {
  refuses(minor({ guardian_name: "" }), "guardian_name");
  refuses(
    minor({ guardian_id: "" }),
    "guardian_id",
    "Take a photo of the parent or guardian ID",
  );
  refuses(
    minor({ birth_cert: "" }),
    "birth_cert",
    "Take a photo of the birth certificate",
  );
  refuses(
    minor({ guardian_signature: "" }),
    "sig2",
    "Parent or guardian signature is missing",
  );
  refuses(minor({ guardian_date: "" }), "");
});
test("18 today is an adult, one day less is a minor", () => {
  const eve = new Date(Date.parse(yearsAgo(18)) + 864e5)
    .toISOString()
    .slice(0, 10);
  assert.equal(fakeGoogle().post(adult({ dob: yearsAgo(18) })).ok, true);
  refuses(adult({ dob: eve }), "guardian_name");
});
test("dates, answers, photos and signatures", () => {
  refuses(adult({ dob: "" }), "dob", "Enter the date of birth");
  refuses(adult({ dob: shift(1) }), "dob");
  refuses(
    adult({ dob: "2001-02-30" }),
    "dob",
    "The date of birth is not a real date",
  );
  refuses(
    adult({ appointment_date: shift(-1) }),
    "appointment_date",
    "The appointment date is in the past",
  );
  refuses(adult({ appointment_date: shift(500) }), "appointment_date");
  assert.equal(fakeGoogle().post(adult({ appointment_date: "" })).ok, true);
  refuses(
    adult({ deposit: "151" }),
    "deposit",
    "The deposit (151) is more than the price (150)",
  );
  refuses(
    adult({ price: "" }),
    "price",
    "Enter the price too, because there is a deposit",
  );
  refuses(adult({ may_contact: "" }), "may_contact", "Choose Y or N");
  refuses(adult({ questions: [] }), "");
  refuses(adult({ questions: undefined }), "");
  for (let i = 0; i < 17; i++) {
    const questions = adult().questions;
    questions[i] = questions[i].slice(0, -1);
    refuses(adult({ questions }), "q" + (i + 1), "Choose Y or N");
  }
  refuses(adult({ id_photo: "" }), "idphoto");
  refuses(adult({ signature: "" }), "sig1");
  refuses(
    adult({ id_photo: "data:text/html;base64,AAAA" }),
    undefined,
    "bad image",
  );
});
test("the signature date must be today, one day of time zone is allowed", () => {
  for (const d of [-1, 0, 1])
    assert.equal(
      fakeGoogle().post(adult({ sign_date: shift(d), appointment_date: "" }))
        .ok,
      true,
      d,
    );
  for (const d of [-2, 2]) refuses(adult({ sign_date: shift(d) }), "");
  refuses(adult({ sign_date: "" }), "");
});
test("the device code", () => {
  refuses(adult({ secret: "wrong" }), undefined, "unauthorized");
  refuses(adult({ secret: undefined }), undefined, "unauthorized");
  const g = fakeGoogle();
  assert.equal(g.post({ action: "check", secret: "test-code" }).ok, true);
  assert.equal(g.post({ action: "check", secret: "" }).ok, false);
  delete g.props.DEVICE_CODE;
  assert.equal(
    g.post(adult({ secret: undefined })).ok,
    false,
    "no code set means nobody gets in",
  );
  assert.equal(g.post("{not json").error, "bad request");
});
test("the same form sent twice is saved once, also after midnight", () => {
  const g = fakeGoogle(),
    f = adult(),
    a = g.post(f);
  g.now = new Date(Date.now() + 3 * 864e5);
  const b = g.post(f);
  assert.equal(b.ok, true);
  assert.equal(b.pdfName, a.pdfName);
  assert.equal(g.pdfs.length, 1);
  assert.equal(g.rows.length, 2);
  g.now = null;
  assert.equal(g.post(adult()).ok, true, "another customer is saved");
  assert.equal(g.pdfs.length, 2);
  g.pdfs[0].trashed = true;
  assert.equal(
    g.post(f).ok,
    true,
    "saved again when the first one was thrown away",
  );
  assert.equal(g.pdfs.length, 3);
});
test("only the last 50 forms are remembered", () => {
  const g = fakeGoogle();
  for (let i = 0; i < 55; i++) g.post(adult());
  assert.equal(JSON.parse(g.props.RECENT).length, 50);
});
test("when Google breaks", () => {
  let g = fakeGoogle();
  g.fail.sheet = true;
  let r = g.post(adult());
  assert.equal(r.ok, true, "the PDF is saved without the sheet row");
  assert.equal(r.logged, false);
  assert.equal(g.pdfs.length, 1);
  g = fakeGoogle();
  g.fail.pdf = true;
  r = g.post(adult());
  assert.equal(r.ok, false);
  assert.equal(g.pdfs.length + g.rows.length, 0);
  assert.equal(g.locks, 0);
  g.fail.pdf = false;
  assert.equal(g.post(adult()).ok, true, "works again afterwards");
});
test("text that looks like a formula stays text in the sheet", () => {
  const g = fakeGoogle();
  g.post(adult({ service: "=HYPERLINK(1) rose", address: "+12 Main St" }));
  assert.equal(g.rows[1][8], "'=HYPERLINK(1) rose");
});
test("a new folder and sheet are made when the old ones are in the trash", () => {
  const g = fakeGoogle();
  g.post(adult());
  g.roots[0].trashed = true;
  g.files[g.props.SHEET_ID].trashed = true;
  g.post(adult());
  assert.equal(g.roots.length, 2);
  assert.equal(g.rows.filter((r) => r[0] === "Submitted").length, 2);
});
