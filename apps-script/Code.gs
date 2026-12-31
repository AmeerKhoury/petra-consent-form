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

// the same rules as the page (RULES, at the end of this file), checked again before
// anything is saved. Puts the answers in their final shape and returns the first
// problem, or null
function problem_(d) {
  function bad(field, error) {
    return { ok: false, field: field, error: error };
  }
  // one day of difference is allowed for a device in another time zone
  function dateOk(v) {
    var now = Utilities.formatDate(new Date(), "America/Detroit", "yyyy-MM-dd");
    return Math.abs(RULES.dayNumber(v) - RULES.dayNumber(now)) <= 1;
  }
  var wrongDate = "The date on this device is wrong. Check it in Settings";
  if (!dateOk(d.sign_date)) return bad("", wrongDate);
  var k, e, i;
  for (k in RULES.tidy) d[k] = RULES.tidy[k](d[k]);
  d.dob = String(d.dob || "");
  d.appointment_date = String(d.appointment_date || "");
  for (k in RULES.check) {
    if (k === "guardian_name") continue;
    if ((e = RULES.check[k](d, d.sign_date))) return bad(k, e);
  }
  d.balance = RULES.balance(d);
  d.age = RULES.ageOn(d.dob, d.sign_date);
  if (!Array.isArray(d.questions) || !d.questions.length)
    return bad("", "The answers to the questions are missing");
  for (i = 0; i < d.questions.length; i++)
    if ((e = RULES.yesNo((String(d.questions[i]).match(/ ([YN])$/) || [])[1])))
      return bad("q" + (i + 1), e);
  if (!d.id_photo) return bad("idphoto", "Take a photo of the customer ID");
  if (!d.signature) return bad("sig1", "Customer signature is missing");
  if (d.age < 18) {
    if ((e = RULES.check.guardian_name(d))) return bad("guardian_name", e);
    if (!d.guardian_id)
      return bad("guardian_id", "Take a photo of the parent or guardian ID");
    if (!d.birth_cert)
      return bad("birth_cert", "Take a photo of the birth certificate");
    if (!d.guardian_signature)
      return bad("sig2", "Parent or guardian signature is missing");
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

// The rules for every field, and the exact message for every mistake.
// docs/rules.js and the end of apps-script/Code.gs hold the same text, so the page and
// the script always agree. After a change here, copy it there; a test compares the two.
var RULES = (function () {
  // every real email ending (IANA list, 31 Dec 2026)
  var ENDINGS = (
    "aaa aarp abb abbott abbvie abc able abogado abudhabi ac academy accenture accountant " +
    "accountants aco actor ad ads adult ae aeg aero aetna af afl africa ag agakhan agency ai " +
    "aig airbus airforce airtel akdn al alibaba alipay allfinanz allstate ally alsace alstom am " +
    "amazon americanexpress americanfamily amex amfam amica amsterdam analytics android anquan " +
    "anz ao aol apartments app apple aq aquarelle ar arab aramco archi army arpa art arte as " +
    "asda asia associates at athleta attorney au auction audi audible audio auspost author auto " +
    "autos aw aws ax axa az azure ba baby baidu banamex band bank bar barcelona barclaycard " +
    "barclays barefoot bargains baseball basketball bauhaus bayern bb bbc bbt bbva bcg bcn bd " +
    "be beats beauty beer berlin best bestbuy bet bf bg bh bharti bi bible bid bike bing bingo " +
    "bio biz bj black blackfriday blockbuster blog bloomberg blue bm bms bmw bn bnpparibas bo " +
    "boats boehringer bofa bom bond boo book booking bosch bostik boston bot boutique box br " +
    "bradesco bridgestone broadway broker brother brussels bs bt build builders business buy " +
    "buzz bv bw by bz bzh ca cab cafe cal call calvinklein cam camera camp canon capetown " +
    "capital capitalone car caravan cards care career careers cars casa case cash casino cat " +
    "catering catholic cba cbn cbre cc cd center ceo cern cf cfa cfd cg ch chanel channel " +
    "charity chase chat cheap chintai christmas chrome church ci cipriani circle cisco citadel " +
    "citi citic city ck cl claims cleaning click clinic clinique clothing cloud club clubmed cm " +
    "cn co coach codes coffee college cologne com commbank community company compare computer " +
    "comsec condos construction consulting contact contractors cooking cool coop corsica " +
    "country coupon coupons courses cpa cr credit creditcard creditunion cricket crown crs " +
    "cruise cruises cu cuisinella cv cw cx cy cymru cyou cz dad dance data date dating datsun " +
    "day dclk dds de deal dealer deals degree delivery dell deloitte delta democrat dental " +
    "dentist desi design dev dhl diamonds diet digital direct directory discount discover dish " +
    "diy dj dk dm dnp do docs doctor dog domains dot download drive dtv dubai dupont durban " +
    "dvag dvr dz earth eat ec eco edeka edu education ee eg email emerck energy engineer " +
    "engineering enterprises epson equipment er ericsson erni es esq estate et eu eurovision " +
    "eus events exchange expert exposed express extraspace fage fail fairwinds faith family fan " +
    "fans farm farmers fashion fast fedex feedback ferrari ferrero fi fidelity fido film final " +
    "finance financial fire firestone firmdale fish fishing fit fitness fj fk flickr flights " +
    "flir florist flowers fly fm fo foo food football ford forex forsale forum foundation fox " +
    "fr free fresenius frl frogans frontier ftr fujitsu fun fund furniture futbol fyi ga gal " +
    "gallery gallo gallup game games gap garden gay gb gbiz gd gdn ge gea gent genting george " +
    "gf gg ggee gh gi gift gifts gives giving gl glass gle global globo gm gmail gmbh gmo gmx " +
    "gn godaddy gold goldpoint golf goodyear goog google gop got gov gp gq gr grainger graphics " +
    "gratis green gripe grocery group gs gt gu gucci guge guide guitars guru gw gy hair hamburg " +
    "hangout haus hbo hdfc hdfcbank health healthcare help here hermes hiphop hisamitsu hitachi " +
    "hiv hk hkt hm hn hockey holdings holiday homedepot homegoods homes homesense honda horse " +
    "hospital host hosting hot hotels hotmail house how hr hsbc ht hu hughes hyatt hyundai ibm " +
    "icbc ice icu id ie ieee ifm ikano il im imamat imdb immo immobilien in inc industries " +
    "infiniti info ing ink institute insurance insure int international intuit investments io " +
    "ipiranga iq ir irish is ismaili ist istanbul it itau itv jaguar java jcb je jeep jetzt " +
    "jewelry jio jll jm jmp jnj jo jobs joburg jot joy jp jpmorgan jprs juegos kaufen kddi ke " +
    "kerryhotels kerryproperties kfh kg kh ki kia kids kim kindle kitchen kiwi km kn koeln " +
    "komatsu kosher kp kpmg kpn kr krd kred kuokgroup kw ky kyoto kz la lacaixa lamborghini " +
    "lamer land landrover lanxess lasalle lat latino latrobe law lawyer lb lc lds lease leclerc " +
    "lefrak legal lego lexus lgbt li lidl life lifeinsurance lifestyle lighting like lilly " +
    "limited limo lincoln link live living lk llc llp loan loans locker locus lol london lotte " +
    "lotto love lpl lplfinancial lr ls lt ltd ltda lu lundbeck luxe luxury lv ly ma madrid maif " +
    "maison makeup man management mango map market marketing markets marriott marshalls mattel " +
    "mba mc mckinsey md me med media meet melbourne meme memorial men menu merck merckmsd mg mh " +
    "miami microsoft mil mini mint mit mitsubishi mk ml mlb mls mm mma mn mo mobi mobile moda " +
    "moe moi mom monash money monster mormon mortgage moscow moto motorcycles mov movie mp mq " +
    "mr ms msd mt mtn mtr mu museum music mv mw mx my mz na nab nagoya name navy nba nc ne nec " +
    "net netbank netflix network neustar new news next nextdirect nexus nf nfl ng ngo nhk ni " +
    "nico nike nikon ninja nissan nissay nl no nokia norton now nowruz nowtv np nr nra nrw ntt " +
    "nu nyc nz obi observer office okinawa olayan olayangroup ollo om omega one ong onl online " +
    "ooo open oracle orange org organic origins osaka otsuka ott ovh pa page panasonic paris " +
    "pars partners parts party pay pccw pe pet pf pfizer pg ph pharmacy phd philips phone photo " +
    "photography photos physio pics pictet pictures pid pin ping pink pioneer pizza pk pl place " +
    "play playstation plumbing plus pm pn pnc pohl poker politie porn post pr praxi press prime " +
    "pro prod productions prof progressive promo properties property protection pru prudential " +
    "ps pt pub pw pwc py qa qpon quebec quest racing radio re read realestate realtor realty " +
    "recipes red redumbrella rehab reise reisen reit reliance ren rent rentals repair report " +
    "republican rest restaurant review reviews rexroth rich richardli ricoh ril rio rip ro " +
    "rocks rodeo rogers room rs rsvp ru rugby ruhr run rw rwe ryukyu sa saarland safe safety " +
    "sakura sale salon samsclub samsung sandvik sandvikcoromant sanofi sap sarl sas save saxo " +
    "sb sbi sbs sc scb schaeffler schmidt scholarships school schule schwarz science scot sd se " +
    "search seat secure security seek select sener services seven sew sex sexy sfr sg sh " +
    "shangrila sharp shell shia shiksha shoes shop shopping shouji show si silk sina singles " +
    "site sj sk ski skin sky skype sl sling sm smart smile sn sncf so soccer social softbank " +
    "software sohu solar solutions song sony soy spa space sport spot sr srl ss st stada " +
    "staples star statebank statefarm stc stcgroup stockholm storage store stream studio study " +
    "style su sucks supplies supply support surf surgery suzuki sv swatch swiss sx sy sydney " +
    "systems sz tab taipei talk taobao target tatamotors tatar tattoo tax taxi tc tci td tdk " +
    "team tech technology tel temasek tennis teva tf tg th thd theater theatre tiaa tickets " +
    "tienda tips tires tirol tj tjmaxx tjx tk tkmaxx tl tm tmall tn to today tokyo tools top " +
    "toray toshiba total tours town toyota toys tr trade trading training travel travelers " +
    "travelersinsurance trust trv tt tube tui tunes tushu tv tvs tw tz ua ubank ubs ug uk " +
    "unicom university uno uol ups us uy uz va vacations vana vanguard vc ve vegas ventures " +
    "verisign versicherung vet vg vi viajes video vig viking villas vin vip virgin visa vision " +
    "viva vivo vlaanderen vn vodka volvo vote voting voto voyage vu wales walmart walter wang " +
    "wanggou watch watches weather weatherchannel web webcam weber website wed wedding weibo " +
    "weir wf whoswho wien wiki williamhill win windows wine winners wme woodside work works " +
    "world wow ws wtc wtf xbox xerox xin xxx xyz yachts yahoo yamaxun yandex ye yodobashi yoga " +
    "yokohama you youtube yt yun za zappos zara zero zip zm zone zuerich zw "
  ).split(" ");

  function digits(v) {
    // Arabic and Persian digits become 0-9
    return v.replace(/[\u0660-\u0669\u06f0-\u06f9]/g, function (c) {
      return String(c.charCodeAt(0) & 15);
    });
  }
  function text(v) {
    return String(v === undefined || v === null ? "" : v).trim();
  }
  function letters(v) {
    return (v.match(/\p{L}/gu) || []).length;
  }

  // ---------- money, counted in cents: null when empty, NaN when not an amount
  function cents(v) {
    v = text(v);
    if (!v) return null;
    return /^(\d+\.?\d{0,2}|\.\d{1,2})$/.test(v)
      ? Math.round(Number(v) * 100)
      : NaN;
  }
  function amount(c) {
    return c % 100 ? (c / 100).toFixed(2) : String(c / 100);
  }
  function money(v, what) {
    v = text(v);
    if (!v) return "";
    if (/[^\d.]/.test(v)) return what + " can only have numbers, like 150";
    if (!/\d/.test(v)) return what + " has no number, only a point";
    if (v.split(".").length > 2)
      return what + " has more than one point. Write it like 150.50";
    if (/\.\d{3,}$/.test(v))
      return what + " can only have 2 digits after the point, like 150.50";
    if (cents(v) >= 10000000)
      return what + " is too big, the most is 99999.99. Check the digits";
    return "";
  }
  function balance(d) {
    var p = cents(d.price),
      dep = cents(d.deposit) || 0;
    if (money(d.price, "") || money(d.deposit, "") || p === null || dep > p)
      return "";
    return amount(p - dep);
  }

  // ---------- names
  // only words typed all in small letters get a capital, so McDonald, DeShawn
  // and small family-name words such as "de la" stay as the customer typed them
  var SMALL_WORDS =
    /^(de|del|della|der|den|di|da|dos|du|la|las|le|los|van|von|y|e|al|el|bin|bint|ibn|ter|ten)$/;
  function tidyName(v) {
    return (
      text(v)
        .replace(/[\u2018\u2019\u0060\u00b4]/g, "'")
        .replace(/[\u2010-\u2015]/g, "-")
        // the iPad turns two spaces into a full stop, "John. Smith"
        .replace(/([\p{L}\p{M}]{3,})\.+/gu, "$1")
        .trim()
        .split(/\s+/)
        .map(function (w, i) {
          if (w !== w.toLowerCase() || (i && SMALL_WORDS.test(w))) return w;
          return w.replace(
            /(^o'|^|-o'|-)([\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}])/gu,
            function (m) {
              return m.toUpperCase();
            },
          );
        })
        .join(" ")
    );
  }
  function nameLetters(v, what) {
    var odd = v.match(/[^\p{L}\p{M} .'-]/u);
    if (odd) return what + ' can only have letters. Remove "' + odd[0] + '"';
    if (v.length > 80) return what + " is too long, the most is 80 letters";
    var again = v.match(/(\p{L})\1\1/iu);
    if (again && !/^i+$/i.test(again[0]))
      return what + ' has "' + again[0] + '" in it. Check the spelling';
    if (/[-'.]{2}/.test(v) || /(^|\s)[-'.]|[-'](\s|$)/.test(v))
      return what + " has a - or ' or . in the wrong place";
    return "";
  }
  function fullName(v, who) {
    v = text(v);
    if (!v) return "Enter " + who + " first and last name";
    var e = nameLetters(v, "The name");
    if (e) return e;
    var words = v.split(/\s+/);
    if (words.length < 2)
      return (
        'The last name is missing. Enter first and last name, not only "' +
        v +
        '"'
      );
    // an initial is not a full name (one sign can be a full name in other scripts)
    if (/^\p{Script=Latin}\.?$/u.test(words[0]))
      return 'Write the full first name, not only "' + words[0] + '"';
    var last = words[words.length - 1];
    if (/^\p{Script=Latin}\.?$/u.test(last))
      return 'Write the full last name, not only "' + last + '"';
    if (words.length === 2 && /^(jr|sr|ii|iii|iv)\.?$/i.test(last))
      return 'The last name is missing before "' + last + '"';
    return "";
  }

  // ---------- phone, 10 digits without the 1 of the country code
  function phoneDigits(v) {
    return digits(text(v)).replace(/\D/g, "").replace(/^1/, "");
  }
  function phone(v) {
    v = digits(text(v));
    if (!v) return "Enter the phone number";
    var odd = v.match(/[^\d()+. -]/);
    if (odd)
      return 'The phone number can only have numbers. Remove "' + odd[0] + '"';
    if (/^\(?(\+(?!\s*1)|00)/.test(v))
      return "Only US phone numbers work here: 10 digits, like (586) 555-1234";
    var n = phoneDigits(v);
    if (!n) return "Enter the phone number, 10 digits";
    if (n.length < 10)
      return (
        "The phone number is too short: it has " +
        n.length +
        (n.length === 1 ? " digit" : " digits") +
        ", it needs 10"
      );
    if (n.length > 10)
      return (
        "The phone number is too long: it has " +
        n.length +
        " digits, it needs 10"
      );
    if (/^(\d)\1+$/.test(n)) return "This is not a real phone number";
    if (/^([01]|[2-9]11)/.test(n))
      return (
        "There is no US area code " +
        n.slice(0, 3) +
        ". Check the first 3 digits"
      );
    if (/^...([01]|[2-9]11)/.test(n))
      return (
        "A US phone number cannot have " +
        n.slice(3, 6) +
        " after the area code. Check the digits"
      );
    return "";
  }
  function tidyPhone(v) {
    var n = phoneDigits(v);
    return n.length === 10 && !/^\(?(\+(?!\s*1)|00)/.test(digits(text(v)))
      ? "(" + n.slice(0, 3) + ") " + n.slice(3, 6) + "-" + n.slice(6)
      : text(v);
  }

  // ---------- email
  var MAILS = {
    gmail: "com",
    yahoo: "com",
    hotmail: "com",
    outlook: "com",
    icloud: "com",
    comcast: "net",
    sbcglobal: "net",
  };
  // real providers whose names are close to the ones above
  var REAL = /^(mail|ymail|email|gmx|cloud|grail)$/;
  // yahoo.ca, hotmail.co.uk and outlook.fr are real too
  var ABROAD =
    /^(yahoo|hotmail|outlook)\.(com?\.[a-z]{2}|(?!co$|cm$|om$)[a-z]{2})$/;
  var KEYS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];
  function near(a, b) {
    if (/[aeiou]/.test(a) && /[aeiou]/.test(b)) return true;
    var p = [a, b].map(function (c) {
      for (var r = 0; r < 3; r++)
        if (KEYS[r].indexOf(c) >= 0) return [r, KEYS[r].indexOf(c)];
      return [9, 99];
    });
    return Math.abs(p[0][0] - p[1][0]) <= 1 && Math.abs(p[0][1] - p[1][1]) <= 1;
  }
  // how many slips of a finger are between two words
  function slips(a, b) {
    var t = [],
      i,
      j;
    for (i = 0; i <= a.length; i++) {
      t[i] = [i];
      for (j = 1; j <= b.length; j++) {
        if (!i) {
          t[i][j] = j;
          continue;
        }
        var x = a[i - 1],
          y = b[j - 1];
        t[i][j] = Math.min(
          t[i - 1][j] + 1,
          t[i][j - 1] + 1,
          t[i - 1][j - 1] + (x === y ? 0 : near(x, y) ? 1 : 2.5),
        );
        if (i > 1 && j > 1 && x === b[j - 2] && a[i - 2] === y)
          t[i][j] = Math.min(t[i][j], t[i - 2][j - 2] + 1);
      }
    }
    return t[a.length][b.length];
  }
  function realHost(host) {
    var dot = host.indexOf("."),
      label = host.slice(0, dot),
      rest = host.slice(dot + 1),
      real = ENDINGS.indexOf(rest.split(".").pop()) >= 0,
      odd = !real || /^(co|cm|om)$/.test(rest);
    if (ABROAD.test(host)) return host;
    if (!REAL.test(label) && (odd || /^(com|net|org)$/.test(rest)))
      for (var k in MAILS) {
        var s = slips(label, k);
        // comcast.com and the like are real companies
        if (s === 0 && !odd && MAILS[k] === "net") return host;
        if (
          s <= 1 ||
          (s <= 2 &&
            label[0] === k[0] &&
            (label.length > 3 || k.indexOf(label) === 0))
        )
          return k + "." + MAILS[k];
      }
    if (!real || /^(cm|om)$/.test(rest)) {
      var end = rest.split(".").pop(),
        better = ["com", "net", "org", "edu", "gov"].filter(function (e) {
          return slips(end, e) <= 1 || end.indexOf(e) === 0;
        })[0];
      if (better) return host.slice(0, host.length - end.length) + better;
    }
    return host;
  }
  // the message, and the corrected address when there is a likely one
  function email(v) {
    v = text(v);
    function no(error, fix) {
      return { error: error, fix: fix || "" };
    }
    if (!v) return no("");
    if (/\s/.test(v)) return no("The email cannot have a space in it");
    var parts = v.split("@");
    if (parts.length < 2) return no("The email is missing the @ sign");
    if (parts.length > 2) return no("The email has more than one @ sign");
    var user = parts[0],
      host = parts[1].toLowerCase();
    if (!user) return no("The email is missing the name before the @");
    if (!host)
      return no("The email is missing the part after the @, like gmail.com");
    var odd =
      user.match(/[^A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]/u) ||
      host.match(/[^a-z0-9.-]/u);
    if (odd) return no('The email cannot have "' + odd[0] + '" in it');
    if (v.indexOf("..") >= 0) return no("The email has two dots in a row");
    if (/^\.|\.$/.test(user))
      return no("The part before the @ cannot start or end with a dot");
    if (host[0] === ".") return no("Remove the dot right after the @");
    if (/\.$/.test(host)) return no("The email cannot end with a dot");
    if (host.indexOf(".") < 0) {
      var guess = realHost(host + ".com");
      return no(
        'The email ending is missing after "' + host + '", like .com',
        /^(gmail|yahoo|hotmail|outlook|icloud)\.com$/.test(guess)
          ? user + "@" + guess
          : "",
      );
    }
    if (/(^|\.)-|-(\.|$)/.test(host))
      return no("The part after the @ has a - in the wrong place");
    if (user.length > 64 || v.length > 254) return no("The email is too long");
    var better = realHost(host);
    if (better !== host)
      return no(
        '"' + host + '" is not right. Did you mean ' + better + "?",
        user + "@" + better,
      );
    var end = host.split(".").pop();
    if (ENDINGS.indexOf(end) < 0)
      return no('".' + end + '" is not a real email ending. Check the end');
    if (host === "gmail.com" && /[^A-Za-z0-9.+]/.test(user))
      return no(
        'A Gmail address cannot have "' +
          user.match(/[^A-Za-z0-9.+]/)[0] +
          '" before the @',
      );
    return no("");
  }

  // ---------- dates, written as yyyy-mm-dd
  function dayNumber(v) {
    var p = String(v).split("-").map(Number);
    var t = Date.UTC(p[0], p[1] - 1, p[2]);
    // 31 February and the like are not days
    return /^\d{4}-\d\d-\d\d$/.test(v) &&
      new Date(t).getUTCMonth() === p[1] - 1 &&
      new Date(t).getUTCDate() === p[2]
      ? t / 86400000
      : NaN;
  }
  function ageOn(dob, today) {
    var a = dob.split("-").map(Number),
      b = today.split("-").map(Number);
    return (
      b[0] - a[0] - (b[1] < a[1] || (b[1] === a[1] && b[2] < a[2]) ? 1 : 0)
    );
  }
  function dob(v, today) {
    v = text(v);
    if (!v) return "Enter the date of birth";
    if (isNaN(dayNumber(v))) return "The date of birth is not a real date";
    if (v === today) return "This is today's date. Enter the date of birth";
    if (v > today) return "The date of birth cannot be in the future";
    var a = ageOn(v, today);
    if (a < 1)
      return "This date makes the age less than 1 year. Check the year";
    if (a > 120) return "This date makes the age " + a + ". Check the year";
    return "";
  }
  function appointment(v, today) {
    v = text(v);
    if (!v) return "";
    var gap = dayNumber(v) - dayNumber(today);
    if (isNaN(gap)) return "The appointment date is not a real date";
    if (gap < 0) return "The appointment date is in the past";
    if (gap > 366)
      return "The appointment date is more than a year away. Check the year";
    return "";
  }

  // one line for each field: gets all the answers and today's date, gives the
  // message for the mistake, or "" when the answer is right
  var check = {
    appointment_date: function (d, today) {
      return appointment(d.appointment_date, today);
    },
    artist: function (d) {
      var v = text(d.artist);
      if (!v) return "";
      return (
        nameLetters(v, "The artist name") ||
        (letters(v) < 2 ? "Write the artist name, not one letter" : "")
      );
    },
    price: function (d) {
      return (
        money(d.price, "The price") ||
        (!text(d.price) && text(d.deposit)
          ? "Enter the price too, because there is a deposit"
          : "")
      );
    },
    service: function (d) {
      var v = text(d.service);
      if (!v) return "";
      if (letters(v) < 2)
        return "Describe the service in words, like Rose tattoo";
      return v.length > 300 ? "The description is too long" : "";
    },
    deposit: function (d) {
      var e = money(d.deposit, "The deposit");
      if (e || money(d.price, "")) return e;
      var p = cents(d.price),
        dep = cents(d.deposit);
      return p !== null && dep !== null && dep > p
        ? "The deposit (" +
            amount(dep) +
            ") is more than the price (" +
            amount(p) +
            ")"
        : "";
    },
    name: function (d) {
      return fullName(d.name, "your");
    },
    address: function (d) {
      var v = digits(text(d.address));
      if (!v) return "Enter the address";
      // a city, an area or a ZIP code is enough: some customers do not give their home
      if (letters(v) < 2 && !/^\d{5}(-\d{4})?$/.test(v))
        return "Write at least the city or area, like Chesterfield";
      return v.length > 200 ? "The address is too long" : "";
    },
    dob: function (d, today) {
      return dob(d.dob, today);
    },
    phone: function (d) {
      return phone(d.phone);
    },
    email: function (d) {
      return email(d.email).error;
    },
    may_contact: function (d) {
      return yesNo(d.may_contact);
    },
    guardian_name: function (d) {
      return fullName(d.guardian_name, "the parent or guardian's");
    },
  };
  function yesNo(v) {
    return v === "Y" || v === "N" ? "" : "Choose Y or N";
  }

  function tidyMoney(v) {
    v = digits(text(v))
      .replace(/\u066b/g, ".")
      .replace(/[$,\s]/g, "");
    return money(v, "") || !v ? v : amount(cents(v));
  }
  function same(v) {
    return text(v).replace(/\s+/g, " ");
  }
  return {
    check: check,
    // puts a finished answer in its final shape
    tidy: {
      artist: tidyName,
      price: tidyMoney,
      service: same,
      deposit: tidyMoney,
      name: tidyName,
      address: same,
      phone: tidyPhone,
      email: text,
      guardian_name: tidyName,
    },
    yesNo: yesNo,
    balance: balance,
    ageOn: ageOn,
    dayNumber: dayNumber,
    phoneDigits: phoneDigits,
    digits: digits,
    emailFix: function (v) {
      return email(v).fix;
    },
  };
})();
