/* Place names to region codes, so a headline can be pinned to a region on the market map.
   "us" and "india" are built in; an engine adds or overrides names in config.places. */

const US_STATES = { Alabama: "AL", Alaska: "AK", Arizona: "AZ", Arkansas: "AR", California: "CA", Colorado: "CO", Connecticut: "CT", Delaware: "DE", Florida: "FL", Georgia: "GA", Hawaii: "HI", Idaho: "ID", Illinois: "IL", Indiana: "IN", Iowa: "IA", Kansas: "KS", Kentucky: "KY", Louisiana: "LA", Maine: "ME", Maryland: "MD", Massachusetts: "MA", Michigan: "MI", Minnesota: "MN", Mississippi: "MS", Missouri: "MO", Montana: "MT", Nebraska: "NE", Nevada: "NV", "New Hampshire": "NH", "New Jersey": "NJ", "New Mexico": "NM", "New York": "NY", "North Carolina": "NC", "North Dakota": "ND", Ohio: "OH", Oklahoma: "OK", Oregon: "OR", Pennsylvania: "PA", "Rhode Island": "RI", "South Carolina": "SC", "South Dakota": "SD", Tennessee: "TN", Texas: "TX", Utah: "UT", Vermont: "VT", Virginia: "VA", "West Virginia": "WV", Wisconsin: "WI", Wyoming: "WY" };
const US_CITIES = { "Wichita Falls": "TX", "West Palm": "FL", "Palm Beach": "FL", "Disney World": "FL", "Port Washington": "WI", "St. Paul": "MN", "Twin Cities": "MN", "Silicon Valley": "CA", "Bay Area": "CA", "New York City": "NY", "Long Island": "NY", "Jersey City": "NJ", "San Francisco": "CA", "Los Angeles": "CA", "San Diego": "CA", "San Jose": "CA", "Santa Monica": "CA", "Long Beach": "CA", "San Antonio": "TX", "Fort Worth": "TX", "Salt Lake": "UT", "Las Vegas": "NV", "St. Louis": "MO", "Kansas City": "MO", "Des Moines": "IA", NYC: "NY", Manhattan: "NY", Brooklyn: "NY", Queens: "NY", Bronx: "NY", Chicago: "IL", Boston: "MA", Philadelphia: "PA", Pittsburgh: "PA", Seattle: "WA", Spokane: "WA", Portland: "OR", Sacramento: "CA", Oakland: "CA", Fresno: "CA", Honolulu: "HI", Dallas: "TX", Houston: "TX", Austin: "TX", Phoenix: "AZ", Tucson: "AZ", Atlanta: "GA", Miami: "FL", Orlando: "FL", Tampa: "FL", Denver: "CO", Minneapolis: "MN", Detroit: "MI", Cleveland: "OH", Columbus: "OH", Cincinnati: "OH", Nashville: "TN", Memphis: "TN", Charlotte: "NC", Raleigh: "NC", Newark: "NJ", Baltimore: "MD", Milwaukee: "WI", Indianapolis: "IN", Richmond: "VA", Norfolk: "VA", Louisville: "KY", Tulsa: "OK", Omaha: "NE", Boise: "ID", Albuquerque: "NM", Anchorage: "AK" };

const IN_STATES = { "Andhra Pradesh": "AP", "Arunachal Pradesh": "AR", Assam: "AS", Bihar: "BR", Chhattisgarh: "CT", Goa: "GA", Gujarat: "GJ", Haryana: "HR", "Himachal Pradesh": "HP", Jharkhand: "JH", Karnataka: "KA", Kerala: "KL", "Madhya Pradesh": "MP", Maharashtra: "MH", Manipur: "MN", Meghalaya: "ML", Mizoram: "MZ", Nagaland: "NL", Odisha: "OD", Punjab: "PB", Rajasthan: "RJ", Sikkim: "SK", "Tamil Nadu": "TN", Telangana: "TG", Tripura: "TR", "Uttar Pradesh": "UP", Uttarakhand: "UT", "West Bengal": "WB", Delhi: "DL", "Jammu and Kashmir": "JK", Ladakh: "LA", Chandigarh: "CH", Puducherry: "PY" };
const IN_CITIES = { Mumbai: "MH", Bombay: "MH", Pune: "MH", Nagpur: "MH", Thane: "MH", "Navi Mumbai": "MH", "New Delhi": "DL", Bengaluru: "KA", Bangalore: "KA", Mysuru: "KA", Chennai: "TN", Coimbatore: "TN", Hyderabad: "TG", Kolkata: "WB", Calcutta: "WB", Ahmedabad: "GJ", Surat: "GJ", Vadodara: "GJ", "GIFT City": "GJ", Gurugram: "HR", Gurgaon: "HR", Faridabad: "HR", Noida: "UP", Lucknow: "UP", Kanpur: "UP", Jaipur: "RJ", Kochi: "KL", Thiruvananthapuram: "KL", Indore: "MP", Bhopal: "MP", Visakhapatnam: "AP", Vijayawada: "AP", Bhubaneswar: "OD", Patna: "BR", Ranchi: "JH", Raipur: "CT", Guwahati: "AS", Dehradun: "UT", Ludhiana: "PB", Amritsar: "PB", Mohali: "PB", Srinagar: "JK" };

const TABLES = { us: [US_CITIES, US_STATES], india: [IN_CITIES, IN_STATES] };

/* Longest names first, so "New York City" wins over "York" and "Navi Mumbai" over "Mumbai". */
export function placeFinder(type, extra = {}) {
  const [cities, states] = TABLES[type] || [{}, {}];
  const names = Object.entries(Object.assign({}, states, cities, extra)).sort((a, b) => b[0].length - a[0].length).map(([n, c]) => [new RegExp("\\b" + n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b"), c]);
  return text => {
    if (type === "us") {
      if (/Washington state/i.test(text)) return "WA";
      if (/Washington,? D\.?C\.?/i.test(text)) return "DC";
    }
    for (const [re, c] of names) if (re.test(text)) return c;
    return null;
  };
}
