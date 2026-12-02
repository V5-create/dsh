const SPACE_ID = null;
const entry = SPACE_ID === null ? undefined : (await listTaskSpaces()).find((s) => s.id === SPACE_ID);
const task = !entry
  ? await taskSpace("verify report generator fixes r3")
  : (entry.ownership === "user" ? await claimTaskSpace(SPACE_ID)
    : entry.ownership === "agentDelegatedToUser" ? await takeOverTaskSpace(SPACE_ID)
    : await taskSpace(SPACE_ID));
const page = (await task.pages())[0] ?? (await task.newPage());
await page.goto("file:///C:/Users/Administrator/Documents/deepseek-harness/default-workspace/故障报告生成器.html");
await page.waitForLoadState();

// 模式 B：验证交班人 trim + 处理结果（用 evaluate 因为 f_verify 在 B 模式下隐藏但仍参与生成）
await page.click('div.tab[data-t="B"]');
await page.waitForTimeout(200);
await page.evaluate(() => {
  const set = (id, val) => { const el = document.getElementById(id); el.value = val; el.dispatchEvent(new Event("input")); };
  set("f_people", "张工→李班长");
  set("f_verify", "带载运行40分钟，排气温度稳定92℃，无报警");
});
await page.click("button.btn-gen");
await page.waitForTimeout(200);
const b = await page.evaluate(() => document.getElementById("output").innerText);
console.log("交接行:", b.split("\n").find(l => l.includes("交班人")));
console.log("处理结果行:", b.split("\n").find(l => l.includes("处理结果")));

// 复制按钮（file:// 非 secureContext → fallback 路径）
await page.click("button.btn-copy");
await page.waitForTimeout(300);
console.log("复制 toast:", await page.evaluate(() => document.getElementById("toast").textContent));

// 清空
await page.evaluate(() => { window.confirm = () => true; });
await page.click("button.btn-clear");
await page.waitForTimeout(200);
console.log("清空后 f_dev:", JSON.stringify(await page.evaluate(() => document.getElementById("f_dev").value)));

console.log("=== 验证完成 ===");
await task.finish({ keep: [] });
