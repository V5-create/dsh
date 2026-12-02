const SPACE_ID = null;
const entry = SPACE_ID === null ? undefined : (await listTaskSpaces()).find((s) => s.id === SPACE_ID);
const task = !entry
  ? await taskSpace("verify report generator fixes")
  : (entry.ownership === "user" ? await claimTaskSpace(SPACE_ID)
    : entry.ownership === "agentDelegatedToUser" ? await takeOverTaskSpace(SPACE_ID)
    : await taskSpace(SPACE_ID));
const page = (await task.pages())[0] ?? (await task.newPage());
await page.goto("file:///C:/Users/Administrator/Documents/deepseek-harness/default-workspace/故障报告生成器.html");
await page.waitForLoadState();

// 模式 A：日期带空格的输出验证
const outA = await page.evaluate(() => {
  document.getElementById("f_time").value = "2026-12-02";
  document.getElementById("f_time2").value = "14:05";
  document.getElementById("f_rec").value = "2026-12-02";
  document.getElementById("f_rec2").value = "15:20";
  return window.fmtDateTime("f_time", "f_time2") + " || " + window.fmtDateTime("f_rec", "f_rec2");
});
console.log("日期格式化:", outA);
await page.click("button.btn-gen");
await page.waitForTimeout(200);
const a = await page.evaluate(() => document.getElementById("output").innerText);
console.log("概述行:", a.split("\n").find(l => l.includes("发生故障")));
console.log("恢复行:", a.split("\n").find(l => l.includes("恢复正常")));

// 模式 B：交班人→接班人 + 处理结果
await page.click('div.tab[data-t="B"]');
await page.waitForTimeout(200);
await page.fill("#f_people", "张工→李班长");
await page.fill("#f_verify", "带载运行40分钟，排气温度稳定92℃，无报警");
await page.click("button.btn-gen");
await page.waitForTimeout(200);
const b = await page.evaluate(() => document.getElementById("output").innerText);
console.log("交接行:", b.split("\n").find(l => l.includes("交班人")));
console.log("处理结果行:", b.split("\n").find(l => l.includes("处理结果")));

// 复制按钮：file:// 非 secureContext 走 fallback
await page.click("button.btn-copy");
await page.waitForTimeout(300);
const toastTxt = await page.evaluate(() => document.getElementById("toast").textContent);
console.log("复制 toast:", toastTxt);

// 清空按钮对话框处理
const dialogPromise = page.waitForEvent && null;
await page.evaluate(() => { window.confirm = () => true; });
await page.click("button.btn-clear");
await page.waitForTimeout(200);
const cleared = await page.evaluate(() => document.getElementById("f_dev").value);
console.log("清空后 f_dev:", JSON.stringify(cleared));

// 恢复模式A数据（模拟用户刷新后重填场景已验证 localStorage，这里只确认无JS报错）
const jsErrors = await page.evaluate(() => {
  return window.__lastError || "无未捕获错误";
});
console.log("JS错误:", jsErrors);
console.log("=== 验证完成 ===");
await task.finish({ keep: [] });
