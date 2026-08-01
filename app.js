const STORAGE_KEY = 'dietTrackerData';

const DEFAULT_SETTINGS = {
  cycleStartDate: '',
  cycleLength: 28,
  currentCycleNumber: 3,
  cycleDayOnStart: 1,
  startWeight: 60.4,
  targetWeight: 55,
  waterTarget: 2000,
  reminders: [
    { cycleNumber: 4, day: 10, label: '第 4 周期 Day 10 体重对比' }
  ]
};

const MEAL_TEMPLATES = {
  breakfast: '2 水煮蛋 + 巴西莓粉 + 黑咖啡',
  snack: '苹果 + 风干牛肉 15g',
  lunchOrder: '肉→菜→饭',
  dinnerRule: '晚餐后绝对清零'
};

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return {
    settings: { ...DEFAULT_SETTINGS },
    records: {},
    weights: {}
  };
}

function saveData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function getTodayKey() {
  const now = new Date();
  return now.toISOString().split('T')[0];
}

function formatDateCN(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  return `${d.getMonth() + 1}月${d.getDate()}日`;
}

function daysBetween(a, b) {
  const da = new Date(a + 'T00:00:00');
  const db = new Date(b + 'T00:00:00');
  return Math.floor((db - da) / (1000 * 60 * 60 * 24));
}

function getCurrentCycleInfo(settings) {
  const today = getTodayKey();
  const start = settings.cycleStartDate;
  const cycleLen = parseInt(settings.cycleLength, 10) || 28;
  const cycleDayOnStart = parseInt(settings.cycleDayOnStart, 10) || 1;
  const cycleNumberOnStart = parseInt(settings.currentCycleNumber, 10) || 1;

  const diff = daysBetween(start, today);
  const totalCycleDay = cycleDayOnStart + diff;
  const cycleOffset = (totalCycleDay - 1) % cycleLen;
  const cycleNumber = cycleNumberOnStart + Math.floor((totalCycleDay - 1) / cycleLen);
  const cycleDay = cycleOffset + 1;

  let phase = '未知';
  if (cycleDay <= 5) phase = '卵泡期';
  else if (cycleDay <= 14) phase = '排卵期附近';
  else if (cycleDay <= 21) phase = '黄体期';
  else phase = '黄体晚期/经前期';

  return { cycleNumber, cycleDay, phase, today };
}

function getRecord(records, date) {
  if (!records[date]) {
    records[date] = {
      date,
      breakfast: '',
      lunch: '',
      snack: '',
      dinner: '',
      water: [],
      coffee: '',
      otherDrinks: '',
      exercise: '',
      exerciseMinutes: '',
      steps: '',
      hunger: '',
      thirst: '',
      energy: '',
      sleep: '',
      notes: '',
      weight: '',
      relaxedMeal: false,
      dinnerClear: true
    };
  }
  return records[date];
}

function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2200);
}

function copyText(text) {
  if (navigator.share && navigator.canShare && navigator.canShare({ text })) {
    navigator.share({ text }).catch(() => {});
  } else if (navigator.clipboard) {
    navigator.clipboard.writeText(text).then(() => showToast('已复制到剪贴板'));
  } else {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    showToast('已复制到剪贴板');
  }
}

function renderTabs() {
  const tabs = document.querySelectorAll('.tab-btn');
  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      tabs.forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      const view = tab.dataset.tab;
      if (view === 'today') renderToday();
      else if (view === 'history') renderHistory();
      else if (view === 'settings') renderSettings();
    });
  });
}

function updateHeader() {
  const data = loadData();
  const info = getCurrentCycleInfo(data.settings);
  document.getElementById('cycleInfo').textContent =
    `第 ${info.cycleNumber} 周期 · Day ${info.cycleDay} · ${info.phase}`;
}

function renderToday() {
  const data = loadData();
  const info = getCurrentCycleInfo(data.settings);
  const record = getRecord(data.records, info.today);
  const waterTotal = record.water.reduce((s, w) => s + w.amount, 0);
  const isWeekend = [0, 6].includes(new Date().getDay());

  const main = document.getElementById('main');
  main.innerHTML = `
    <div class="card">
      <div class="card-title">${formatDateCN(info.today)} · 第 ${info.cycleNumber} 周期 Day ${info.cycleDay}</div>
      <div class="card-subtitle">当前阶段：${info.phase}</div>
    </div>

    <div class="card">
      <div class="card-title">体重</div>
      <div class="weight-input-row">
        <div class="form-group">
          <label>今日体重（kg，可选）</label>
          <input type="number" step="0.1" id="weight" value="${record.weight || ''}" placeholder="如 60.4">
        </div>
        <button class="btn btn-secondary" id="saveWeight">记录</button>
      </div>
    </div>

    <div class="card">
      <div class="meal-section">
        <div class="meal-header">
          <h3>早餐</h3>
          <button class="quick-fill" data-target="breakfast" data-val="${MEAL_TEMPLATES.breakfast}">填入默认</button>
        </div>
        <textarea id="breakfast" placeholder="记录早餐内容">${record.breakfast}</textarea>
      </div>
    </div>

    <div class="card">
      <div class="meal-section">
        <div class="meal-header">
          <h3>午餐</h3>
          <button class="quick-fill" data-target="lunch" data-val="" style="visibility:hidden">占位</button>
        </div>
        <div class="card-subtitle">默认顺序：${MEAL_TEMPLATES.lunchOrder} · 3 蔬菜 + 1.5 掌蛋白质 + 半拳米饭</div>
        <textarea id="lunch" placeholder="记录午餐内容">${record.lunch}</textarea>
      </div>
    </div>

    <div class="card">
      <div class="meal-section">
        <div class="meal-header">
          <h3>下午 3 点加餐</h3>
          <button class="quick-fill" data-target="snack" data-val="${MEAL_TEMPLATES.snack}">填入默认</button>
        </div>
        <textarea id="snack" placeholder="记录加餐内容">${record.snack}</textarea>
      </div>
    </div>

    <div class="card">
      <div class="meal-section">
        <div class="meal-header">
          <h3>晚餐</h3>
        </div>
        <div class="card-subtitle">1 大盘蔬菜 + 1.5 掌蛋白质 + 碳水（${info.phase.includes('卵泡') ? '卵泡期正常半拳' : '视阶段调整'}）</div>
        <textarea id="dinner" placeholder="记录晚餐内容">${record.dinner}</textarea>
      </div>
      <div class="section-toggle">
        <input type="checkbox" id="dinnerClear" ${record.dinnerClear ? 'checked' : ''}>
        <label for="dinnerClear">晚餐后绝对清零</label>
      </div>
    </div>

    ${isWeekend ? `
    <div class="card">
      <div class="section-toggle">
        <input type="checkbox" id="relaxedMeal" ${record.relaxedMeal ? 'checked' : ''}>
        <label for="relaxedMeal">今天是周末“1 顿放松”餐</label>
      </div>
    </div>` : ''}

    <div class="card">
      <div class="card-title">饮水</div>
      <div class="water-display">
        <div class="amount" id="waterTotal">${waterTotal}</div>
        <div class="target">/ ${data.settings.waterTarget} ml</div>
      </div>
      <div class="btn-group">
        <button class="btn btn-water" data-water="200">+200 ml</button>
        <button class="btn btn-water" data-water="500">+500 ml</button>
        <button class="btn btn-water" data-water="750">+750 ml</button>
      </div>
      <div class="form-group" style="margin-top:10px;margin-bottom:0;">
        <input type="number" id="customWater" placeholder="自定义 ml" style="margin-bottom:8px;">
        <button class="btn btn-water" id="addCustomWater" style="width:100%">添加自定义水量</button>
      </div>
      <div class="water-entries" id="waterEntries">
        ${renderWaterEntries(record.water)}
      </div>
    </div>

    <div class="card">
      <div class="card-title">饮品</div>
      <div class="form-group">
        <label>黑咖啡</label>
        <input type="text" id="coffee" value="${record.coffee}" placeholder="如 1 杯美式，下午 2 点前喝完">
      </div>
      <div class="form-group" style="margin-bottom:0;">
        <label>其他饮料</label>
        <input type="text" id="otherDrinks" value="${record.otherDrinks}" placeholder="茶、无糖饮料等">
      </div>
    </div>

    <div class="card">
      <div class="card-title">运动与活动</div>
      <div class="form-group">
        <label>运动内容</label>
        <input type="text" id="exercise" value="${record.exercise}" placeholder="如快走、瑜伽、力量训练">
      </div>
      <div class="form-group">
        <label>运动时长（分钟）</label>
        <input type="number" id="exerciseMinutes" value="${record.exerciseMinutes}" placeholder="15">
      </div>
      <div class="form-group" style="margin-bottom:0;">
        <label>步数</label>
        <input type="number" id="steps" value="${record.steps}" placeholder="目标 5000">
      </div>
    </div>

    <div class="card">
      <div class="card-title">状态感受</div>
      <div class="status-grid">
        <div class="status-item">
          <label>饥饿感</label>
          <select id="hunger">
            <option value="">请选择</option>
            <option value="几乎不饿" ${record.hunger === '几乎不饿' ? 'selected' : ''}>几乎不饿</option>
            <option value="轻微饿" ${record.hunger === '轻微饿' ? 'selected' : ''}>轻微饿</option>
            <option value="明显饿" ${record.hunger === '明显饿' ? 'selected' : ''}>明显饿</option>
            <option value="非常饿" ${record.hunger === '非常饿' ? 'selected' : ''}>非常饿</option>
          </select>
        </div>
        <div class="status-item">
          <label>口渴</label>
          <select id="thirst">
            <option value="">请选择</option>
            <option value="不渴" ${record.thirst === '不渴' ? 'selected' : ''}>不渴</option>
            <option value="有点渴" ${record.thirst === '有点渴' ? 'selected' : ''}>有点渴</option>
            <option value="很渴" ${record.thirst === '很渴' ? 'selected' : ''}>很渴</option>
          </select>
        </div>
        <div class="status-item">
          <label>精力</label>
          <select id="energy">
            <option value="">请选择</option>
            <option value="很好" ${record.energy === '很好' ? 'selected' : ''}>很好</option>
            <option value="一般" ${record.energy === '一般' ? 'selected' : ''}>一般</option>
            <option value="较低" ${record.energy === '较低' ? 'selected' : ''}>较低</option>
            <option value="疲惫" ${record.energy === '疲惫' ? 'selected' : ''}>疲惫</option>
          </select>
        </div>
        <div class="status-item">
          <label>睡眠</label>
          <select id="sleep">
            <option value="">请选择</option>
            <option value="很好" ${record.sleep === '很好' ? 'selected' : ''}>很好</option>
            <option value="一般" ${record.sleep === '一般' ? 'selected' : ''}>一般</option>
            <option value="较差" ${record.sleep === '较差' ? 'selected' : ''}>较差</option>
            <option value="失眠" ${record.sleep === '失眠' ? 'selected' : ''}>失眠</option>
          </select>
        </div>
      </div>
      <div class="form-group" style="margin-top:12px;margin-bottom:0;">
        <label>备注</label>
        <textarea id="notes" placeholder="任何额外想记录的内容">${record.notes}</textarea>
      </div>
    </div>

    <button class="btn btn-primary" id="saveToday">保存今日记录</button>

    <div class="card" style="margin-top:16px;">
      <div class="card-title">今日报告</div>
      <div class="report-text" id="reportText"></div>
      <div class="report-actions">
        <button class="btn btn-primary" id="generateReport">生成报告</button>
        <button class="btn btn-secondary" id="copyReport">复制/分享</button>
      </div>
    </div>
  `;

  bindTodayEvents(record, data, info);
}

function renderWaterEntries(water) {
  if (!water.length) return '<div class="empty-state" style="padding:16px;font-size:13px;">今天还没有记录喝水</div>';
  return water.map((w, i) => `
    <div class="water-entry">
      <span>${w.time} · +${w.amount} ml</span>
      <button data-index="${i}">删除</button>
    </div>
  `).join('');
}

function bindTodayEvents(record, data, info) {
  document.querySelectorAll('.quick-fill').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.target);
      if (target.value) {
        target.value += '、' + btn.dataset.val;
      } else {
        target.value = btn.dataset.val;
      }
      saveTodayForm(data, info.today);
    });
  });

  document.querySelectorAll('[data-water]').forEach((btn) => {
    btn.addEventListener('click', () => {
      saveTodayForm(data, info.today);
      addWater(record, parseInt(btn.dataset.water, 10));
      data.records[info.today] = record;
      saveData(data);
      renderToday();
      showToast(`已记录 +${btn.dataset.water} ml`);
    });
  });

  document.getElementById('addCustomWater').addEventListener('click', () => {
    const input = document.getElementById('customWater');
    const amount = parseInt(input.value, 10);
    if (!amount || amount <= 0) return;
    saveTodayForm(data, info.today);
    addWater(record, amount);
    data.records[info.today] = record;
    saveData(data);
    renderToday();
    showToast(`已记录 +${amount} ml`);
  });

  document.getElementById('waterEntries').addEventListener('click', (e) => {
    if (e.target.tagName === 'BUTTON' && e.target.dataset.index !== undefined) {
      saveTodayForm(data, info.today);
      record.water.splice(parseInt(e.target.dataset.index, 10), 1);
      data.records[info.today] = record;
      saveData(data);
      renderToday();
    }
  });

  document.getElementById('saveToday').addEventListener('click', () => {
    saveTodayForm(data, info.today);
    showToast('今日记录已保存');
  });

  document.getElementById('generateReport').addEventListener('click', () => {
    saveTodayForm(data, info.today);
    const report = generateReport(data, info.today);
    document.getElementById('reportText').textContent = report;
  });

  document.getElementById('copyReport').addEventListener('click', () => {
    const reportText = document.getElementById('reportText').textContent;
    if (!reportText.trim()) {
      showToast('请先生成报告');
      return;
    }
    copyText(reportText);
  });

  document.getElementById('saveWeight').addEventListener('click', () => {
    const w = document.getElementById('weight').value;
    record.weight = w;
    if (w) data.weights[info.today] = parseFloat(w);
    data.records[info.today] = record;
    saveData(data);
    showToast('体重已记录');
  });

  const autoSaveFields = ['breakfast', 'lunch', 'snack', 'dinner', 'coffee', 'otherDrinks', 'exercise', 'exerciseMinutes', 'steps', 'hunger', 'thirst', 'energy', 'sleep', 'notes'];
  autoSaveFields.forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('change', () => saveTodayForm(data, info.today));
  });
  ['dinnerClear', 'relaxedMeal'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('change', () => saveTodayForm(data, info.today));
  });
}

function addWater(record, amount) {
  const now = new Date();
  const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  record.water.push({ amount, time });
  record.water.sort((a, b) => a.time.localeCompare(b.time));
}

function saveTodayForm(data, date) {
  const record = getRecord(data.records, date);
  record.breakfast = document.getElementById('breakfast').value;
  record.lunch = document.getElementById('lunch').value;
  record.snack = document.getElementById('snack').value;
  record.dinner = document.getElementById('dinner').value;
  record.coffee = document.getElementById('coffee').value;
  record.otherDrinks = document.getElementById('otherDrinks').value;
  record.exercise = document.getElementById('exercise').value;
  record.exerciseMinutes = document.getElementById('exerciseMinutes').value;
  record.steps = document.getElementById('steps').value;
  record.hunger = document.getElementById('hunger').value;
  record.thirst = document.getElementById('thirst').value;
  record.energy = document.getElementById('energy').value;
  record.sleep = document.getElementById('sleep').value;
  record.notes = document.getElementById('notes').value;
  record.weight = document.getElementById('weight').value;
  const dinnerClear = document.getElementById('dinnerClear');
  if (dinnerClear) record.dinnerClear = dinnerClear.checked;
  const relaxedMeal = document.getElementById('relaxedMeal');
  if (relaxedMeal) record.relaxedMeal = relaxedMeal.checked;
  if (record.weight) data.weights[date] = parseFloat(record.weight);
  saveData(data);
}

function generateReport(data, date) {
  const record = getRecord(data.records, date);
  const info = getCurrentCycleInfo(data.settings);
  const waterTotal = record.water.reduce((s, w) => s + w.amount, 0);
  const lines = [];

  lines.push(`📅 ${formatDateCN(date)} · 第 ${info.cycleNumber} 周期 Day ${info.cycleDay} · ${info.phase}`);
  lines.push('');

  if (record.weight) lines.push(`⚖️ 今日体重：${record.weight} kg`);
  lines.push(`🍽️ 早餐：${record.breakfast || '未记录'}`);
  lines.push(`🍽️ 午餐：${record.lunch || '未记录'}`);
  lines.push(`🍎 下午加餐：${record.snack || '未记录'}`);
  lines.push(`🍽️ 晚餐：${record.dinner || '未记录'}`);
  if (record.relaxedMeal) lines.push('🍔 今天是周末“1 顿放松”餐');
  if (record.dinnerClear) lines.push('✅ 晚餐后绝对清零');
  else lines.push('⚠️ 晚餐后有进食');
  lines.push('');

  lines.push(`💧 饮水：${waterTotal} ml / 目标 ${data.settings.waterTarget} ml`);
  if (record.coffee) lines.push(`☕ 黑咖啡：${record.coffee}`);
  if (record.otherDrinks) lines.push(`🥤 其他饮料：${record.otherDrinks}`);
  lines.push('');

  if (record.exercise || record.exerciseMinutes || record.steps) {
    lines.push(`🏃 运动：${record.exercise || '未记录'} · ${record.exerciseMinutes || '0'} 分钟`);
    lines.push(`👟 步数：${record.steps || '未记录'}`);
    lines.push('');
  }

  lines.push('😊 状态感受：');
  if (record.hunger) lines.push(`  饥饿感：${record.hunger}`);
  if (record.thirst) lines.push(`  口渴：${record.thirst}`);
  if (record.energy) lines.push(`  精力：${record.energy}`);
  if (record.sleep) lines.push(`  睡眠：${record.sleep}`);
  lines.push('');

  lines.push('🔍 与 handoff 框架对比：');
  const checks = [];
  if (!record.snack) checks.push('下午 3 点加餐未记录');
  if (!record.dinnerClear) checks.push('晚餐后未做到绝对清零');
  if (waterTotal < data.settings.waterTarget) checks.push(`饮水未达标（${waterTotal}/${data.settings.waterTarget} ml）`);
  if (record.exerciseMinutes && parseInt(record.exerciseMinutes, 10) < 15) checks.push('运动不足 15 分钟底线');
  if (record.steps && parseInt(record.steps, 10) < 5000) checks.push(`步数未达 5000（实际 ${record.steps}）`);
  if (record.relaxedMeal && !record.exerciseMinutes) checks.push('放松日但无运动记录');
  if (checks.length === 0) {
    lines.push('  今日主要框架均已达标 ✓');
  } else {
    checks.forEach((c) => lines.push(`  · ${c}`));
  }
  lines.push('');

  if (record.notes) lines.push(`📝 备注：${record.notes}`);

  return lines.join('\n');
}

function renderHistory() {
  const data = loadData();
  const dates = Object.keys(data.records).sort().reverse();
  const weights = Object.keys(data.weights).sort().reverse();

  let html = '<div class="card"><div class="card-title">历史记录</div>';
  if (dates.length === 0) {
    html += '<div class="empty-state">还没有记录哦，先去“今日”页面填写吧。</div></div>';
    document.getElementById('main').innerHTML = html;
    return;
  }

  html += dates.map((date) => {
    const r = data.records[date];
    const waterTotal = r.water.reduce((s, w) => s + w.amount, 0);
    return `
      <div class="history-item">
        <div class="history-date">${formatDateCN(date)}</div>
        <div class="history-summary">
          ${r.weight ? `体重 ${r.weight}kg · ` : ''}
          饮水 ${waterTotal}ml · ${r.exercise || '无运动'}
          ${r.relaxedMeal ? ' · 放松日' : ''}
        </div>
        <div class="history-actions">
          <button class="btn btn-secondary btn-view" data-date="${date}">查看</button>
          <button class="btn btn-secondary btn-copy" data-date="${date}">复制报告</button>
          <button class="btn btn-danger btn-delete" data-date="${date}">删除</button>
        </div>
      </div>
    `;
  }).join('');
  html += '</div>';

  if (weights.length) {
    html += '<div class="card"><div class="card-title">体重记录</div>';
    weights.slice(0, 20).forEach((date) => {
      html += `<div class="history-item"><div class="history-date">${formatDateCN(date)}</div><div class="history-summary">${data.weights[date]} kg</div></div>`;
    });
    html += '</div>';
  }

  document.getElementById('main').innerHTML = html;

  document.querySelectorAll('.btn-view').forEach((btn) => {
    btn.addEventListener('click', () => {
      const report = generateReport(data, btn.dataset.date);
      document.getElementById('main').innerHTML = `
        <div class="card">
          <div class="card-title">${formatDateCN(btn.dataset.date)} 报告</div>
          <div class="report-text">${report}</div>
          <button class="btn btn-primary" id="backHistory">返回历史</button>
        </div>
      `;
      document.getElementById('backHistory').addEventListener('click', renderHistory);
    });
  });

  document.querySelectorAll('.btn-copy').forEach((btn) => {
    btn.addEventListener('click', () => {
      const report = generateReport(data, btn.dataset.date);
      copyText(report);
    });
  });

  document.querySelectorAll('.btn-delete').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!confirm('确定删除这条记录吗？')) return;
      delete data.records[btn.dataset.date];
      delete data.weights[btn.dataset.date];
      saveData(data);
      renderHistory();
      showToast('已删除');
    });
  });
}

function renderSettings() {
  const data = loadData();
  const s = data.settings;
  const info = getCurrentCycleInfo(s);
  const reminders = s.reminders || [];

  document.getElementById('main').innerHTML = `
    <div class="card">
      <div class="card-title">周期设置</div>
      <div class="form-group">
        <label>周期起始日期（你记为第 ${s.currentCycleNumber} 周期 Day ${s.cycleDayOnStart}）</label>
        <input type="date" id="cycleStartDate" value="${s.cycleStartDate}">
      </div>
      <div class="form-group">
        <label>周期长度（天）</label>
        <input type="number" id="cycleLength" value="${s.cycleLength}">
      </div>
      <div class="form-group">
        <label>起始周期编号</label>
        <input type="number" id="currentCycleNumber" value="${s.currentCycleNumber}">
      </div>
      <div class="form-group" style="margin-bottom:0;">
        <label>起始日期对应周期第几天</label>
        <input type="number" id="cycleDayOnStart" value="${s.cycleDayOnStart}">
      </div>
    </div>

    <div class="card">
      <div class="card-title">目标与提醒</div>
      <div class="form-group">
        <label>初始体重（kg）</label>
        <input type="number" step="0.1" id="startWeight" value="${s.startWeight}">
      </div>
      <div class="form-group">
        <label>目标体重（kg）</label>
        <input type="number" step="0.1" id="targetWeight" value="${s.targetWeight}">
      </div>
      <div class="form-group" style="margin-bottom:0;">
        <label>每日饮水目标（ml）</label>
        <input type="number" id="waterTarget" value="${s.waterTarget}">
      </div>
    </div>

    <div class="card">
      <div class="card-title">体重提醒</div>
      <div class="card-subtitle">设置需要特别提醒称重的周期和天数</div>
      <div class="reminder-list" id="reminderList">
        ${reminders.map((r, i) => renderReminderItem(r, i, info)).join('')}
      </div>
      <div class="btn-group" style="margin-top:12px;">
        <button class="btn btn-secondary" id="addReminder">添加提醒</button>
        <button class="btn btn-danger" id="clearReminders">清空</button>
      </div>
    </div>

    <div class="card">
      <div class="card-title">数据管理</div>
      <div class="btn-group">
        <button class="btn btn-secondary" id="exportData">导出备份</button>
        <button class="btn btn-secondary" id="importData">导入备份</button>
      </div>
      <input type="file" id="importFile" accept="application/json" style="display:none">
    </div>

    <button class="btn btn-primary" id="saveSettings">保存设置</button>
  `;

  bindSettingsEvents(data);
}

function renderReminderItem(r, index, info) {
  const reminderDate = calculateReminderDate(r);
  const isUpcoming = reminderDate && reminderDate >= getTodayKey() && reminderDate <= futureDate(7);
  return `
    <div class="reminder-item ${isUpcoming ? 'upcoming' : ''}" data-index="${index}">
      <div style="flex:1;">
        <div style="display:flex;gap:8px;margin-bottom:6px;">
          <input type="number" class="reminder-cycle" value="${r.cycleNumber}" style="width:80px;" placeholder="周期">
          <input type="number" class="reminder-day" value="${r.day}" style="width:80px;" placeholder="Day">
        </div>
        <input type="text" class="reminder-label" value="${r.label || ''}" style="width:100%;" placeholder="提醒内容">
        ${reminderDate ? `<div style="font-size:12px;color:#757575;margin-top:4px;">预计日期：${formatDateCN(reminderDate)}</div>` : ''}
      </div>
      <button class="btn btn-danger" data-index="${index}" style="padding:6px 10px;font-size:12px;flex:initial;">删除</button>
    </div>
  `;
}

function calculateReminderDate(reminder) {
  const data = loadData();
  const s = data.settings;
  const cycleLen = parseInt(s.cycleLength, 10) || 28;
  const start = s.cycleStartDate;
  const cycleDayOnStart = parseInt(s.cycleDayOnStart, 10) || 1;
  const cycleNumberOnStart = parseInt(s.currentCycleNumber, 10) || 1;

  const targetCycleDay = (reminder.cycleNumber - cycleNumberOnStart) * cycleLen + (reminder.day - cycleDayOnStart + 1);
  if (targetCycleDay < 1) return null;

  const d = new Date(start + 'T00:00:00');
  d.setDate(d.getDate() + targetCycleDay - 1);
  return d.toISOString().split('T')[0];
}

function futureDate(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

function bindSettingsEvents(data) {
  document.getElementById('saveSettings').addEventListener('click', () => {
    data.settings.cycleStartDate = document.getElementById('cycleStartDate').value;
    data.settings.cycleLength = parseInt(document.getElementById('cycleLength').value, 10) || 28;
    data.settings.currentCycleNumber = parseInt(document.getElementById('currentCycleNumber').value, 10) || 1;
    data.settings.cycleDayOnStart = parseInt(document.getElementById('cycleDayOnStart').value, 10) || 1;
    data.settings.startWeight = parseFloat(document.getElementById('startWeight').value) || 0;
    data.settings.targetWeight = parseFloat(document.getElementById('targetWeight').value) || 0;
    data.settings.waterTarget = parseInt(document.getElementById('waterTarget').value, 10) || 2000;
    saveData(data);
    updateHeader();
    showToast('设置已保存');
  });

  document.getElementById('addReminder').addEventListener('click', () => {
    data.settings.reminders = data.settings.reminders || [];
    data.settings.reminders.push({ cycleNumber: 4, day: 10, label: '体重对比' });
    saveData(data);
    renderSettings();
  });

  document.getElementById('clearReminders').addEventListener('click', () => {
    if (!confirm('确定清空所有提醒吗？')) return;
    data.settings.reminders = [];
    saveData(data);
    renderSettings();
  });

  document.getElementById('reminderList').addEventListener('click', (e) => {
    if (e.target.tagName === 'BUTTON' && e.target.dataset.index !== undefined) {
      data.settings.reminders.splice(parseInt(e.target.dataset.index, 10), 1);
      saveData(data);
      renderSettings();
    }
  });

  document.getElementById('reminderList').addEventListener('change', (e) => {
    const item = e.target.closest('.reminder-item');
    if (!item) return;
    const index = parseInt(item.dataset.index, 10);
    data.settings.reminders[index] = {
      cycleNumber: parseInt(item.querySelector('.reminder-cycle').value, 10) || 1,
      day: parseInt(item.querySelector('.reminder-day').value, 10) || 1,
      label: item.querySelector('.reminder-label').value || ''
    };
    saveData(data);
    renderSettings();
  });

  document.getElementById('exportData').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `diet-tracker-backup-${getTodayKey()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('备份已导出');
  });

  document.getElementById('importData').addEventListener('click', () => {
    document.getElementById('importFile').click();
  });

  document.getElementById('importFile').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const imported = JSON.parse(ev.target.result);
        if (imported.settings && imported.records) {
          saveData(imported);
          updateHeader();
          renderSettings();
          showToast('备份已导入');
        } else {
          showToast('文件格式不正确');
        }
      } catch (err) {
        showToast('导入失败');
      }
    };
    reader.readAsText(file);
  });
}

function initApp() {
  if (!localStorage.getItem(STORAGE_KEY)) {
    const data = loadData();
    const today = new Date();
    today.setDate(today.getDate() - 10);
    data.settings.cycleStartDate = today.toISOString().split('T')[0];
    saveData(data);
  }
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  renderTabs();
  updateHeader();
  renderToday();
}

initApp();
