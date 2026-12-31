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
