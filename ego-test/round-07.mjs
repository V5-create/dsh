const SPACE_ID = null;
const entry = SPACE_ID === null ? undefined : (await listTaskSpaces()).find((s) => s.id === SPACE_ID);
const task = !entry
  ? await taskSpace("verify integrated generator r3")
  : (entry.ownership === "user" ? await claimTaskSpace(SPACE_ID)
    : entry.ownership === "agentDelegatedToUser" ? await takeOverTaskSpace(SPACE_ID)
    : await taskSpace(SPACE_ID));
const page = (await task.pages())[0] ?? (await task.newPage());
await page.goto("file:///C:/Users/Administrator/Documents/deepseek-harness/default-workspace/故障报告生成器.html");
await page.waitForLoadState();

// 5) 历史记录操作（nth 精确定位第一条）
await page.click("css=.hist-item >> nth=0 >> css=button.btn-blue");
await page.waitForTimeout(150);
console.log("展开第一条后 class:", await page.evaluate(() => document.querySelector(".hist-item").className));
await page.click("css=.hist-item >> nth=0 >> text=复制");
await page.waitForTimeout(250);
console.log("复制记录 toast:", await page.evaluate(() => document.getElementById("toast").textContent));

// 6) 导出 JSON（触发下载）
const dl = page.waitForEvent("download", { timeout: 10000 });
await page.click("text=⬇ 导出数据(JSON)");
const download = await dl;
console.log("导出文件名:", download.suggestedFilename());
await download.saveAs("C:/Users/Administrator/Documents/deepseek-harness/default-workspace/ego-test/backup-export.json");

// 7) 删除一条历史
const before = await page.evaluate(() => document.querySelectorAll(".hist-item").length);
await page.click("css=.hist-item >> nth=0 >> text=删除");
await page.waitForTimeout(150);
const after = await page.evaluate(() => document.querySelectorAll(".hist-item").length);
console.log("删除历史:", before, "->", after);

// 8) 清空表单不影响台账/历史
await page.evaluate(() => { window.confirm = () => true; });
await page.click("text=清空");
await page.waitForTimeout(150);
const afterClear = await page.evaluate(() => ({
  dev: document.getElementById("f_dev").value,
  devices: JSON.parse(localStorage.getItem("fqr_dev")||"[]").length,
  hist: JSON.parse(localStorage.getItem("fqr_hist")||"[]").length
}));
console.log("清空表单后:", JSON.stringify(afterClear));

// 9) 导入验证合并
const fs = await import("node:fs/promises");
const data = JSON.parse(await fs.readFile("C:/Users/Administrator/Documents/deepseek-harness/default-workspace/ego-test/backup-export.json", "utf8"));
data.history.forEach(h => h.id = h.id + 999999999);
data.history[0].dev = "2#冷水机";
await fs.writeFile("C:/Users/Administrator/Documents/deepseek-harness/default-workspace/ego-test/backup-import.json", JSON.stringify(data));
await page.setInputFiles("#importFile", ["C:/Users/Administrator/Documents/deepseek-harness/default-workspace/ego-test/backup-import.json"]);
await page.waitForTimeout(300);
const afterImport = await page.evaluate(() => ({
  hist: JSON.parse(localStorage.getItem("fqr_hist")||"[]").length,
  toast: document.getElementById("toast").textContent
}));
console.log("导入后:", JSON.stringify(afterImport));

// 10) 刷新后全部恢复
await page.reload();
await page.waitForLoadState();
await page.waitForTimeout(200);
const restored = await page.evaluate(() => ({
  devices: document.querySelectorAll(".dev-chip").length,
  hist: document.querySelectorAll(".hist-item").length,
  statsCount: document.getElementById("stCount").textContent,
  statsDown: document.getElementById("stDown").textContent
}));
console.log("刷新后恢复:", JSON.stringify(restored));

console.log("=== 全部验证完成 ===");
await task.finish({ keep: [] });
