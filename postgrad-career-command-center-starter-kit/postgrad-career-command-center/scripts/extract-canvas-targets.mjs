import fs from "node:fs";
import path from "node:path";
import process from "node:process";

const [, , canvasPathArg, outputPathArg] = process.argv;

if (!canvasPathArg || !outputPathArg) {
  console.error("Usage: node scripts/extract-canvas-targets.mjs <canvas-path> <output-ts-path>");
  process.exit(1);
}

const canvasPath = path.resolve(canvasPathArg);
const outputPath = path.resolve(outputPathArg);
const canvas = JSON.parse(fs.readFileSync(canvasPath, "utf8"));

const roleGroupName = "Best Fit Role Targets Inside Firms";
const priorityGroupName = "Apply Here First - Priority Shortlist";

const laneMap = {
  "Big National CRE Brokerages / Investment Sales": "Investment Sales; Brokerage; Capital Markets; Research",
  "Industrial Owners / REITs / Operators": "Industrial; Asset Management; Acquisitions",
  "Development Companies": "Development; Acquisitions; Asset Management",
  "Real Estate Private Equity / Investment Managers": "Acquisitions; Asset Management; Investment Analyst",
  "Capital Markets / Debt / Mortgage Banking": "Capital Markets; Debt & Structured Finance; Mortgage Banking",
  "Multifamily Owners / Developers / Operators": "Multifamily Investment Sales; Development; Asset Management",
  "Retail / Net Lease / Shopping Center Firms": "Retail Investment Sales; Net Lease; Asset Management",
  "Office Owners / Institutional Landlords": "Office; Asset Management; Leasing",
  "Data Centers / Infrastructure Real Estate": "Infrastructure Real Estate; Data Centers; Asset Management",
  "Hospitality / Gaming / Experiential Real Estate": "Hospitality; Experiential Real Estate; Asset Management",
  "Single-Family Rental / Build-to-Rent": "Build-to-Rent; SFR; Asset Management",
  "Land / Master-Planned Communities / Homebuilders": "Land / Development Sales; Master-Planned Communities; Homebuilding",
  "CRE Tech / Data / Research / Analytics": "CRE Data; Research Analyst; Analytics",
  "Construction / Owner's Rep / Project Management": "Owner's Rep; Project Management; Construction",
  "Family Office / Private Owner Style Firms": "Private Capital / Middle Market; Acquisitions; Asset Management"
};

const fitByGroup = {
  "Big National CRE Brokerages / Investment Sales": 84,
  "Industrial Owners / REITs / Operators": 86,
  "Development Companies": 82,
  "Real Estate Private Equity / Investment Managers": 81,
  "Capital Markets / Debt / Mortgage Banking": 85,
  "Multifamily Owners / Developers / Operators": 78,
  "Retail / Net Lease / Shopping Center Firms": 76,
  "Office Owners / Institutional Landlords": 73,
  "Data Centers / Infrastructure Real Estate": 77,
  "Hospitality / Gaming / Experiential Real Estate": 68,
  "Single-Family Rental / Build-to-Rent": 72,
  "Land / Master-Planned Communities / Homebuilders": 78,
  "CRE Tech / Data / Research / Analytics": 80,
  "Construction / Owner's Rep / Project Management": 66,
  "Family Office / Private Owner Style Firms": 79
};

const canonicalAliases = new Map([
  ["strive", "STRIVE Real Estate Group"],
  ["eastdil", "Eastdil Secured"],
  ["matthews", "Matthews Real Estate Investment Services"],
  ["stream realty", "Stream Realty Partners"],
  ["srs", "SRS Real Estate Partners"],
  ["stan johnson", "Stan Johnson Company"],
  ["eastgroup", "EastGroup Properties"],
  ["first industrial", "First Industrial Realty Trust"],
  ["centerpoint", "CenterPoint Properties"],
  ["scannell", "Scannell Properties"],
  ["panattoni", "Panattoni Development Company"],
  ["vantrust", "VanTrust Real Estate"],
  ["jpmorgan", "JPMorgan Chase Commercial Real Estate"],
  ["wells fargo", "Wells Fargo Commercial Real Estate"],
  ["bank of america", "Bank of America Commercial Real Estate"],
  ["pgim", "PGIM Real Estate"],
  ["metlife", "MetLife Investment Management"],
  ["new york life", "New York Life Real Estate Investors"],
  ["northwestern mutual", "Northwestern Mutual Real Estate"],
  ["blackstone", "Blackstone Real Estate"],
  ["brookfield", "Brookfield Asset Management"],
  ["starwood", "Starwood Capital Group"],
  ["ares", "Ares Management"],
  ["kkr", "KKR Real Estate"],
  ["apollo", "Apollo Global Management"],
  ["costar", "CoStar Group"],
  ["altus / argus", "Altus Group"],
  ["matthews net lease", "Matthews Real Estate Investment Services"],
  ["jll retail", "JLL"],
  ["cbre retail", "CBRE"],
  ["newmark retail", "Newmark"],
  ["colliers retail", "Colliers"],
  ["northmarq retail", "Northmarq"],
  ["kite realty", "Kite Realty Group"],
  ["phillips edison", "Phillips Edison & Company"],
  ["rangewater", "RangeWater Real Estate"],
  ["howard hughes corporation", "The Howard Hughes Corporation"],
  ["hines interests", "Hines"],
  ["hines industrial", "Hines"],
  ["hines multifamily", "Hines"],
  ["stream realty industrial", "Stream Realty Partners"],
  ["duke realty legacy teams / prologis", "Prologis"],
  ["black creek group / ares", "Ares Management"],
  ["rpt realty legacy / kimco", "Kimco Realty"],
  ["spirit realty legacy / realty income", "Realty Income"],
  ["vereit legacy / realty income", "Realty Income"],
  ["clayco / crg", "CRG"],
  ["altus group", "Altus Group"]
]);

function ascii(value) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

function normalize(value) {
  return ascii(value)
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\b(inc|llc|lp|l p|corporation|corp|company|co|group|the)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function slugFor(prefix, value) {
  return `${prefix}_${normalize(value).replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 58)}`;
}

function groupLabel(group) {
  return ascii(group.label || group.text || "").replace("—", "-");
}

function isInside(group, node) {
  return node.x >= group.x && node.y >= group.y && node.x + node.width <= group.x + group.width && node.y + node.height <= group.y + group.height;
}

function cleanItem(text) {
  const value = ascii(text).replace(/^#+\s*/, "").trim();
  if (!value || value.includes(" targets") || value.startsWith("Massive National") || value.startsWith("How to use")) {
    return "";
  }
  return value;
}

function priorityMatches(name, priorityNames) {
  const normalized = normalize(name);
  return priorityNames.some((priorityName) => {
    const priorityNorm = normalize(priorityName);
    if (!priorityNorm) return false;
    return normalized === priorityNorm || normalized.includes(priorityNorm) || priorityNorm.includes(normalized);
  });
}

const nodes = canvas.nodes || [];
const groups = nodes.filter((node) => node.type === "group");
const textNodes = nodes.filter((node) => node.type === "text");

const usefulGroups = groups
  .map((group) => ({ group, label: groupLabel(group) }))
  .filter(({ label }) => label && label !== "Expanded National Company Bank")
  .sort((left, right) => left.group.y - right.group.y || left.group.x - right.group.x);

const groupItems = new Map();
for (const { group, label } of usefulGroups) {
  const items = textNodes
    .filter((node) => isInside(group, node))
    .sort((left, right) => left.y - right.y || left.x - right.x)
    .map((node) => cleanItem(node.text || ""))
    .filter(Boolean);
  groupItems.set(label, items);
}

const priorityNames = (groupItems.get(priorityGroupName) || []).map((name) => canonicalAliases.get(normalize(name)) || name);
const companyByNorm = new Map();

for (const [label, items] of groupItems.entries()) {
  if (label === roleGroupName || label === priorityGroupName) {
    continue;
  }
  for (const item of items) {
    const canonical = canonicalAliases.get(normalize(item)) || item;
    const normalized = normalize(canonical);
    const existing = companyByNorm.get(normalized);
    const groupsForCompany = existing?.groups ?? [];
    if (!groupsForCompany.includes(label)) {
      groupsForCompany.push(label);
    }
    companyByNorm.set(normalized, {
      name: canonical,
      groups: groupsForCompany
    });
  }
}

const companies = Array.from(companyByNorm.values())
  .map((company) => {
    const primaryGroup = company.groups[0];
    const isPriority = priorityMatches(company.name, priorityNames);
    const roleLanes = Array.from(new Set(company.groups.flatMap((group) => (laneMap[group] || group).split(";").map((lane) => lane.trim())))).join("; ");
    const cityFocus = isPriority ? "DFW / National" : "National / market-dependent";
    const category = primaryGroup;
    const fitBase = fitByGroup[primaryGroup] || 72;
    const fitScore = Math.min(96, fitBase + (isPriority ? 8 : 0));
    return {
      id: slugFor("comp_canvas", company.name),
      name: company.name,
      category,
      priority: isPriority ? "A" : fitScore >= 82 ? "B" : "C",
      city_focus: cityFocus,
      role_lanes: roleLanes,
      status: isPriority ? "Target" : "Future Watchlist",
      fit_score: fitScore,
      next_action: isPriority ? "Research Dallas presence, add a warm contact, and decide application path." : "Research office presence and relevance before outreach.",
      notes: `Demo-safe company target from the old canvas bank. Appears in: ${company.groups.join("; ")}.`,
      source_group: company.groups.join("; "),
      source_note: "One-time extraction from Post_Grad_Job_Plan_Company_Bank.canvas."
    };
  })
  .sort((left, right) => {
    const priorityDelta = ["A", "B", "C", "Watchlist"].indexOf(left.priority) - ["A", "B", "C", "Watchlist"].indexOf(right.priority);
    return priorityDelta || right.fit_score - left.fit_score || left.name.localeCompare(right.name);
  });

const roleTargets = (groupItems.get(roleGroupName) || [])
  .map((title) => ({
    id: slugFor("role_canvas", title),
    title,
    lane: title.includes("Capital") || title.includes("Debt") ? "Capital Markets / Debt / Mortgage Banking" : title.includes("Research") || title.includes("Database") ? "CRE Tech / Data / Research / Analytics" : title.includes("Land") ? "Land / Master-Planned Communities / Homebuilders" : title.includes("Retail") ? "Retail / Net Lease / Shopping Center Firms" : title.includes("Multifamily") ? "Multifamily Owners / Developers / Operators" : "Big National CRE Brokerages / Investment Sales",
    priority: priorityMatches(title, priorityNames) || ["Industrial Investment Sales", "Capital Markets Analyst", "Debt & Structured Finance", "Research Analyst", "Brokerage Operations / Database Analyst"].includes(title) ? "A" : "B",
    status: "Target",
    target_company_id: null,
    notes: "Demo-safe role target from the old canvas bank. Use this as a lane to create applications, tasks, and contact coverage.",
    source_group: roleGroupName,
    source_note: "One-time extraction from Post_Grad_Job_Plan_Company_Bank.canvas."
  }));

const body = `// Generated by scripts/extract-canvas-targets.mjs from a one-time Obsidian canvas source.\n// Do not make the app read canvas files at runtime; these are static demo seed constants.\n\nexport type SeedCompanyTarget = {\n  id: string;\n  name: string;\n  category: string;\n  priority: string;\n  city_focus: string;\n  role_lanes: string;\n  status: string;\n  fit_score: number;\n  next_action: string;\n  notes: string;\n  source_group: string;\n  source_note: string;\n};\n\nexport type SeedRoleTarget = {\n  id: string;\n  title: string;\n  lane: string;\n  priority: string;\n  status: string;\n  target_company_id: string | null;\n  notes: string;\n  source_group: string;\n  source_note: string;\n};\n\nexport const canvasSeedCompanies: SeedCompanyTarget[] = ${JSON.stringify(companies, null, 2)};\n\nexport const canvasSeedRoleTargets: SeedRoleTarget[] = ${JSON.stringify(roleTargets, null, 2)};\n`;

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, body);

console.log(`Generated ${companies.length} companies and ${roleTargets.length} role targets at ${outputPath}`);
