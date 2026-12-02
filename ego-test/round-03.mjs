const SPACE_ID = null;
const entry = SPACE_ID === null ? undefined : (await listTaskSpaces()).find((s) => s.id === SPACE_ID);
const task = !entry
  ? await taskSpace("verify report generator fixes r2")
  : (entry.ownership === "user" ? await claimTaskSpace(SPACE_ID)
    : entry.ownership === "agentDelegatedToUser" ? await takeOverTaskSpace(SPACE_ID)
    : await taskSpace(SPACE_ID));
const page = (await task.pages())[0] ?? (await task.newPage());
await page.goto("file:///C:/Users/Administrator/Documents/deepseek-harness/default-workspace/故障报告生成器.html");
await page.waitForLoadState();

// 明确切到模式 A（localStorage 会记住上次模式）
await page.click('div.tab[data-t="A"]');
await page.waitForTimeout(200);

await page.evaluate(() => {
  const set = (id, val) => { const el = document.getElementById(id); el.value = val; el.dispatchEvent(new Event("input")); };
  set("f_dev", "3# 空压机（AC-003）");
  set("f_time", "2026-12-02"); set("f_time2", "14:05");
  set("f_rec", "2026-12-02"); set("f_rec2", "15:20");
  set("f_sym", "面板显示排气温度高报警（E-05），联锁停机");
  set("f_imp", "车间A线供气压力降至0.5MPa，降速运行约20分钟");
  set("f_cause", "散热器积垢堵塞（依据：温差偏大）");
  set("f_steps", "14:20 拆检清洗散热器\n14:55 更换风扇电机 FM-8025");
  set("f_parts", "FM-8025 电机×1");
  set("f_verify", "带载运行40分钟，排气温度稳定92℃，无报警");
  set("f_todo", "纳入月度清洗计划（维修班，每月15日前）");
  set("f_prev", "加装进风滤网");
  set("f_by", "张工"); set("f_chk", "王班长");
});
await page.click("button.btn-gen");
await page.waitForTimeout(200);
const a = await page.evaluate(() => document.getElementById("output").innerText);
console.log("概述行:", a.split("\n").find(l => l.includes("发生故障")));
console.log("恢复行:", a.split("\n").find(l => l.includes("恢复正常")));

// 模式 B
await page.click('div.tab[data-t="B"]');
await page.waitForTimeout(200);
await page.fill("#f_people", "张工→李班长");
await page.fill("#f_verify", "带载运行40分钟，排气温度稳定92℃，无报警");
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
