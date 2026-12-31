const FOLDER_NAME = "Petra Tattoo Forms";

function doGet() {
  return ContentService.createTextOutput("ok");
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(
    ContentService.MimeType.JSON,
  );
}

// the code lives in Project Settings, Script Properties, name DEVICE_CODE
function authOk_(d) {
  var c = PropertiesService.getScriptProperties().getProperty("DEVICE_CODE");
  return !!c && d.secret === c;
}

function ageFrom_(dob) {
  var p = String(dob).split("-").map(Number);
  var t = Utilities.formatDate(new Date(), "America/Detroit", "yyyy-MM-dd")
    .split("-")
    .map(Number);
  var a = t[0] - p[0];
  if (t[1] < p[1] || (t[1] === p[1] && t[2] < p[2])) a--;
  return a;
}

function cents_(v) {
  return /^(\d+\.?\d{0,2}|\.\d{1,2})$/.test(v)
    ? Math.round(Number(v) * 100)
    : NaN;
}
function amount_(c) {
  return c % 100 ? (c / 100).toFixed(2) : String(c / 100);
}
function dayNumber_(v) {
  var p = String(v).split("-").map(Number);
  return Date.UTC(p[0], p[1] - 1, p[2]) / 86400000;
}

// the same rules as the page, checked again before anything is saved.
// puts the answers in their final shape and returns the first problem, or null
function problem_(d) {
  function bad(field, error) {
    return { ok: false, field: field, error: error };
  }
  function text(k) {
    d[k] = String(d[k] === undefined || d[k] === null ? "" : d[k]).trim();
    return d[k];
  }
  function person(k) {
    return text(k)
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u2010-\u2015]/g, "-");
  }
  var letters = /^[\p{L}\p{M} .'-]*$/u;
  function fullName(k) {
    d[k] = person(k);
    if (!letters.test(d[k])) return "The name can only have letters";
    var words = d[k].split(/ +/).filter(function (w) {
      return /\p{L}/u.test(w);
    });
    return words.length < 2 ? "Please enter first and last name" : "";
  }
  var e, i;
  d.artist = person("artist");
  if (!letters.test(d.artist))
    return bad("artist", "The artist name can only have letters");
  text("service");

  var money = { price: null, deposit: null };
  for (i in money) {
    d[i] = text(i).replace(/[$,\s]/g, "");
    if (!d[i]) continue;
    money[i] = cents_(d[i]);
    if (isNaN(money[i]) || money[i] >= 10000000)
      return bad(i, "Please enter an amount like 150 or 150.50");
    d[i] = amount_(money[i]);
  }
  if (money.price !== null && money.deposit > money.price)
    return bad("deposit", "The deposit is more than the price");
  d.balance =
    money.price === null ? "" : amount_(money.price - (money.deposit || 0));

  if ((e = fullName("name"))) return bad("name", e);
  if (!text("address")) return bad("address", "Please fill in this field");
  if (!/^\d{4}-\d\d-\d\d$/.test(text("dob")))
    return bad("dob", "Please check the date of birth");
  d.age = ageFrom_(d.dob);
  if (isNaN(d.age) || d.age < 1 || d.age > 120)
    return bad("dob", "Please check the date of birth");
  var n = text("phone").replace(/\D/g, "").replace(/^1/, "");
  if (n.length !== 10)
    return bad("phone", "The phone number must have 10 digits");
  d.phone = "(" + n.slice(0, 3) + ") " + n.slice(3, 6) + "-" + n.slice(6);
  if (text("email") && !/^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(d.email))
    return bad("email", "Please enter an email like name@example.com");
  if (!/^[YN]$/.test(d.may_contact))
    return bad("may_contact", "Please choose Y or N");
  if (!Array.isArray(d.questions) || !d.questions.length)
    return bad("", "missing data");
  for (i = 0; i < d.questions.length; i++)
    if (!/ [YN]$/.test(d.questions[i]))
      return bad("q" + (i + 1), "Please choose Y or N");
  if (!d.id_photo) return bad("idphoto", "ID photo is required");
  if (!d.signature) return bad("sig1", "Customer signature is required");

  // one day of difference is allowed for a device in another time zone
  var now = dayNumber_(
    Utilities.formatDate(new Date(), "America/Detroit", "yyyy-MM-dd"),
  );
  function dateOk(v) {
    return Math.abs(dayNumber_(v) - now) <= 1;
  }
  var wrongDate = "The date on this device is wrong. Check it in Settings";
  if (!dateOk(d.sign_date)) return bad("", wrongDate);
  if (d.age < 18) {
    if ((e = fullName("guardian_name"))) return bad("guardian_name", e);
    if (!d.guardian_id)
      return bad("guardian_id", "Parent or guardian ID is required");
    if (!d.birth_cert)
      return bad("birth_cert", "Birth certificate is required");
    if (!d.guardian_signature)
      return bad("sig2", "Parent or guardian signature is required");
    if (!dateOk(d.guardian_date)) return bad("", wrongDate);
  }
  return null;
}

// exact wording of the paper form
var T = {
  colors: [
    "Eternal Ink ONLY used at Petra Tattoo .",
    "Body art involves the introduction of ink/dye/pigment into the skin or the puncturing of skin to create an opening to insert jewelry. Body art should be considered permanent.",
    "Removal of tattoos and permanent cosmetics requires a medical procedure that can be costly, may result in scarring and likely will not restore the skin to its original appearance.",
    "Possible side effects of body art include:",
  ],
  bullets: [
    "*hypertrophic (red,raised) scarring",
    "*adverse reaction to ink/dye/pigment or jewelry",
    "*change in color of ink/dye/pigment over time",
    "*decrease ability of physician to recognize skin melanoma in areas concealed by tattoos",
    "*nerve damage",
    "*receding gums or tooth enamel wear from oral piercing",
    "*torn tissue or keloid (overgrowth of tissue) formation",
    "Complaints regarding non-compliance with applicable state and local regulations as they pertain to body art facilities can be made to the Macomb County Health Dept. 586-469-5236",
  ],
  release: [
    "If i have a heart condition, diabetes, epilepsy, hemophilia, HIV, AIDS, hepatitis, or any other conditions, or if i am under the influence of ANY type of medication, my tattoo artist/piercer has been informed and a note concerning this condition is attached to this release form. i do not have any mental, physical, or medical impairment or disability that may affect my wellbeing as a direct or indirect result of my decision to get a tattoo or piercing.",
    "I hear by release Petra Tattoo, any and all persons representing Petra tattoo from any and all responsibility and/or consequences that may result from my decision to have tattoo or piercing related work done at Petra Tattoo. I understand that I am agreeing to purposefully create an open wound on my body. I understand that any open wound may become infected and may require antibiotics as treatment if not cared for properly. I understand Petra tattoo can not be held responsible for my tattoo or piercing once i leave the premises. I understand that I am responsible for the payment of any and all medical bill that may be a result of my decision to get a tattoo or piercing, and that Petra Tattoo its owners, employees, and agents may not be held responsible for any medical bills sustained as a result of my decision of being tattooed or pierced today.",
    "I understand that Petra Tattoo only uses new and sterile needles for tattoos and/or piercing customer. that all piercing jewelry used in initial piercing is sterilized upon receipt from the manufacturer. I understand that i may faint or pass out during getting a tattoo or piercing. I understand and accept this risk as well as any and all consequences or medical bills associated with this. I understand there is a possibility of allergic reactions to inks, soap, latex, and/or other materials used in the tattoo or piercing process. I agree to pay for any and all medical bills associated with any tattoo and piercing. I understand that if i am pregnant or nursing it may affect the healing process of the tattoo and/or piercing i am about to receive. I hold Petra tattoo harmless for any liability as well as any and all medical bills during this procedure. I understand that a tattoo is permanent (meaning forever) each artist, as an individual has their own interpretation of the artwork that i have chosen to have put on my body. I understand that when i leave here today that it is my responsibility to follow aftercare instructions and oversee the healing process or my tattoo and/or piercing. Any touch up work due my negligence will be done at my own expense. I understand that the color and tone of my skin will affect the final result of my tattoo. In addition frequent tanning and sunlight may affect my tattoo. I understand that the procedure involves groups of needles penetrating my skin at a high rate of speed and leaves permanent ink, (specifically formulated for use in tattoo) in holes created by said needles.",
    "I understand that the responsibility for the healing process of any piercing that i receive is solely my own. I agree to follow all instruction concerning the care of piercing.",
    "I understand that i am allowed to donate blood during the standard referral period. If i present a copy of the record required by the state of Michigan to the blood donor facility.",
  ],
  final:
    "i have read and understand each of the above statements. all information given by me is true and accurate. i am at least eighteen years of age or older. if i am under the age of eighteen, i accompanied by my parents, legal guardian, or custodian and they are signing this document as permission for me to get a tattoo or body piercing.",
  gtitle: "Parent or Guardian (under eighteen only)",
  gtext:
    "I am the legal parent, guardian, or custodian of the minor child and i am authorizing him or her to receive a tattoo or body piercing from Petra tattoo . i have read all the above information and i am responsible for any and all consequences that might result from my decision to allow the above minor child have a tattoo or piercing related work by Petra tattoo i verify that the above minor child has no communicable diseases, allergies, blood diseases and/or infections. I hereby agree to the conditions of this form",
};

function doPost(e) {
  var d;
  try {
    d = JSON.parse(e.postData.contents);
  } catch (x) {
    return out_({ ok: false, error: "bad request" });
  }
  if (!authOk_(d)) {
    Utilities.sleep(1500);
    return out_({ ok: false, error: "unauthorized" });
  }
  if (d.action === "check") return out_({ ok: true });
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(30000);
    // a form that was already saved is answered first, whatever the time is now
    var again = findSent_(d.submission_id);
    if (again) return again;
    var wrong = problem_(d);
    if (wrong) return out_(wrong);
    var minor = d.age < 18;
    var b = {
      id: blob_(d.id_photo, "id"),
      sig: blob_(d.signature, "signature"),
    };
    if (minor) {
      b.gsig = blob_(d.guardian_signature, "guardian-signature");
      b.gid = blob_(d.guardian_id, "guardian-id");
      b.birth = blob_(d.birth_cert, "birth-certificate");
    }
    var stamp = Utilities.formatDate(
      new Date(),
      "America/Detroit",
      "yyyy-MM-dd HH-mm",
    );
    var name =
      String(d.name).replace(/[/]/g, "-").slice(0, 60) + " " + stamp + ".pdf";
    var pdf = makePdf_(d, b, name);
    var folder = getRoot_().createFolder(name.replace(/[.]pdf$/, ""));
    var saved = folder.createFile(pdf);
    remember_(d.submission_id, saved.getId());
    // the PDF is already saved, so a sheet problem must not look like a failed save
    var logged = true;
    try {
      log_(d, folder);
    } catch (x) {
      logged = false;
      console.error(x);
    }
    return out_({
      ok: true,
      logged: logged,
      pdfName: name,
      pdf: Utilities.base64Encode(pdf.getBytes()),
    });
  } catch (err) {
    return out_({ ok: false, error: String(err.message || err) });
  } finally {
    try {
      lock.releaseLock();
    } catch (x) {}
  }
}

// the last saved forms, so one sent again after a lost connection is not saved twice
function sent_() {
  try {
    return (
      JSON.parse(
        PropertiesService.getScriptProperties().getProperty("RECENT"),
      ) || []
    );
  } catch (x) {
    return [];
  }
}
function remember_(id, fileId) {
  if (!id) return;
  // the PDF is already saved, so a problem here must not look like a failed save
  try {
    var list = sent_();
    list.push([String(id).slice(0, 40), fileId]);
    PropertiesService.getScriptProperties().setProperty(
      "RECENT",
      JSON.stringify(list.slice(-50)),
    );
  } catch (x) {
    console.error(x);
  }
}
function findSent_(id) {
  if (!id) return null;
  var hit = sent_().filter(function (r) {
    return r[0] === String(id).slice(0, 40);
  })[0];
  if (!hit) return null;
  try {
    var f = DriveApp.getFileById(hit[1]);
    if (f.isTrashed()) return null;
    return out_({
      ok: true,
      pdfName: f.getName(),
      pdf: Utilities.base64Encode(f.getBlob().getBytes()),
    });
  } catch (x) {
    return null;
  }
}

// skips folders in the trash, because anything inside them is deleted after 30 days
function getRoot_() {
  var it = DriveApp.getFoldersByName(FOLDER_NAME);
  while (it.hasNext()) {
    var f = it.next();
    if (!f.isTrashed()) return f;
  }
  return DriveApp.createFolder(FOLDER_NAME);
}

// stops text typed by a customer from running as a spreadsheet formula
function cell_(v) {
  var s = String(v === undefined || v === null ? "" : v);
  return /^[=+@-]/.test(s) ? "'" + s : s;
}

function log_(d, file) {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty("SHEET_ID"),
    ss = null;
  if (id) {
    try {
      if (!DriveApp.getFileById(id).isTrashed())
        ss = SpreadsheetApp.openById(id);
    } catch (x) {}
  }
  if (!ss) {
    ss = SpreadsheetApp.create("Petra Tattoo Log");
    props.setProperty("SHEET_ID", ss.getId());
    DriveApp.getFileById(ss.getId()).moveTo(getRoot_());
    ss.getSheets()[0].appendRow([
      "Submitted",
      "Name",
      "Phone",
      "Email",
      "Date of birth",
      "Age",
      "Appointment date",
      "Artist",
      "Service",
      "Price",
      "Deposit",
      "Balance",
      "May contact",
      "Yes answers",
      "Details",
      "Folder",
    ]);
  }
  // the Submitted column shows the studio's time, like the PDF names
  if (ss.getSpreadsheetTimeZone() !== "America/Detroit")
    ss.setSpreadsheetTimeZone("America/Detroit");
  // questions 2 to 16 are the medical ones
  var yes = (d.questions || [])
    .slice(1, 16)
    .filter(function (q) {
      return / Y$/.test(q);
    })
    .map(function (q) {
      return String(q).slice(0, -2);
    });
  var row = [
    d.name,
    d.phone,
    d.email,
    d.dob,
    d.age,
    d.appointment_date,
    d.artist,
    d.service,
    d.price,
    d.deposit,
    d.balance,
    d.may_contact,
    yes.join("; "),
    "",
    file.getUrl(),
  ];
  ss.getSheets()[0].appendRow([new Date()].concat(row.map(cell_)));
}

function blob_(url, base) {
  var parts = String(url || "").split(",");
  var mime = (parts[0].match(/data:(.*?);/) || [])[1];
  if (mime !== "image/png" && mime !== "image/jpeg")
    throw new Error("bad image");
  return Utilities.newBlob(Utilities.base64Decode(parts[1]), mime, base);
}

function fit_(img, maxW, maxH) {
  var w = img.getWidth(),
    h = img.getHeight(),
    s = Math.min(maxW / w, maxH / h);
  img.setWidth(Math.round(w * s));
  img.setHeight(Math.round(h * s));
}

function us_(v) {
  var p = String(v || "").split("-");
  return p.length === 3 ? p[1] + "/" + p[2] + "/" + p[0] : "";
}

function makePdf_(d, b, name) {
  var doc = DocumentApp.create("tmp consent form");
  try {
    var body = doc.getBody();
    body
      .setPageWidth(612)
      .setPageHeight(792)
      .setMarginTop(40)
      .setMarginBottom(36)
      .setMarginLeft(60)
      .setMarginRight(60);
    function add(t, size, font, bold) {
      var p = body.appendParagraph(t || " ");
      p.setSpacingBefore(0).setSpacingAfter(0).setLineSpacing(1);
      p.editAsText()
        .setFontFamily(font || "Arial")
        .setFontSize(size)
        .setBold(!!bold)
        // a new paragraph copies the one before it, so the underline must be turned off
        .setUnderline(false);
      return p;
    }
    // text with filled values underlined, blank lines when empty
    function line(parts, size, font) {
      var t = "",
        marks = [];
      parts.forEach(function (x) {
        if (typeof x === "string") {
          t += x;
          return;
        }
        var v = x[0] ? " " + x[0] + " " : "________";
        if (x[0]) marks.push([t.length, t.length + v.length - 1]);
        t += v;
      });
      var p = add(t, size, font);
      marks.forEach(function (m) {
        p.editAsText().setUnderline(m[0], m[1], true);
      });
    }
    function qa(q, v, size, font) {
      var p = add(v ? q + " " + v : q, size, font);
      if (v) p.editAsText().setBold(q.length + 1, q.length + v.length, true);
    }
    function sign(img, date) {
      var p = add("X ", 12, "Georgia");
      p.setSpacingBefore(14).setSpacingAfter(14);
      if (img) fit_(p.appendInlineImage(img), 190, 45);
      else p.appendText("____________________________");
      p.appendText("   DATE " + (us_(date) || "______________________"));
    }
    add("Petra tattoo", 15, "Oswald", true);
    add("46550 gratiot ave,", 12, "Oswald", true);
    add("Chesterfield,mi 48051", 12, "Oswald", true);
    add(" ", 8);
    line(
      [
        "Appointment date",
        [us_(d.appointment_date)],
        " Artist",
        [d.artist],
        " Price",
        [d.price],
      ],
      10,
    );
    line(["Description of service", [d.service]], 10);
    line(["Deposit ", [d.deposit], "  Balance", [d.balance]], 10);
    add(" ", 8);
    add("PLEASE PRINT THE FOLLOWING INFORMATION", 11, "Georgia", true);
    add(" ", 8);
    line(["Name", [d.name]], 15, "Times New Roman");
    line(["Address", [d.address]], 15, "Times New Roman");
    line(
      ["Date of Birth", [us_(d.dob)], "     AGE", [String(d.age)]],
      15,
      "Times New Roman",
    );
    line(["Phone", [d.phone], "  Email", [d.email]], 15, "Times New Roman");
    qa("May we contact you?", d.may_contact, 15, "Times New Roman");
    add(" ", 8);
    add("PLEASE ANSWER THE FOLLOWING QUESTIONS", 11, "Georgia", true);
    add(" ", 8);
    (d.questions || []).forEach(function (q, i) {
      q = String(q);
      var a = / [YN]$/.test(q) ? q.slice(-1) : "";
      var text = q.replace(/ [YN]?$/, "");
      qa(text, a, 10);
    });
    add(" ", 8);
    add("COLORS USED", 11, "Georgia", true);
    T.colors.forEach(function (t, i) {
      add(t, i ? 9 : 10);
    });
    body.appendPageBreak();
    T.bullets.forEach(function (t) {
      add(t, 10);
    });
    add(" ", 10);
    T.release.forEach(function (t) {
      add(t, 8);
    });
    add(" ", 8);
    add(T.final, 8);
    add(" ", 8);
    sign(b.sig, d.sign_date);
    add(T.gtitle, 12, "Georgia", true).editAsText().setUnderline(true);
    add(T.gtext, 8);
    add(" ", 8);
    if (b.gsig) line(["Guardian name", [d.guardian_name]], 10);
    sign(b.gsig, b.gsig ? d.guardian_date : "");
    body.appendPageBreak();
    [
      ["ID", b.id],
      ["Parent or guardian ID", b.gid],
      ["Birth certificate", b.birth],
    ].forEach(function (x) {
      if (!x[1]) return;
      add(x[0], 11, "Arial", true).setSpacingBefore(16).setSpacingAfter(8);
      // smaller for minors so all three photos stay on one page
      fit_(add(" ", 8).appendInlineImage(x[1]), 440, b.gsig ? 190 : 300);
    });
    if (body.getChild(0).asText().getText() === "")
      body.removeChild(body.getChild(0));
    doc.saveAndClose();
    return DriveApp.getFileById(doc.getId())
      .getAs("application/pdf")
      .setName(name);
  } finally {
    DriveApp.getFileById(doc.getId()).setTrashed(true);
  }
}

// run once from the editor so Google asks for permissions
function authorize() {
  var dd = DocumentApp.create("auth test");
  DriveApp.getFileById(dd.getId()).setTrashed(true);
  var ss = SpreadsheetApp.create("auth test");
  DriveApp.getFileById(ss.getId()).setTrashed(true);
  Logger.log("Authorized");
}
