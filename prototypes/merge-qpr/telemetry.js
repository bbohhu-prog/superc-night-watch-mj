(() => {
  'use strict';

  const STORE_KEY = 'mw_telemetry_v1';
  const MAX_EVENTS = 2000;

  function uid(prefix) {
    return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  const sessionId = uid('s');
  let runId = uid('r');
  let currentLevel = 0;
  let currentElapsed = 0;
  const attemptsByLevel = {};

  function loadEvents() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  let events = loadEvents();

  function saveEvents() {
    try {
      if (events.length > MAX_EVENTS) events = events.slice(events.length - MAX_EVENTS);
      localStorage.setItem(STORE_KEY, JSON.stringify(events));
    } catch (_) {
      /* ignore */
    }
  }

  function configHash() {
    return window.CONFIG_API && typeof window.CONFIG_API.hash === 'function'
      ? window.CONFIG_API.hash()
      : 'default';
  }

  function track(event, props = {}) {
    try {
      const rec = {
        event,
        session_id: sessionId,
        run_id: runId,
        ts_ms: Date.now(),
        level_id: props.level_id != null ? props.level_id : currentLevel,
        elapsed_sec: Number((props.elapsed_sec != null ? props.elapsed_sec : currentElapsed).toFixed(2)),
        config_hash: configHash(),
        props,
      };
      events.push(rec);
      saveEvents();
      // 二期接抖音小游戏 SDK 时只需在此转发：
      // if (window.tt && tt.reportAnalytics) tt.reportAnalytics(event, rec.props);
      return rec;
    } catch (_) {
      return null;
    }
  }

  function startRun(levelId, extra = {}) {
    currentLevel = levelId;
    currentElapsed = 0;
    runId = uid('r');
    attemptsByLevel[levelId] = (attemptsByLevel[levelId] || 0) + 1;
    return track('level_start', {
      attempt_no: attemptsByLevel[levelId],
      ...extra,
    });
  }

  function setElapsed(sec) {
    currentElapsed = Math.max(0, Number(sec) || 0);
  }

  function summarize() {
    const byLevel = {};
    const ensure = (lv) => {
      if (!byLevel[lv]) {
        byLevel[lv] = { starts: 0, wins: 0, fails: 0, aborts: 0, durations: [], actions: [], failPcts: [] };
      }
      return byLevel[lv];
    };

    const firstMergeSecs = [];
    const vacancyRates = [];
    const residualWaits = [];
    let guardTriggers = 0;
    let lastFailInfo = null;

    for (const e of events) {
      const p = e.props || {};
      const lv = e.level_id || 0;
      if (e.event === 'level_start' && lv) ensure(lv).starts += 1;
      if (e.event === 'level_win' && lv) {
        const b = ensure(lv);
        b.wins += 1;
        if (typeof p.duration_sec === 'number') b.durations.push(p.duration_sec);
        if (typeof p.effective_actions === 'number') b.actions.push(p.effective_actions);
      }
      if (e.event === 'level_fail' && lv) {
        const b = ensure(lv);
        b.fails += 1;
        if (typeof p.progress_pct === 'number') b.failPcts.push(p.progress_pct);
        lastFailInfo = { lv, pct: p.progress_pct, lane: p.last_bite_lane, mos: p.last_bite_mos_type };
      }
      if (e.event === 'level_abort' && lv) ensure(lv).aborts += 1;
      if (e.event === 'tool_merge' && p.is_first_merge) firstMergeSecs.push(e.elapsed_sec);
      if (e.event === 'board_sample' && typeof p.vacancy_rate === 'number') vacancyRates.push(p.vacancy_rate);
      if (e.event === 'residual_nest_wait' && typeof p.wait_sec === 'number') residualWaits.push(p.wait_sec);
      if (e.event === 'guard_trigger') guardTriggers += 1;
    }

    const avg = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null);
    const allDur = [];
    const allAct = [];
    const allFailPct = [];
    Object.values(byLevel).forEach((b) => {
      allDur.push(...b.durations);
      allAct.push(...b.actions);
      allFailPct.push(...b.failPcts);
    });

    return {
      totalEvents: events.length,
      currentHash: configHash(),
      byLevel,
      avgFirstMergeSec: avg(firstMergeSecs),
      avgDurationSec: avg(allDur),
      avgEffectiveActions: avg(allAct),
      avgVacancyRate: avg(vacancyRates),
      avgFailPct: avg(allFailPct),
      avgResidualWaitSec: avg(residualWaits),
      guardTriggers,
      lastFailInfo,
    };
  }

  function exportJSON() {
    return JSON.stringify({ exported_at: new Date().toISOString(), summary: summarize(), events }, null, 2);
  }

  function exportCSV() {
    const header = ['ts_ms', 'session_id', 'run_id', 'config_hash', 'level_id', 'elapsed_sec', 'event', 'props_json'];
    const rows = [header.join(',')];
    for (const e of events) {
      const pJson = JSON.stringify(e.props || {}).replace(/"/g, '""');
      rows.push([
        e.ts_ms,
        e.session_id,
        e.run_id,
        e.config_hash,
        e.level_id,
        e.elapsed_sec,
        e.event,
        `"${pJson}"`,
      ].join(','));
    }
    return rows.join('\n');
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 500);
  }

  function fmt(v, suffix = '', digits = 1) {
    return v == null ? '—' : Number(v).toFixed(digits) + suffix;
  }

  function renderDashboard(container) {
    const s = summarize();
    const lvRows = [1, 2, 3, 4, 5].map((lv) => {
      const b = s.byLevel[lv] || { starts: 0, wins: 0, fails: 0, aborts: 0, actions: [] };
      const rate = b.starts ? Math.round((b.wins / b.starts) * 100) + '%' : '—';
      const act = b.actions.length ? (b.actions.reduce((x, y) => x + y, 0) / b.actions.length).toFixed(1) : '—';
      return `<tr><td>关 ${lv}</td><td>${b.starts}</td><td>${b.wins}/${b.fails}</td><td>${rate}</td><td>${act}</td></tr>`;
    }).join('');

    container.innerHTML = `
      <div class="mwt-group">
        <h4>📊 核心指标实时汇总（累计 ${s.totalEvents} 条事件 · #${s.currentHash}）</h4>
        <div class="mwt-row"><span>首次二合平均耗时（目标 ≤15s）</span><strong style="color:#ffe09a">${fmt(s.avgFirstMergeSec, 's')}</strong></div>
        <div class="mwt-row"><span>通关平均时长（目标 45~150s）</span><strong style="color:#ffe09a">${fmt(s.avgDurationSec, 's')}</strong></div>
        <div class="mwt-row"><span>平均有效行动步数（合+换+拍）</span><strong style="color:#ffe09a">${fmt(s.avgEffectiveActions, ' 步')}</strong></div>
        <div class="mwt-row"><span>中段平均空位率（目标 25%~35%）</span><strong style="color:#8fd3c7">${s.avgVacancyRate == null ? '—' : Math.round(s.avgVacancyRate * 100) + '%'}</strong></div>
        <div class="mwt-row"><span>失败平均进度（黄金区间 75%~95%）</span><strong style="color:#ff9b8f">${s.avgFailPct == null ? '—' : Math.round(s.avgFailPct * 100) + '%'}</strong></div>
        <div class="mwt-row"><span>残局拍巢等待 / 兜底触发</span><strong style="color:#8fd3c7">${fmt(s.avgResidualWaitSec, 's')} / ${s.guardTriggers} 次</strong></div>
        ${s.lastFailInfo ? `<div style="font-size:10px;color:#ffb4a8;margin-top:4px">最近失败：关${s.lastFailInfo.lv} 进度${Math.round((s.lastFailInfo.pct || 0) * 100)}%（第${(s.lastFailInfo.lane || 0) + 1}列 · ${s.lastFailInfo.mos || '-'}）</div>` : ''}
      </div>
      <div class="mwt-group">
        <h4>关 1–5 波浪心流采样表</h4>
        <table style="width:100%;border-collapse:collapse;font-size:11px;text-align:left">
          <thead><tr style="color:#8fd3c7;border-bottom:1px solid rgba(255,255,255,.1)">
            <th>关</th><th>开局</th><th>胜/败</th><th>胜率</th><th>有效步</th>
          </tr></thead>
          <tbody>${lvRows}</tbody>
        </table>
      </div>
      <div class="mwt-group" style="display:flex;gap:6px;flex-wrap:wrap">
        <button class="mwt-btn primary" id="mwt-exp-json" type="button">导出 JSON</button>
        <button class="mwt-btn primary" id="mwt-exp-csv" type="button">导出 CSV</button>
        <button class="mwt-btn" id="mwt-refresh-tel" type="button">刷新统计</button>
        <button class="mwt-btn" id="mwt-clear-tel" type="button">清空数据</button>
      </div>
    `;

    container.querySelector('#mwt-exp-json').addEventListener('click', () => {
      downloadFile(`mosquito-telemetry-${configHash()}.json`, exportJSON(), 'application/json');
    });
    container.querySelector('#mwt-exp-csv').addEventListener('click', () => {
      downloadFile(`mosquito-telemetry-${configHash()}.csv`, exportCSV(), 'text/csv;charset=utf-8');
    });
    container.querySelector('#mwt-refresh-tel').addEventListener('click', () => renderDashboard(container));
    container.querySelector('#mwt-clear-tel').addEventListener('click', () => {
      events = [];
      saveEvents();
      renderDashboard(container);
    });
  }

  window.Telemetry = {
    track,
    startRun,
    setElapsed,
    getEvents: () => events.slice(),
    summarize,
    exportJSON,
    exportCSV,
    clear() {
      events = [];
      saveEvents();
    },
    renderDashboard,
  };
})();
