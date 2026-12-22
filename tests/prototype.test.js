const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { spawnSync } = require("node:child_process");

const game = fs.readFileSync("game.js", "utf8");
const html = fs.readFileSync("index.html", "utf8");

test("game JavaScript parses without syntax errors", () => {
  const result = spawnSync(process.execPath, ["--check", "game.js"], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr || result.stdout);
});

test("all statically referenced UI ids exist in the HTML", () => {
  const ids = [...game.matchAll(/\$\("([A-Za-z][A-Za-z0-9_-]*)"\)/g)].map(m => m[1]);
  const missing = [...new Set(ids)].filter(id => id !== "newLifeBtn" && !html.includes('id="'+id+'"') && !html.includes("id='"+id+"'"));
  assert.deepEqual(missing, []);
});

test("event library contains 60 distinct scenario identifiers", () => {
  const base = [...game.matchAll(/\["(?:viral|model|client|rival|employee|platform|refund|funding|trend|security|burnout|mentor|supplier|word|acquisition)"/g)];
  const extra = [...game.matchAll(/\["extra_\d+"/g)];
  assert.equal(base.length, 15);
  assert.equal(extra.length, 45);
});

test("first-year story has 12 monthly beats", () => {
  assert.match(game, /const STORY_BEATS=\[/);
  assert.equal((game.match(/\["(?:第一份订单|家人的担心|是否辞职|第一个合作伙伴|产品方向争论|第一次大客户|生活被工作挤压|竞争加剧|招聘还是外包|融资邀请|重大挫折|年终选择)"/g) || []).length, 12);
});

test("life ending system has 12 endings and age-40 trigger", () => {
  assert.equal((game.match(/id:"(?:ai_tycoon|freedom|founder|solo|balanced|creator|comeback|burnout|insolvent|steady|family|innovator)"/g) || []).length, 12);
  assert.match(game, /s\.monthIndex>=216/);
});

test("fallback event choices cannot mint free cash", () => {
  assert.match(game, /EXTRA_EVENT_CARDS\.forEach\(card=>\{/);
  assert.match(game, /fallback\.cash=0/);
  assert.match(game, /fallback\.bizXp=Math\.max\(5/);
});

test("annual reports store period totals rather than lifetime totals", () => {
  assert.match(game, /revenue:s\.totalRevenue-prev\.revenueTotal/);
  assert.match(game, /expense:s\.totalExpense-prev\.expenseTotal/);
});

test("event and story choices apply debt and wellbeing effects", () => {
  assert.match(game, /if\(x\.debt\)s\.debt=Math\.max\(0,s\.debt\+x\.debt\)/);
  assert.match(game, /if\(x\.health\)s\.life\.health=/);
  assert.match(game, /if\(x\.family\)s\.life\.family=/);
  assert.match(game, /if\(x\.stress\)s\.life\.stress=/);
});

test("large time advances stop once the life ending is reached", () => {
  assert.match(game, /while\(remaining>0&&!s\.ending\)/);
});

test("company progression and fixed asset systems are wired into the game", () => {
  assert.match(game, /const COMPANY_LEVELS=\[/);
  assert.match(game, /const ASSET_CATALOG=\[/);
  assert.match(game, /function upgradeCompany\(\)/);
  assert.match(game, /function buyAsset\(id\)/);
  assert.match(game, /当前办公场景团队容量已满/);
  assert.match(game, /companyBonus=.*fixedAssets/);
});

test("company and asset management controls exist in the UI", () => {
  for (const id of ["companyLevel", "companyCapacity", "companyAssets", "upgradeCompany", "assetList"]) {
    assert.ok(html.includes('id="'+id+'"'), "missing UI id: " + id);
  }
});

test("property, mortgage, rental income and company equity systems exist", () => {
  assert.match(game, /const PROPERTY_CATALOG=\[/);
  assert.match(game, /function buyProperty\(id\)/);
  assert.match(game, /function raiseCapital\(\)/);
  assert.match(game, /function monthlyAssetSettlement\(\)/);
  assert.match(game, /偿还房贷本金/);
  assert.match(game, /房贷利息支出/);
  assert.match(game, /住宅租金收入/);
  assert.match(game, /companyValuation\(\)\*s\.shareholding\/100/);
});

test("personal wealth controls are present in the interface", () => {
  for (const id of ["wealthProperty", "propertyList", "companyValuation", "shareholding", "buyCapital"]) {
    assert.ok(html.includes('id="'+id+'"'), "missing UI id: " + id);
  }
});

test("multi-product catalog and launch flow are implemented", () => {
  assert.match(game, /const PRODUCT_CATALOG=\[/);
  assert.match(game, /function launchProduct\(id\)/);
  assert.match(game, /s\.products\.push/);
  assert.match(game, /s\.products\.forEach/);
  assert.match(game, /function companyValuation\(\).*s\.products/s);
});

test("dividend distribution is not classified as operating expense", () => {
  assert.match(game, /function distributeDividend\(\)/);
  assert.match(game, /cashMove\("公司分红总额",-amount\)/);
  assert.match(game, /cashMove\("创始人收到股东分红",founder\)/);
  assert.doesNotMatch(game, /tx\("股东分红支出"/);
});

test("product portfolio interface is wired", () => {
  for (const id of ["productPortfolio", "productCatalog", "dividendBtn"]) {
    assert.ok(html.includes('id="'+id+'"'), "missing UI id: " + id);
  }
});

test("business acquisition and AI equity investment systems exist", () => {
  assert.match(game, /function acquireRival\(index\)/);
  assert.match(game, /function investCompany\(id\)/);
  assert.match(game, /function sellInvestment\(id\)/);
  assert.match(game, /function updateInvestments\(\)/);
  assert.match(game, /s\.acquisitions\.forEach/);
});

test("acquisition and investment principal are balance-sheet movements, not operating expenses", () => {
  assert.match(game, /cashMove\("收购企业："/);
  assert.match(game, /cashMove\("投资AI企业："/);
  assert.doesNotMatch(game, /tx\("收购企业："/);
  assert.doesNotMatch(game, /tx\("投资AI企业："/);
});

test("investment and acquisition panels are wired in HTML", () => {
  for (const id of ["investmentList", "acquisitionList", "rivalList"]) {
    assert.ok(html.includes('id="'+id+'"'), "missing UI id: " + id);
  }
});

test("new and migrated saves initialize all portfolio and property fields", () => {
  assert.match(game, /products:\[\],acquisitions:\[\],investments:\[\],listedCompany:null/);
  assert.match(game, /s\.products=s\.products\|\|\[\]/);
  assert.match(game, /s\.acquisitions=s\.acquisitions\|\|\[\]/);
  assert.match(game, /s\.investments=s\.investments\|\|\[\]/);
  assert.match(game, /s\.property=s\.property\|\|null/);
});

test("IPO listing requires a minimum valuation and dilutes founder shares", () => {
  assert.match(game, /function launchIPO\(\)/);
  assert.match(game, /valuation<100000/);
  assert.match(game, /s\.shareholding=Math\.round\(s\.shareholding\*\.8/);
  assert.match(game, /function updateListedMarket\(\)/);
});

test("IPO status and application controls exist in the UI", () => {
  assert.ok(html.includes('id="ipoState"'));
  assert.ok(html.includes('id="ipoButton"'));
});

test("listed company public shares can be bought and sold", () => {
  assert.match(game, /publicSharesHeld:0/);
  assert.match(game, /function buyPublicShares\(\)/);
  assert.match(game, /function sellPublicShares\(\)/);
  assert.match(game, /可交易流通股不足/);
  assert.match(game, /卖出股数超出持仓/);
  assert.match(game, /publicSharesHeld\*s\.listedCompany\.price/);
});

test("stock trading controls are present in the IPO panel", () => {
  for (const id of ["stockState", "buyShares", "sellShares"]) {
    assert.ok(html.includes('id="'+id+'"'), "missing UI id: " + id);
  }
});
