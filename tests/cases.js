// Every answer that must be refused, with its exact message, and every answer that
// must be accepted, with its final shape. The rules, the script and the page are all
// tested with this one list. "today" is 2026-12-31 for the rules tests.
const long = (n, c = "ab ") => c.repeat(n);
module.exports = {
  // field: { bad: [[typed, message]], good: [[typed, final shape]] }
  name: {
    bad: [
      ["", "Enter your first and last name"],
      ["   ", "Enter your first and last name"],
      [
        "John",
        'The last name is missing. Enter first and last name, not only "John"',
      ],
      ["John S", 'Write the full last name, not only "S"'],
      ["John S.", 'Write the full last name, not only "S."'],
      ["J Smith", 'Write the full first name, not only "J"'],
      ["John Jr", 'The last name is missing before "Jr"'],
      ["John III", 'The last name is missing before "III"'],
      ["Johnnn Smith", 'The name has "nnn" in it. Check the spelling'],
      ["aaa bbb", 'The name has "Aaa" in it. Check the spelling'],
      ["-John Smith", "The name has a - or ' or . in the wrong place"],
      ["John Smith-", "The name has a - or ' or . in the wrong place"],
      ["John -- Smith", "The name has a - or ' or . in the wrong place"],
      ["John .", "The name has a - or ' or . in the wrong place"],
      [long(40), "The name is too long, the most is 80 letters"],
    ],
    good: [
      ["john smith", "John Smith"],
      ["  john   smith  ", "John Smith"],
      ["JOHN SMITH", "JOHN SMITH"],
      ["ronald McDonald", "Ronald McDonald"],
      ["deShawn lee", "deShawn Lee"],
      ["shaun o'brien", "Shaun O'Brien"],
      ["shaun o’brien", "Shaun O'Brien"],
      ["anne-marie smith–jones", "Anne-Marie Smith-Jones"],
      ["maria de la cruz", "Maria de la Cruz"],
      ["josé muñoz", "José Muñoz"],
      ["john q. smith jr.", "John Q. Smith Jr."],
      ["John Smith III", "John Smith III"],
      ["John. Smith", "John Smith"],
      ["li na", "Li Na"],
      ["ng vo", "Ng Vo"],
      ["محمد خوري", "محمد خوري"],
      ["李 明", "李 明"],
    ],
  },
  artist: {
    bad: [
      ["z", "Write the artist name, not one letter"],
      ["Zzzed", 'The artist name has "Zzz" in it. Check the spelling'],
      ["-", "The artist name has a - or ' or . in the wrong place"],
      [long(40), "The artist name is too long, the most is 80 letters"],
    ],
    good: [
      ["", ""],
      ["zeyad", "Zeyad"],
      ["sam o'neil", "Sam O'Neil"],
      ["DJ", "DJ"],
    ],
  },
  price: {
    bad: [
      ["1.2.3", "The price has more than one point. Write it like 150.50"],
      [
        "12.345",
        "The price can only have 2 digits after the point, like 150.50",
      ],
      [".", "The price has no number, only a point"],
      [
        "100000",
        "The price is too big, the most is 99999.99. Check the digits",
      ],
    ],
    good: [
      ["", ""],
      ["150", "150"],
      ["150.5", "150.50"],
      ["150.", "150"],
      [".5", "0.50"],
      ["007", "7"],
      ["0", "0"],
      ["$1,200.50", "1200.50"],
      ["99999.99", "99999.99"],
      ["١٥٠", "150"],
      ["١٥٠٫٥", "150.50"],
      [" 1 200 ", "1200"],
    ],
  },
  service: {
    bad: [
      ["14", "Describe the service in words, like Rose tattoo"],
      ["x", "Describe the service in words, like Rose tattoo"],
      ["!!!", "Describe the service in words, like Rose tattoo"],
      [long(101), "The description is too long"],
    ],
    good: [
      ["", ""],
      ["Rose #2, 3x4 in", "Rose #2, 3x4 in"],
      ["  nose   piercing ", "nose piercing"],
      ["وشم", "وشم"],
    ],
  },
  address: {
    bad: [
      ["", "Enter the address"],
      ["  ", "Enter the address"],
      ["123", "Write at least the city or area, like Chesterfield"],
      ["12 A", "Write at least the city or area, like Chesterfield"],
      ["#", "Write at least the city or area, like Chesterfield"],
      ["4805", "Write at least the city or area, like Chesterfield"],
      ["1 " + long(70), "The address is too long"],
    ],
    good: [
      ["12 Main St", "12 Main St"],
      ["Chesterfield", "Chesterfield"],
      ["  Chesterfield,  MI ", "Chesterfield, MI"],
      ["Main Street", "Main Street"],
      ["48051", "48051"],
      ["48051-1234", "48051-1234"],
      ["عمان", "عمان"],
      ["12-B  Main St. #4", "12-B Main St. #4"],
      [
        "PO Box 77, Chesterfield, MI 48051",
        "PO Box 77, Chesterfield, MI 48051",
      ],
      ["شارع ١٢", "شارع ١٢"],
    ],
  },
  phone: {
    bad: [
      ["", "Enter the phone number"],
      ["()", "Enter the phone number, 10 digits"],
      ["5", "The phone number is too short: it has 1 digit, it needs 10"],
      [
        "586555123",
        "The phone number is too short: it has 9 digits, it needs 10",
      ],
      [
        "1586555123",
        "The phone number is too short: it has 9 digits, it needs 10",
      ],
      [
        "58655512345",
        "The phone number is too long: it has 11 digits, it needs 10",
      ],
      ["0790000000", "There is no US area code 079. Check the first 3 digits"],
      [
        "+962790000000",
        "Only US phone numbers work here: 10 digits, like (586) 555-1234",
      ],
      [
        "00962790000000",
        "Only US phone numbers work here: 10 digits, like (586) 555-1234",
      ],
      ["9115551234", "There is no US area code 911. Check the first 3 digits"],
      [
        "5861551234",
        "A US phone number cannot have 155 after the area code. Check the digits",
      ],
      [
        "5869111234",
        "A US phone number cannot have 911 after the area code. Check the digits",
      ],
      ["5555555555", "This is not a real phone number"],
    ],
    good: [
      ["5865551234", "(586) 555-1234"],
      ["15865551234", "(586) 555-1234"],
      ["+1 586-555-1234", "(586) 555-1234"],
      ["(586) 555-1234", "(586) 555-1234"],
      ["586.555.1234", "(586) 555-1234"],
      ["٥٨٦٥٥٥١٢٣٤", "(586) 555-1234"],
    ],
  },
  email: {
    bad: [
      [
        "john.smith@gma.com",
        '"gma.com" is not right. Did you mean gmail.com?',
        "john.smith@gmail.com",
      ],
      [
        "jo@gmial.com",
        '"gmial.com" is not right. Did you mean gmail.com?',
        "jo@gmail.com",
      ],
      [
        "jo@gmai.com",
        '"gmai.com" is not right. Did you mean gmail.com?',
        "jo@gmail.com",
      ],
      [
        "jo@gnail.com",
        '"gnail.com" is not right. Did you mean gmail.com?',
        "jo@gmail.com",
      ],
      [
        "jo@gmaill.com",
        '"gmaill.com" is not right. Did you mean gmail.com?',
        "jo@gmail.com",
      ],
      [
        "jo@gmail.con",
        '"gmail.con" is not right. Did you mean gmail.com?',
        "jo@gmail.com",
      ],
      [
        "jo@gmail.co",
        '"gmail.co" is not right. Did you mean gmail.com?',
        "jo@gmail.com",
      ],
      [
        "jo@gmail.net",
        '"gmail.net" is not right. Did you mean gmail.com?',
        "jo@gmail.com",
      ],
      [
        "jo@GMIAL.com",
        '"gmial.com" is not right. Did you mean gmail.com?',
        "jo@gmail.com",
      ],
      [
        "jo@yaho.com",
        '"yaho.com" is not right. Did you mean yahoo.com?',
        "jo@yahoo.com",
      ],
      [
        "jo@hotmial.com",
        '"hotmial.com" is not right. Did you mean hotmail.com?',
        "jo@hotmail.com",
      ],
      [
        "jo@outlok.com",
        '"outlok.com" is not right. Did you mean outlook.com?',
        "jo@outlook.com",
      ],
      [
        "jo@iclod.com",
        '"iclod.com" is not right. Did you mean icloud.com?',
        "jo@icloud.com",
      ],
      [
        "jo@comcast.con",
        '"comcast.con" is not right. Did you mean comcast.net?',
        "jo@comcast.net",
      ],
      [
        "jo@aol.con",
        '"aol.con" is not right. Did you mean aol.com?',
        "jo@aol.com",
      ],
      [
        "jo@shop.cmo",
        '"shop.cmo" is not right. Did you mean shop.com?',
        "jo@shop.com",
      ],
      ["jo@shop.zzz", '".zzz" is not a real email ending. Check the end', ""],
      [
        "jo@gmail",
        'The email ending is missing after "gmail", like .com',
        "jo@gmail.com",
      ],
      ["jo@shop", 'The email ending is missing after "shop", like .com', ""],
      ["jogmail.com", "The email is missing the @ sign", ""],
      ["jo@@gmail.com", "The email has more than one @ sign", ""],
      ["@gmail.com", "The email is missing the name before the @", ""],
      ["jo@", "The email is missing the part after the @, like gmail.com", ""],
      ["jo smith@gmail.com", "The email cannot have a space in it", ""],
      ["jo,s@gmail.com", 'The email cannot have "," in it', ""],
      ["أمير@gmail.com", 'The email cannot have "أ" in it', ""],
      ["jo@gm_ail.com", 'The email cannot have "_" in it', ""],
      ["jo..s@gmail.com", "The email has two dots in a row", ""],
      ["jo@gmail..com", "The email has two dots in a row", ""],
      [
        ".jo@gmail.com",
        "The part before the @ cannot start or end with a dot",
        "",
      ],
      [
        "jo.@gmail.com",
        "The part before the @ cannot start or end with a dot",
        "",
      ],
      ["jo@.gmail.com", "Remove the dot right after the @", ""],
      ["jo@gmail.com.", "The email cannot end with a dot", ""],
      ["jo@-shop.com", "The part after the @ has a - in the wrong place", ""],
      ["jo_s@gmail.com", 'A Gmail address cannot have "_" before the @', ""],
      ["a".repeat(65) + "@gmail.com", "The email is too long", ""],
    ],
    good: [
      "jo@gmail.com",
      "Jo.Smith+tattoo@Gmail.com",
      "jo@yahoo.com",
      "jo@yahoo.ca",
      "jo@yahoo.co.uk",
      "jo@ymail.com",
      "jo@mail.com",
      "jo@email.com",
      "jo@aol.com",
      "jo@live.com",
      "jo@msn.com",
      "jo@me.com",
      "jo@att.net",
      "jo@comcast.net",
      "jo@comcast.com",
      "jo@wowway.com",
      "jo@protonmail.com",
      "jo@gm.com",
      "jo@gmac.com",
      "jo@gmx.net",
      "jo@ford.com",
      "jo@umich.edu",
      "jo@michigan.gov",
      "jo@macomb.k12.mi.us",
      "jo_s@company.co",
      "jo-s@my-shop.xyz",
    ]
      .map((e) => [e, e])
      .concat([
        ["", ""],
        [" jo@gmail.com ", "jo@gmail.com"],
      ]),
  },
};
// the guardian's name follows the same rules as the customer's
module.exports.guardian_name = {
  good: module.exports.name.good,
  bad: module.exports.name.bad.map(([v, m]) => [
    v,
    m === "Enter your first and last name"
      ? "Enter the parent or guardian's first and last name"
      : m,
  ]),
};
// the deposit follows the price rules, with its own name in the message
module.exports.deposit = {
  good: module.exports.price.good.filter(
    ([, v]) => v === "" || Number(v) <= 99999,
  ),
  bad: module.exports.price.bad.map(([v, m]) => [
    v,
    m.replace("price", "deposit"),
  ]),
};
