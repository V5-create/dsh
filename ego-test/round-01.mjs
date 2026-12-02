const SPACE_ID = null;
const entry =
  SPACE_ID === null
    ? undefined
    : (await listTaskSpaces()).find((s) => s.id === SPACE_ID);
const task = !entry
  ? await taskSpace("test report generator")
  : (entry.ownership === "user"
    ? await claimTaskSpace(SPACE_ID)
    : entry.ownership === "agentDelegatedToUser"
      ? await takeOverTaskSpace(SPACE_ID)
      : await taskSpace(SPACE_ID));
const page = (await task.pages())[0] ?? (await task.newPage());
await page.goto("file:///C:/Users/Administrator/Documents/deepseek-harness/default-workspace/故障报告生成器.html");
await page.waitForLoadState();

// 收集页面 JS 错误
const errors = [];
page.on && null; // events handled via evaluate below

// 模式 A：填表测试
await page.fill("#f_dev", "3# 空压机（AC-003）");
await page.evaluate(() => {
  document.querySelector('#f_time').value = '2026-12-02';
  document.querySelector('#f_time').dispatchEvent(new Event('input'));
  document.querySelector('#f_time2').value = '14:05';
  document.querySelector('#f_time2').dispatchEvent(new Event('input'));
  document.querySelector('#f_rec').value = '2026-12-02';
  document.querySelector('#f_rec').dispatchEvent(new Event('input'));
  document.querySelector('#f_rec2').value = '15:20';
  document.querySelector('#f_rec2').dispatchEvent(new Event('input'));
});
await page.fill("#f_sym", "面板显示排气温度高报警（E-05），联锁停机");
await page.fill("#f_imp", "车间A线供气压力降至0.5MPa，降速运行约20分钟");
await page.fill("#f_cause", "散热器积垢堵塞（依据：温差偏大）；风扇电机异响，为促成因素");
await page.fill("#f_steps", "14:20 拆检清洗散热器\n14:55 更换风扇电机 FM-8025\n15:10 复位重启");
await page.fill("#f_parts", "FM-8025 电机×1，清洗剂2瓶");
await page.fill("#f_verify", "带载运行40分钟，排气温度稳定92℃，无报警");
await page.fill("#f_todo", "散热器积垢较重，纳入月度清洗计划（维修班，每月15日前）");
await page.fill("#f_prev", "加装进风滤网；散热器清洗纳入月度点检");
await page.fill("#f_by", "张工");
await page.fill("#f_chk", "王班长");

await page.click("button.btn-gen");
await page.waitForTimeout(300);
const outA = await page.evaluate(() => document.getElementById("output").innerText);
const checkA = await page.evaluate(() => document.getElementById("checklist").innerText);
console.log("=== 模式A 输出 ===");
console.log(outA);
console.log("=== 模式A 自检 ===");
console.log(checkA);

// 切模式 B：测试日期/班次
await page.click('div.tab[data-t="B"]');
await page.waitForTimeout(200);
await page.evaluate(() => {
  document.querySelector('#f_shift').value = '2026-12-02';
  document.querySelector('#f_shift').dispatchEvent(new Event('input'));
});
await page.selectOption("#f_banci", { label: "夜班" });
await page.fill("#f_run", "1#空压机 正常运行，排气压力0.8MPa\n2#空压机 备用，状态完好");
await page.fill("#f_remind", "3#空压机散热器积垢较重，重点观察排气温度（正常≤95℃）");
await page.click("button.btn-gen");
await page.waitForTimeout(300);
const outB = await page.evaluate(() => document.getElementById("output").innerText);
console.log("=== 模式B 输出 ===");
console.log(outB);

// 切模式 C：汇总条目
await page.click('div.tab[data-t="C"]');
await page.waitForTimeout(200);
await page.fill("#f_period", "12月第1周（12/1–12/7）");
await page.fill("#f_raw", "12/2 3#空压机 排气温度高停机 散热器堵塞 清洗+换风扇 60 纳入月度清洗\n12/4 1#输送线 皮带跑偏 张紧轮松动 调整张紧 15 点检周期缩短");
await page.click("button.btn-gen");
await page.waitForTimeout(300);
const outC = await page.evaluate(() => document.getElementById("output").innerText);
console.log("=== 模式C 输出 ===");
console.log(outC);

// 测试复制按钮（execCommand fallback path）
await page.click("button.btn-copy");
await page.waitForTimeout(300);
const toastVisible = await page.evaluate(() => document.getElementById("toast").classList.contains("show"));
console.log("=== 复制按钮 toast 显示 ===", toastVisible);

// 刷新页面，验证 localStorage 恢复
await page.reload();
await page.waitForLoadState();
await page.waitForTimeout(300);
const restored = await page.evaluate(() => ({
  mode: document.querySelector(".tab.active")?.dataset.t,
  dev: document.getElementById("f_dev").value,
  date: document.getElementById("f_time").value,
}));
console.log("=== 刷新后恢复 ===", JSON.stringify(restored));

// 检查页面是否有未捕获错误
const pageErrors = await page.evaluate(() => window.__errors || "无错误钩子");
console.log("=== 完成 ===");
await task.finish({ keep: [] });
