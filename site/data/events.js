/* Events for the next 12 months. Dates and prices were read on each event's own page on 31 Dec 2026.
   A price that is not public is left out of the totals and said so. */
Object.assign(window.GTM.sources, {
  ev_dive: ["Healthcare Dive: top healthcare conferences of 2027", "https://www.healthcaredive.com/news/top-healthcare-conferences-2027/831809/"],
  ev_hbmaint: ["HBMA: 2027 International Conference", "https://www.hbma.org/content/education-events/2027-international-conference"],
  ev_hbmainn: ["HBMA: 2027 Innovation Conference", "https://www.hbma.org/content/education-events/2027-innovation-conference"],
  ev_hbmarc: ["HBMA: 2027 Revenue Cycle Conference", "https://www.hbma.org/content/2027-revenue-cycle-conference"],
  ev_mgma: ["MGMA: Financial Conference registration", "https://www.mgma.com/conferences/financial-conference/registration"],
  ev_nextech: ["Nextech: events", "https://www.nextech.com/events"],
  ev_hfma: ["HFMA: 2027 events", "https://www.hfma.org/2027-events/"],
  ev_vive: ["ViVE 2027", "https://hlth.com/events/vive/"],
  ev_histalk: ["HIStalk: guide to ViVE 2026", "https://histalk2.com/2026/02/21/histalks-guide-to-vive-2026/"],
  ev_aad: ["American Academy of Dermatology: 2027 annual meeting", "https://www.aad.org/member/meetings-education/am27"],
  ev_himss: ["HIMSS27: registration", "https://www.himssconference.com/register/"],
  ev_naatp: ["NAATP: upcoming events", "https://www.naatp.org/training/upcoming"],
  ev_momentum: ["ModMed MOMENTUM", "https://momentum.modmed.com/"],
  ev_hlth: ["HLTH USA 2027", "https://hlth.com/events/usa/"]
});
window.GTM.sourceGroups.push({ n: "Events", ids: Object.keys(window.GTM.sources).filter(k => k.startsWith("ev_")) });

Object.assign(window.GTM, {
  costs: { home: "us", travel: { us: 1800, india: 300, local: 100 }, build: 0, services: 0, freightUS: 0, freightIntl: 0, drayage: 0, collateral: 300, lightBuild: 1000, lightServices: 500 },
  costInputs: [["travel.us", "Travel per person, US ($)"], ["travel.india", "Travel per person, India ($)"], ["travel.local", "Local travel per person ($)"], ["collateral", "Print and demo material ($)"], ["lightBuild", "Small booth build ($)"], ["lightServices", "Show services ($)"]],
  costNote: "Travel and booth build are planning defaults, not quotes. Pass and booth prices are used only where the organiser publishes them.",
  modes: { exhibit_light: "Small booth", walk: "Walk the floor", speak: "Speak", apply: "Apply", monitor: "Watch", skip: "Skip" },

  events: [
    { id: "ces", n: "CES Digital Health Summit", short: "CES", start: "2027-01-06", end: "2027-01-09", city: "Las Vegas, NV", reg: "us", fit: 1, mode: "skip", people: 0, travel: "us", lens: "wrong",
      why: "Consumer health devices. Nobody here signs for an EHR connection.", aud: "Consumer technology, wearables, retail.", cost: "Not priced, because the plan is to skip it.", src: ["ev_dive"] },
    { id: "jpm", n: "J.P. Morgan Healthcare Conference week", short: "JPM week", start: "2027-01-11", end: "2027-01-14", city: "San Francisco, CA", reg: "us", fit: 3, mode: "walk", people: 1, travel: "local", lens: "build",
      why: "Health AI founders are in one city for four days. Skip the conference and book coffees with the 20 accounts based there.", aud: "Founders, investors, health executives.", cost: "The main conference is invitation only. Meetings outside it are free.", src: ["ev_dive"] },
    { id: "hbmaint", n: "HBMA International Conference", short: "HBMA Chennai", label: "HBMA", start: "2027-02-18", end: "2027-02-19", city: "Chennai, India", reg: "in", fit: 5, mode: "walk", people: 2, travel: "india", top: true, lens: "portal",
      why: "US medical billing leaders and their India delivery teams in one hotel, with sessions on automation and on HIPAA for offshore work. It is a short flight from Gurugram.",
      aud: "Members of the US billing association and offshore revenue cycle firms.", cost: "Held at the ITC Grand Chola with an exhibit hall. No attendee or sponsor price is published, so passes are not in the total.",
      dl: [["2027-01-15", "Ask HBMA for pass and sponsor prices"], ["2027-02-01", "Book meetings with billing companies attending"]], src: ["ev_hbmaint"] },
    { id: "mgmafin", n: "MGMA Financial Conference", short: "MGMA Financial", start: "2027-03-04", end: "2027-03-06", city: "Atlanta, GA", reg: "us", fit: 2, mode: "monitor", people: 0, travel: "us", pass: 1399, lens: "watch",
      why: "Practice finance leaders. They feel the problem but buy software that already solves it.", aud: "Practice administrators and finance leads.", cost: "Vendors and other non providers pay $1,399 through 7 Jan, then $1,599, then $1,799.", src: ["ev_mgma"] },
    { id: "nextech", n: "Nextech EDGE", short: "Nextech EDGE", start: "2027-03-04", end: "2027-03-06", city: "Orlando, FL", reg: "us", fit: 2, mode: "monitor", people: 0, travel: "us", lens: "ehr",
      why: "User meeting of an EHR that Tross does not list yet. Go once a Nextech connector is live.", aud: "Eye care, dermatology and plastic surgery practices, plus Nextech partners.", cost: "No price for vendors found.", src: ["ev_nextech"] },
    { id: "hbmainn", n: "HBMA Innovation Conference", short: "HBMA Innovation", start: "2027-03-08", end: "2027-03-10", city: "Colorado Springs, CO", reg: "us", fit: 4, mode: "walk", people: 1, travel: "us", pass: 1099, cond: true, lens: "portal",
      why: "Owners of US billing companies. Go only if Chennai produces pilots, because it is the same association.", aud: "Billing company owners and executives.", cost: "Non members pay $1,099 through 15 Jan, $1,199 through 4 Mar, $1,449 on site.",
      dl: [["2027-01-15", "HBMA Innovation early price ends"]], src: ["ev_hbmainn"] },
    { id: "hfmarc", n: "HFMA Revenue Cycle Conference", short: "HFMA Revenue Cycle", start: "2027-03-10", end: "2027-03-12", city: "Orlando, FL", reg: "us", fit: 2, mode: "monitor", people: 0, travel: "us", lens: "watch",
      why: "Mostly hospital finance teams, many of them on Epic, where Tross lists no connector.", aud: "Hospital revenue cycle leaders.", cost: "Vendor access is sold through sponsorship.", src: ["ev_hfma"] },
    { id: "vive", n: "ViVE", start: "2027-03-14", end: "2027-03-17", city: "Nashville, TN", reg: "us", fit: 4, mode: "walk", people: 1, travel: "us", pass: 2295, lens: "build",
      why: "Digital health vendors rent the booths, and vendors are Tross's buyer. Walk the floor and ask each one which EHR it cannot connect.", aud: "Digital health vendors, health systems, payers, investors.",
      cost: "Vendor pass $2,295. No 2027 exhibitor list yet. HIStalk's 2026 guide, which covers only its own sponsors, names one of our accounts, Artera. Check the list before paying.",
      dl: [["2027-02-15", "Check the ViVE exhibitor list against the accounts, then buy the pass"]], src: ["ev_vive", "ev_histalk"] },
    { id: "aad", n: "American Academy of Dermatology annual meeting", short: "AAD", start: "2027-03-19", end: "2027-03-23", city: "San Francisco, CA", reg: "us", fit: 3, mode: "walk", people: 1, travel: "local", lens: "ehr",
      why: "Tross already has EZDerm live. Dermatology scribes and front desk tools show here.", aud: "Dermatologists and 300+ exhibitors.", cost: "Exhibit pass price for vendors not found.", src: ["ev_aad"] },
    { id: "himss", n: "HIMSS27", start: "2027-04-05", end: "2027-04-08", city: "Chicago, IL", reg: "us", fit: 3, mode: "monitor", people: 0, travel: "us", pass: 1295, lens: "build",
      why: "The biggest health IT floor, three weeks after ViVE and with many of the same vendors. Pick one, and ViVE has more startups.", aud: "Health systems, health IT vendors, government.", cost: "Exhibit hall only: $1,295 through 8 Jan, then $1,395.",
      dl: [["2027-01-08", "HIMSS27 hall pass goes from $1,295 to $1,395"]], src: ["ev_himss"] },
    { id: "dhis", n: "Digital Healthcare Innovation Summit East", short: "DHIS East", start: "2027-04-26", end: "2027-04-27", city: "Boston, MA", reg: "us", fit: 2, mode: "monitor", people: 0, travel: "us", lens: "watch",
      why: "Investors and founders. Useful for the next raise more than for customers.", aud: "Investors, founders, health plan innovation teams.", cost: "Not priced here.", src: ["ev_dive"] },
    { id: "naatp", n: "NAATP National", short: "NAATP", start: "2027-05-23", end: "2027-05-25", city: "Washington, DC", reg: "us", fit: 2, mode: "monitor", people: 0, travel: "us", lens: "ehr",
      why: "Addiction treatment providers. Watch which AI vendors sponsor it, since Tross has Netsmart and TherapyNotes.", aud: "Treatment centre owners and operators.", cost: "Vendor price not found.", src: ["ev_naatp"] },
    { id: "hfmaannual", n: "HFMA Annual Conference", short: "HFMA Annual", start: "2027-06-27", end: "2027-06-30", city: "Denver, CO", reg: "us", fit: 2, mode: "monitor", people: 0, travel: "us", lens: "watch",
      why: "Hospital finance again. Read the exhibitor list for billing vendors, then write to them.", aud: "Hospital finance leaders and revenue cycle vendors.", cost: "Vendor access is sold through sponsorship.", src: ["ev_hfma", "ev_dive"] },
    { id: "hbmarc", n: "HBMA Revenue Cycle Conference", short: "HBMA Anaheim", start: "2027-08-23", end: "2027-08-25", city: "Anaheim, CA", reg: "us", fit: 5, mode: "exhibit_light", people: 2, travel: "us", cond: true, lens: "portal",
      why: "Owners and executives of billing companies, with at most 60 exhibitors. Take a table once one claim status pilot has numbers to show.", aud: "Owners, executives and managers. HBMA plans for 200, with room for 350.", cost: "Booth price not read, so it is not in the total.",
      dl: [["2027-05-31", "Decide on the HBMA Anaheim table"], ["2027-07-26", "HBMA Anaheim room block ends"]], src: ["ev_hbmarc"] },
    { id: "momentum", n: "ModMed MOMENTUM", short: "MOMENTUM", start: "2027-09-24", end: "2027-09-26", city: "Orlando, FL", reg: "us", fit: 3, mode: "monitor", people: 0, travel: "us", lens: "ehr",
      why: "18 accounts name ModMed. Tross lists it in its FAQ but not on its integrations page. Go once that is settled.", aud: "Specialty practices on ModMed and its partners.", cost: "Vendor price not found.", src: ["ev_momentum"] },
    { id: "hlthusa", n: "HLTH USA", start: "2027-10-17", end: "2027-10-20", city: "Las Vegas, NV", reg: "us", fit: 4, mode: "exhibit_light", people: 2, travel: "us", cond: true, lens: "build",
      why: "Tross had a booth here in Nov 2026. Go back only if that booth opened pilots within 60 days.", aud: "12,250+ people: digital health, payers, providers, investors.", cost: "Booth price not public, so it is not in the total.",
      dl: [["2027-01-18", "Count pilots opened from the HLTH 2026 booth"]], src: ["ev_hlth", "hlth26"] }
  ],
  awards: [],
  later: [
    ["athenahealth Thrive", "2027 dates not announced. The 2026 edition ran in Nashville in November. Tross has athenahealth live.", "ev_dive"]
  ],
  eventScore: { cpq: [300, 900], ratio: [8, 3], pilots: 2, qcs: 12, pipeline: 100000 }
});
