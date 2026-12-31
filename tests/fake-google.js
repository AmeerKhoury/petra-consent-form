// Runs the real apps-script/Code.gs with stand-ins for the Google services, and
// remembers everything it saved: folders, PDFs (text and pictures) and sheet rows.
const vm = require("vm"),
  fs = require("fs"),
  path = require("path");
const CODE = path.join(__dirname, "../apps-script/Code.gs");

function detroit(date) {
  const p = {};
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Detroit",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  })
    .formatToParts(date)
    .forEach((x) => (p[x.type] = x.value));
  return p;
}

module.exports = function fakeGoogle() {
  const g = {
    props: { DEVICE_CODE: "test-code" },
    now: null, // set to a Date to move the clock of the script
    folders: [],
    pdfs: [],
    rows: [],
    files: {},
    fail: {}, // fail.sheet or fail.pdf makes that service break
    locks: 0,
  };
  let n = 0;
  function file(name, more) {
    const f = {
      id: "file" + ++n,
      name,
      trashed: false,
      getId: () => f.id,
      getName: () => f.name,
      getUrl: () => "https://drive.test/" + f.id,
      isTrashed: () => f.trashed,
      setTrashed: (v) => (f.trashed = v),
      moveTo: (to) => (f.parent = to),
      getBlob: () => ({ getBytes: () => "bytes of " + f.name }),
      createFolder(x) {
        const c = file(x, { parent: f });
        g.folders.push(c);
        return c;
      },
      createFile(blob) {
        const c = file(blob.name, { parent: f, doc: blob.doc });
        g.pdfs.push(c);
        return c;
      },
      ...more,
    };
    return (g.files[f.id] = f);
  }
  function iterator(list) {
    let i = 0;
    return { hasNext: () => i < list.length, next: () => list[i++] };
  }
  const roots = [];

  function fakeDoc(name) {
    const doc = { lines: [], images: [] };
    const f = file(name, { doc });
    const style = new Proxy(
      {},
      { get: (t, k) => (k === "getText" ? () => "" : () => style) },
    );
    const body = {
      appendPageBreak: () => doc.lines.push("--- page ---"),
      getChild: () => ({ asText: () => ({ getText: () => "x" }) }),
      appendParagraph(t) {
        const at = doc.lines.push(t) - 1;
        const p = new Proxy(
          {},
          {
            get: (_, k) => {
              if (k === "editAsText") return () => style;
              if (k === "appendText")
                return (x) => {
                  doc.lines[at] += x;
                  return p;
                };
              if (k === "appendInlineImage")
                return (b) => {
                  doc.lines[at] += "[" + b.name + "]";
                  doc.images.push(b);
                  return {
                    getWidth: () => 800,
                    getHeight: () => 600,
                    setWidth() {},
                    setHeight() {},
                  };
                };
              return () => p;
            },
          },
        );
        return p;
      },
    };
    [
      "setPageWidth",
      "setPageHeight",
      "setMarginTop",
      "setMarginBottom",
      "setMarginLeft",
      "setMarginRight",
    ].forEach((k) => (body[k] = () => body));
    f.getAs = () => {
      if (g.fail.pdf) throw new Error("PDF service is down");
      const blob = {
        doc,
        getBytes: () => "bytes of " + blob.name,
        setName(x) {
          blob.name = x;
          return blob;
        },
      };
      return blob;
    };
    return { getId: () => f.id, getBody: () => body, saveAndClose() {} };
  }

  function sheet(name) {
    const f = file(name);
    let zone = "Asia/Amman";
    f.sheet = {
      getId: () => f.id,
      getSheets: () => [
        {
          appendRow(r) {
            if (g.fail.sheet) throw new Error("Sheets is down");
            g.rows.push(r);
          },
        },
      ],
      getSpreadsheetTimeZone: () => zone,
      setSpreadsheetTimeZone: (z) => (zone = g.zone = z),
    };
    return f.sheet;
  }

  const context = {
    console: { error() {}, log() {} },
    Logger: { log() {} },
    ContentService: {
      MimeType: { JSON: "json" },
      createTextOutput: (s) => ({
        s,
        setMimeType() {
          return this;
        },
      }),
    },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (k) => (k in g.props ? g.props[k] : null),
        setProperty: (k, v) => (g.props[k] = v),
      }),
    },
    LockService: {
      getScriptLock: () => ({
        waitLock: () => g.locks++,
        releaseLock: () => g.locks--,
      }),
    },
    Utilities: {
      sleep() {},
      formatDate(d, zone, f) {
        if (zone !== "America/Detroit") throw new Error("wrong time zone");
        const p = detroit(g.now || d);
        return f
          .replace("yyyy", p.year)
          .replace("MM", p.month)
          .replace("dd", p.day)
          .replace("HH", p.hour)
          .replace("mm", p.minute);
      },
      base64Decode: (s) => Buffer.from(s, "base64"),
      base64Encode: (b) => Buffer.from(b).toString("base64"),
      newBlob: (bytes, mime, name) => ({ bytes, mime, name }),
    },
    DriveApp: {
      getFoldersByName: (x) => iterator(roots.filter((r) => r.name === x)),
      createFolder(x) {
        const r = file(x);
        roots.push(r);
        return r;
      },
      getFileById(id) {
        if (!g.files[id]) throw new Error("no such file");
        return g.files[id];
      },
    },
    DocumentApp: { create: fakeDoc },
    SpreadsheetApp: { create: sheet, openById: (id) => g.files[id].sheet },
  };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(CODE, "utf8"), context);
  g.roots = roots;
  g.context = context;
  g.post = (o) =>
    JSON.parse(
      context.doPost({
        postData: { contents: typeof o === "string" ? o : JSON.stringify(o) },
      }).s,
    );
  return g;
};
module.exports.detroit = detroit;
