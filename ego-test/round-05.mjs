const SPACE_ID = null;
const entry = SPACE_ID === null ? undefined : (await listTaskSpaces()).find((s) => s.id === SPACE_ID);
const task = !entry
  ? await taskSpace("verify integrated generator")
  : (entry.ownership === "user" ? await claimTaskSpace(SPACE_ID)
    : entry.ownership === "agentDelegatedToUser" ? await takeOverTaskSpace(SPACE_ID)
    : await taskSpace(SPACE_ID));
const page = (await task.pages())[0] ?? (await task.newPage());
await page.goto("file:///C:/Users/Administrator/Documents/deepseek-harness/default-workspace/故障报告生成器.html");
await page.waitForLoadState();

// 0) 清理旧 localStorage，从干净状态开始
await page.evaluate(() => { localStorage.clear(); });
await page.reload();
await page.waitForLoadState();

// 1) 设备台账：添加 2 台，删除 1 台
await page.fill("#devName", "3#空压机");
await page.fill("#devCode", "AC-003");
await page.click("button.btn-green");
await page.waitForTimeout(150);
await page.fill("#devName", "1#输送线");
await page.click("button.btn-green");
await page.waitForTimeout(150);
const chips = await page.evaluate(() => document.querySelectorAll(".dev-chip").length);
console.log("台账设备数:", chips);
await page.evaluate(() => document.querySelectorAll(".dev-chip span")[0].click()); // 删除第一台
await page.waitForTimeout(150);
console.log("删除后设备数:", await page.evaluate(() => document.querySelectorAll(".dev-chip").length));

// 2) 点台账 chip 快速填入
await page.evaluate(() => document.querySelectorAll(".dev-chip")[0].click());
await page.waitForTimeout(100);
console.log("点击台账填入 f_dev:", await page.evaluate(() => document.getElementById("f_dev").value));

// 3) 模式 A：填表并验证停机时长自动计算
await page.fill("#f_time", "2026-12-02");
await page.fill("#f_time2", "14:05");
await page.fill("#f_rec", "2026-12-02");
await page.fill("#f_rec2", "15:20");
await page.fill("#f_sym", "排气温度高报警停机");
await page.fill("#f_imp", "A线降速20分钟");
await page.fill("#f_cause", "散热器积垢堵塞（依据：温差偏大）");
await page.fill("#f_steps", "14:20 清洗散热器");
await page.fill("#f_parts", "清洗剂2瓶");
await page.fill("#f_verify", "带载运行40分钟正常");
await page.fill("#f_todo", "纳入月度清洗计划（每月15日前）");
await page.fill("#f_prev", "加装进风滤网");
await page.fill("#f_by", "张工");
await page.fill("#f_chk", "王班长");
const dt = await page.evaluate(() => ({ show: document.getElementById("downtimeTip").style.display, val: document.getElementById("downtimeVal").textContent }));
console.log("停机时长提示:", JSON.stringify(dt));
await page.click("button.btn-gen");
await page.waitForTimeout(200);
const outA = await page.evaluate(() => document.getElementById("output").innerText);
console.log("概述行(含自动停机):", outA.split("\n").find(l => l.includes("影响范围")));

// 4) 历史记录与统计
await page.evaluate(() => window.generate()); // 再生成一次凑两条
await page.waitForTimeout(200);
const stats = await page.evaluate(() => ({
  count: document.getElementById("stCount").textContent,
  down: document.getElementById("stDown").textContent,
  top: document.getElementById("stTop").textContent,
  detail: document.getElementById("stDetail").textContent,
  items: document.querySelectorAll(".hist-item").length
}));
console.log("统计区:", JSON.stringify(stats));

// 5) 历史记录操作：展开、复制、删除
await page.click("button.btn-blue"); // toggle 第一条
console.log("展开第一条后 class:", await page.evaluate(() => document.querySelector(".hist-item").className));
await page.evaluate(() => { copyHist(window.history.find ? history[0].id : history[0].id); });
await page.waitForTimeout(200);
console.log("复制记录 toast:", await page.evaluate(() => document.getElementById("toast").textContent));

// 6) 导出 JSON
await page.click("button.btn-sm.btn-blue"); // exportData
await page.waitForTimeout(500);

// 7) 清空表单不影响台账/历史
await page.evaluate(() => { window.confirm = () => true; });
await page.click("button.btn-clear");
await page.waitForTimeout(150);
const afterClear = await page.evaluate(() => ({
  dev: document.getElementById("f_dev").value,
  devices: JSON.parse(localStorage.getItem("fqr_dev")||"[]").length,
  hist: JSON.parse(localStorage.getItem("fqr_hist")||"[]").length
}));
console.log("清空表单后:", JSON.stringify(afterClear));

// 8) 刷新后全部恢复
await page.reload();
await page.waitForLoadState();
await page.waitForTimeout(200);
const restored = await page.evaluate(() => ({
  devices: document.querySelectorAll(".dev-chip").length,
  hist: document.querySelectorAll(".hist-item").length,
  stats: document.getElementById("stCount").textContent
}));
console.log("刷新后恢复:", JSON.stringify(restored));

console.log("=== 全部验证完成 ===");
await task.finish({ keep: [] });
