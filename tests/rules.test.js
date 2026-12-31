// Every field by itself: what is refused, with which message, and what is accepted.
const { test } = require("node:test"),
  assert = require("node:assert"),
  fs = require("fs"),
  path = require("path"),
  vm = require("vm");
const read = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
const cases = require("./cases");
const ctx = {};
vm.createContext(ctx);
vm.runInContext(read("docs/rules.js"), ctx);
const R = ctx.RULES,
  TODAY = "2026-12-31";
const judge = (k, v, more) =>
  R.check[k]({ ...more, [k]: R.tidy[k] ? R.tidy[k](v) : v }, TODAY);

test("the page and the script hold the same rules", () => {
  assert.ok(read("apps-script/Code.gs").endsWith(read("docs/rules.js")));
});
for (const k of Object.keys(cases))
  test(k, async (t) => {
    const more = k === "deposit" ? { price: "99999" } : {};
    for (const [v, msg, fix] of cases[k].bad)
      await t.test(`refuses "${v.slice(0, 30)}"`, () => {
        assert.equal(judge(k, v, more), msg);
        if (k !== "email") return;
        assert.equal(R.emailFix(v), fix);
        // the offered address must itself be right
        if (fix) assert.equal(judge(k, fix), "");
      });
    for (const [v, shape] of cases[k].good)
      await t.test(`accepts "${v}"`, () => {
        assert.equal(judge(k, v, more), "");
        assert.equal(R.tidy[k](v), shape);
        assert.equal(R.tidy[k](shape), shape, "a second pass changes nothing");
      });
  });
test("letters in number fields and numbers in names are named", () => {
  assert.equal(
    judge("price", "15a"),
    "The price can only have numbers, like 150",
  );
  assert.equal(
    judge("price", "-5"),
    "The price can only have numbers, like 150",
  );
  assert.equal(
    judge("phone", "586555123x"),
    'The phone number can only have numbers. Remove "x"',
  );
  assert.equal(
    judge("name", "John Sm1th"),
    'The name can only have letters. Remove "1"',
  );
  assert.equal(
    judge("name", "<b>x y"),
    'The name can only have letters. Remove "<"',
  );
  assert.equal(
    judge("artist", "Sam1"),
    'The artist name can only have letters. Remove "1"',
  );
});
test("date of birth", () => {
  const at = (v) => R.check.dob({ dob: v }, TODAY);
  const want = {
    "": "Enter the date of birth",
    x: "The date of birth is not a real date",
    "2001-02-30": "The date of birth is not a real date",
    "2026-12-31": "This is today's date. Enter the date of birth",
    "2027-01-01": "The date of birth cannot be in the future",
    "2026-01-01": "This date makes the age less than 1 year. Check the year",
    "1905-12-31": "This date makes the age 121. Check the year",
    "0019-01-01": "This date makes the age 2007. Check the year",
    "2025-12-31": "",
    "1906-12-31": "",
    "1906-01-01": "",
    "2000-02-29": "",
  };
  for (const [v, m] of Object.entries(want)) assert.equal(at(v), m, v);
});
test("age changes exactly on the birthday", () => {
  assert.equal(R.ageOn("2008-12-31", TODAY), 18);
  assert.equal(R.ageOn("2009-01-01", TODAY), 17);
  assert.equal(R.ageOn("2008-02-29", "2026-02-28"), 17);
  assert.equal(R.ageOn("2008-02-29", "2026-03-01"), 18);
});
test("appointment date", () => {
  const at = (v) => R.check.appointment_date({ appointment_date: v }, TODAY);
  assert.equal(at(""), "");
  assert.equal(at("2026-12-31"), "");
  assert.equal(at("2027-12-31"), "");
  assert.equal(at("2026-12-30"), "The appointment date is in the past");
  assert.equal(
    at("2028-01-02"),
    "The appointment date is more than a year away. Check the year",
  );
  assert.equal(at("zz"), "The appointment date is not a real date");
});
test("price, deposit and balance together", () => {
  const both = (price, deposit) => {
    const d = { price, deposit };
    return [R.check.price(d), R.check.deposit(d), R.balance(d)];
  };
  assert.deepEqual(both("150", "50"), ["", "", "100"]);
  assert.deepEqual(both("150", "150"), ["", "", "0"]);
  assert.deepEqual(both("0.30", "0.10"), ["", "", "0.20"]);
  assert.deepEqual(both("150", ""), ["", "", "150"]);
  assert.deepEqual(both("", ""), ["", "", ""]);
  assert.deepEqual(both("100", "150.50"), [
    "",
    "The deposit (150.50) is more than the price (100)",
    "",
  ]);
  assert.deepEqual(both("", "50"), [
    "Enter the price too, because there is a deposit",
    "",
    "",
  ]);
  assert.equal(both("1.2.3", "50")[2], "");
  assert.equal(both("50", "x")[2], "");
});
test("Y or N", () => {
  assert.equal(R.yesNo("Y"), "");
  assert.equal(R.yesNo("N"), "");
  for (const v of ["", undefined, "y", "YN"])
    assert.equal(R.yesNo(v), "Choose Y or N");
});
