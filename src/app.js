// 關西優雅美食之旅 ｜ app.js
// 資料渲染、搜尋、篩選與 Google Maps 連結產生

(function () {
  const { TRIP, DAYS, CATEGORIES, RESTAURANTS, TRANSPORT, TIPS, SIGHTS } = window.TRIP_DATA;

  // ============== Google Maps 連結產生 ==============
  // 手機點擊會直接開啟 Google Maps App（iOS/Android）
  function mapsUrl(name, address) {
    const query = encodeURIComponent(`${name} ${address || ""}`.trim());
    return `https://www.google.com/maps/search/?api=1&query=${query}`;
  }
  function tabelogSearch(name) {
    return `https://tabelog.com/rstLst/?sw=${encodeURIComponent(name)}`;
  }

  // ============== 共用工具 ==============
  const $  = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const el = (tag, attrs, ...children) => {
    const node = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => {
      if (k === "class") node.className = v;
      else if (k === "html") node.innerHTML = v;
      else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2), v);
      else if (v !== undefined && v !== null) node.setAttribute(k, v);
    });
    children.flat().forEach((c) => {
      if (c == null || c === false) return;
      node.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return node;
  };

  function fmtDate(iso) {
    const d = new Date(iso + "T00:00:00+09:00");
    const m = d.getMonth() + 1, day = d.getDate();
    return `${m}/${day}`;
  }

  function stars(n) {
    if (!n) return "";
    return "⭐".repeat(n);
  }

  // ============== 倒數 ==============
  function renderCountdown() {
    const node = $("#countdown");
    if (!node) return;
    const now = new Date();
    const start = new Date(TRIP.dates.start + "T00:00:00+09:00");
    const end = new Date(TRIP.dates.end + "T23:59:59+09:00");
    const MS_DAY = 86_400_000;
    const diff = Math.ceil((start - now) / MS_DAY);
    if (now > end) {
      node.textContent = "旅程結束・下次再來 🍣";
      node.classList.add("past");
    } else if (now >= start) {
      const dayIdx = Math.floor((now - start) / MS_DAY) + 1;
      node.textContent = `旅行中 · Day ${dayIdx}`;
      node.classList.add("during");
    } else {
      node.textContent = `倒數 ${diff} 天`;
    }
  }

  // ============== Tabs ==============
  function setupTabs() {
    const tabs = $$(".tab");
    tabs.forEach((btn) => {
      btn.addEventListener("click", () => {
        tabs.forEach((b) => b.classList.remove("active"));
        $$(".view").forEach((v) => v.classList.remove("active"));
        btn.classList.add("active");
        const target = btn.dataset.tab;
        $(`#view-${target}`).classList.add("active");
        window.scrollTo({ top: 0, behavior: "smooth" });
        if (location.hash.slice(1) !== target) history.replaceState(null, "", `#${target}`);
      });
    });
    // 啟動時讀 hash
    const hash = location.hash.slice(1);
    if (hash && $(`#view-${hash}`)) {
      const target = $(`.tab[data-tab="${hash}"]`);
      if (target) target.click();
    }
  }

  // ============== 總覽 ==============
  function renderOverview() {
    // Hero stats
    const stats = [
      { num: "6", label: "天" },
      { num: "5", label: "夜" },
      { num: "4", label: "大人" },
    ];
    $("#hero-stats").replaceChildren(
      ...stats.map((s) =>
        el("div", { class: "stat" }, el("div", { class: "stat-num" }, s.num), el("div", { class: "stat-label" }, s.label))
      )
    );

    // Hotel
    const h = TRIP.hotel;
    $("#hotel-info").replaceChildren(
      el("div", { class: "info-row" },
        el("div", { class: "info-key" }, "飯店"),
        el("div", { class: "info-val" }, h.name)
      ),
      el("div", { class: "info-row" },
        el("div", { class: "info-key" }, "位置"),
        el("div", { class: "info-val wrap" }, h.area)
      ),
      el("div", { class: "info-row" },
        el("div", { class: "info-key" }, "地址"),
        el("a", { class: "info-val wrap", href: mapsUrl(h.name, h.address), target: "_blank", rel: "noopener" }, h.address + " 📍")
      ),
      ...h.walking.map((w) =>
        el("div", { class: "info-row" },
          el("div", { class: "info-key" }, `步行至 ${w.to}`),
          el("div", { class: "info-val" }, `${w.minutes} 分`)
        )
      ),
      el("p", { class: "tip-box" }, h.note)
    );

    // Flights
    $("#flight-info").replaceChildren(
      ...TRIP.flights.map((f) =>
        el("div", { class: "info-row" },
          el("div", { class: "info-key" }, `${f.label}・${fmtDate(f.date)}`),
          el("div", { class: "info-val wrap" }, `${f.code}　${f.from} ${f.departure} → ${f.to} ${f.arrival}`)
        )
      )
    );

    // Summary days
    $("#summary-days").replaceChildren(
      ...DAYS.map((d) =>
        el("div", { class: "summary-day", onclick: () => jumpToDay(d.day) },
          el("div", { class: "s-date" }, `${fmtDate(d.date)}（${d.dow}）`),
          el("div", null,
            el("div", { class: "s-theme" }, `Day ${d.day}・${d.theme}`),
            el("div", { class: "muted small" }, d.city)
          ),
          el("div", { class: "s-level" }, d.level)
        )
      )
    );

    // Budget
    const b = TRIP.budget;
    $("#budget-info").replaceChildren(
      el("div", { class: "info-row" },
        el("div", { class: "info-key" }, "匯率參考"),
        el("div", { class: "info-val" }, b.fx)
      ),
      el("div", { class: "info-row" },
        el("div", { class: "info-key" }, "機票＋住宿（已付）"),
        el("div", { class: "info-val" }, `NT$${b.fixed.total.toLocaleString()}（4 人）`)
      ),
      el("div", { class: "info-row" },
        el("div", { class: "info-key" }, "在地花費（4 人）"),
        el("div", { class: "info-val" }, `NT$${b.local.min.toLocaleString()}–${b.local.max.toLocaleString()}`)
      ),
      el("div", { class: "info-row" },
        el("div", { class: "info-key" }, "每人總預算"),
        el("div", { class: "info-val" }, `NT$${b.perPerson.min.toLocaleString()}–${b.perPerson.max.toLocaleString()}`)
      ),
      el("p", { class: "tip-box" }, "取消京都行程後，省下的交通與懷石餐費轉為大阪本地的壽司／鰻魚飯，整體花費差不多但更輕鬆。")
    );
  }

  // ============== 行程 ==============
  function renderItinerary() {
    const nav = $("#day-nav");
    nav.replaceChildren(
      el("button", { class: "day-btn active", "data-day": "all", onclick: (e) => filterDay(e, "all") }, "全部"),
      ...DAYS.map((d) =>
        el("button", { class: "day-btn", "data-day": d.day, onclick: (e) => filterDay(e, d.day) }, `Day ${d.day}`)
      )
    );

    $("#day-cards").replaceChildren(...DAYS.map(renderDayCard));
  }

  function filterDay(e, day) {
    $$(".day-btn").forEach((b) => b.classList.remove("active"));
    e.currentTarget.classList.add("active");
    $$(".day-card").forEach((card) => {
      const d = card.dataset.day;
      card.style.display = day === "all" || d === String(day) ? "" : "none";
    });
  }

  function renderDayCard(d) {
    const meals = el("div", { class: "meals" },
      ...d.meals.map((m) =>
        el("div", { class: "meal" },
          el("div", { class: "meal-head" },
            el("span", { class: "meal-type" }, m.type),
            el("span", { class: "meal-name" }, m.title),
            m.star ? el("span", { class: "meal-stars" }, stars(m.star)) : null
          ),
          el("p", { class: "meal-note" }, m.note)
        )
      )
    );

    const catChips = el("div", { class: "cat-chips" },
      ...d.categories.map((cat) => {
        const c = CATEGORIES[cat] || { label: cat, icon: "🍽️" };
        return el("a", {
          class: "cat-chip",
          href: "#food",
          onclick: () => jumpToCategory(cat),
        }, `${c.icon} ${c.label}`);
      })
    );

    return el("div", { class: "day-card", "data-day": d.day, id: `day-${d.day}` },
      el("div", { class: "day-head" },
        el("div", { class: "day-ribbon" },
          el("span", { class: "day-no" }, `DAY ${d.day}`),
          el("span", { class: "day-date" }, `${fmtDate(d.date)}（${d.dow}）`),
          el("span", { class: "day-city" }, d.city),
          el("span", { class: "day-level" }, d.level)
        ),
        el("div", { class: "day-theme" }, d.theme),
        el("p", { class: "day-summary" }, d.summary)
      ),
      el("div", { class: "day-body" },
        el("div", { class: "sec-title" }, "🕐 時間軸"),
        el("ul", { class: "timeline" },
          ...d.timeline.map((t) =>
            el("li", null,
              el("span", { class: "tl-time" }, t.time),
              el("span", { class: "tl-event" }, t.event)
            )
          )
        ),
        el("div", { class: "sec-title" }, "🍽️ 美食推薦"),
        meals,
        d.tips ? el("div", { class: "tip-box" }, d.tips) : null,
        el("div", { class: "sec-title" }, "🔎 相關類別（點擊跳到美食頁）"),
        catChips
      )
    );
  }

  function jumpToDay(day) {
    $(`.tab[data-tab="itinerary"]`).click();
    setTimeout(() => {
      $(`.day-btn[data-day="${day}"]`).click();
      const node = $(`#day-${day}`);
      if (node) node.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
  }

  // ============== 美食 ==============
  let foodFilter = { day: "all", cat: "all", query: "" };

  function renderFoodFilters() {
    // Day filters
    const dayGroup = $("#filter-day");
    dayGroup.replaceChildren(
      el("span", { class: "filter-label" }, "日期"),
      el("button", { class: "chip active", "data-filter-day": "all", onclick: (e) => setDayFilter(e, "all") }, "全部"),
      ...DAYS.map((d) =>
        el("button", {
          class: "chip", "data-filter-day": d.day,
          onclick: (e) => setDayFilter(e, d.day),
        }, `D${d.day}`)
      )
    );
    // Category filters
    const catGroup = $("#filter-cat");
    const usedCats = new Set(RESTAURANTS.map((r) => r.category));
    catGroup.replaceChildren(
      el("span", { class: "filter-label" }, "類別"),
      el("button", { class: "chip active", "data-filter-cat": "all", onclick: (e) => setCatFilter(e, "all") }, "全部"),
      ...Object.entries(CATEGORIES).filter(([k]) => usedCats.has(k)).map(([key, c]) =>
        el("button", {
          class: "chip", "data-filter-cat": key,
          onclick: (e) => setCatFilter(e, key),
        }, `${c.icon} ${c.label}`)
      )
    );
  }

  function setDayFilter(e, day) {
    $$("#filter-day .chip").forEach((c) => c.classList.remove("active"));
    e.currentTarget.classList.add("active");
    foodFilter.day = day;
    renderFoodList();
  }

  function setCatFilter(e, cat) {
    $$("#filter-cat .chip").forEach((c) => c.classList.remove("active"));
    e.currentTarget.classList.add("active");
    foodFilter.cat = cat;
    renderFoodList();
  }

  function setupSearch() {
    const input = $("#food-search");
    const clear = $("#search-clear");
    input.addEventListener("input", (e) => {
      foodFilter.query = e.target.value.trim().toLowerCase();
      clear.classList.toggle("show", !!foodFilter.query);
      renderFoodList();
    });
    clear.addEventListener("click", () => {
      input.value = "";
      foodFilter.query = "";
      clear.classList.remove("show");
      renderFoodList();
      input.focus();
    });
  }

  function renderFoodList() {
    const list = $("#food-list");
    const filtered = RESTAURANTS.filter((r) => {
      if (foodFilter.day !== "all" && !r.days.includes(Number(foodFilter.day))) return false;
      if (foodFilter.cat !== "all" && r.category !== foodFilter.cat) return false;
      if (foodFilter.query) {
        const q = foodFilter.query;
        const hay = [r.name, r.area, r.city, r.address || "", r.note || "", r.highlight || "",
                     (CATEGORIES[r.category] && CATEGORIES[r.category].label) || ""]
                     .join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    $("#food-count").textContent = `${filtered.length} 間餐廳`;

    if (!filtered.length) {
      list.replaceChildren(
        el("div", { class: "empty-state" },
          el("div", { class: "emo" }, "🔍"),
          el("p", null, "找不到符合條件的餐廳，試試換個關鍵字？")
        )
      );
      return;
    }

    list.replaceChildren(...filtered.map(renderResto));
  }

  function renderResto(r) {
    const cat = CATEGORIES[r.category] || { label: r.category, icon: "🍽️" };
    const metas = [];
    if (r.price) metas.push(el("span", { class: "meta-price" }, r.price));
    if (r.tabelog) metas.push(el("span", null, `Tabelog ${r.tabelog}`));
    if (r.hours) metas.push(el("span", null, `🕒 ${r.hours}`));
    if (r.area) metas.push(el("span", null, `📍 ${r.city}・${r.area}`));

    const actions = [
      el("a", { class: "btn btn-map", href: mapsUrl(r.name, r.address), target: "_blank", rel: "noopener" },
        "📍 Google Maps"),
      el("a", { class: "btn btn-tabelog", href: tabelogSearch(r.name), target: "_blank", rel: "noopener" },
        "🔗 Tabelog"),
    ];
    const phoneMatch = (r.reservation || "").match(/0\d[\d\-]{6,}/);
    if (phoneMatch) {
      const phone = phoneMatch[0];
      actions.push(el("a", { class: "btn btn-phone", href: `tel:+81${phone.replace(/[^\d]/g, "").replace(/^0/, "")}` }, `📞 ${phone}`));
    }

    return el("div", { class: "resto", "data-id": r.id },
      el("div", { class: "resto-days" },
        ...r.days.map((d) => el("span", { class: "day-dot", title: `Day ${d}` }, `${d}`))
      ),
      el("div", { class: "resto-top" },
        el("div", { class: "resto-icon" }, cat.icon),
        el("div", { class: "resto-titles" },
          el("h3", { class: "resto-name" }, r.name),
          el("div", { class: "resto-sub" },
            el("span", null, cat.label),
            r.tabelog ? [el("span", { class: "dot" }, "·"), el("span", { class: "resto-rating" }, `★ ${r.tabelog}`)] : null
          )
        )
      ),
      r.highlight ? el("div", { class: "resto-highlight" }, r.highlight) : null,
      r.note ? el("p", { class: "resto-note" }, r.note) : null,
      metas.length ? el("div", { class: "resto-meta" }, ...metas) : null,
      r.reservation ? el("p", { class: "muted small" }, `預約：${r.reservation}`) : null,
      el("div", { class: "resto-actions" }, ...actions)
    );
  }

  function jumpToCategory(cat) {
    $(`.tab[data-tab="food"]`).click();
    setTimeout(() => {
      const chip = $(`.chip[data-filter-cat="${cat}"]`);
      if (chip) chip.click();
    }, 60);
  }

  // ============== 交通 ==============
  function renderTransport() {
    // KIX-Namba
    $("#kix-namba").replaceChildren(
      el("div", { class: "option-list" },
        ...TRANSPORT.kixNamba.map((o) =>
          el("div", { class: "option" },
            el("div", { class: "option-head" },
              el("span", { class: "option-name" }, o.name),
              el("span", { class: "option-meta" },
                el("span", { class: "time-val" }, o.time),
                el("span", { class: "fare" }, o.fare)
              )
            ),
            el("p", { class: "option-note" }, o.note)
          )
        )
      )
    );

    // Metro lines
    $("#metro-lines").replaceChildren(
      el("div", { class: "option-list" },
        ...TRANSPORT.metroLines.map((l) =>
          el("div", { class: "option" },
            el("div", { class: "option-name" }, l.name),
            el("p", { class: "option-path" }, l.stations),
            l.note ? el("p", { class: "option-note" }, l.note) : null
          )
        )
      )
    );
    $("#metro-fare").textContent = `票價：${TRANSPORT.metroFare}`;

    // Osaka-Kobe
    $("#osaka-kobe").replaceChildren(renderRouteTable(TRANSPORT.osakaKobe));
    // Osaka-Nara
    $("#osaka-nara").replaceChildren(renderRouteTable(TRANSPORT.osakaNara));

    // ICOCA
    const ic = TRANSPORT.icoca;
    $("#icoca-info").replaceChildren(
      el("div", { class: "info-row" },
        el("div", { class: "info-key" }, "購買"),
        el("div", { class: "info-val" }, ic.price)
      ),
      el("div", { class: "info-row" },
        el("div", { class: "info-key" }, "最高儲值"),
        el("div", { class: "info-val" }, ic.maxBalance)
      ),
      el("p", { class: "muted small", style: "margin-top:8px;line-height:1.6" }, ic.note)
    );

    // Passes
    $("#passes-info").replaceChildren(
      ...TRANSPORT.passes.map((p) =>
        el("div", { class: "info-row" },
          el("div", { class: "info-key" }, p.day),
          el("div", { class: "info-val wrap" }, p.pass)
        )
      )
    );
  }

  function renderRouteTable(rows) {
    const table = el("table", { class: "table" },
      el("thead", null,
        el("tr", null,
          el("th", null, "路線"),
          el("th", null, "時間"),
          el("th", null, "票價"),
          el("th", null, "備註")
        )
      ),
      el("tbody", null,
        ...rows.map((r) =>
          el("tr", null,
            el("td", null, el("strong", null, r.route), el("div", { class: "muted small" }, r.path)),
            el("td", { class: "time-val" }, r.time),
            el("td", { class: "fare" }, r.fare),
            el("td", { class: "muted small" }, r.note)
          )
        )
      )
    );
    return table;
  }

  // ============== 實用 ==============
  function renderTips() {
    // Weather
    const w = TIPS.weather;
    $("#weather-info").replaceChildren(
      el("div", { class: "info-row" },
        el("div", { class: "info-key" }, "季節"),
        el("div", { class: "info-val" }, w.season)
      ),
      el("div", { class: "info-row" },
        el("div", { class: "info-key" }, "氣溫"),
        el("div", { class: "info-val" }, `${w.lowTemp} – ${w.highTemp}`)
      ),
      el("div", { class: "info-row" },
        el("div", { class: "info-key" }, "濕度"),
        el("div", { class: "info-val" }, w.humidity)
      ),
      el("div", { class: "info-row" },
        el("div", { class: "info-key" }, "UV 指數"),
        el("div", { class: "info-val" }, w.uv)
      ),
      el("p", { class: "tip-box" }, w.note)
    );

    // Packing
    $("#packing-list").replaceChildren(...TIPS.packing.map((p) => el("li", null, p)));

    // Reminders
    $("#reminders-list").replaceChildren(
      ...TIPS.reminders.map((r) =>
        el("div", { class: "reminder" },
          el("h4", null, r.title),
          el("p", null, r.body)
        )
      )
    );

    // Sights
    $("#sights-list").replaceChildren(
      ...SIGHTS.map((s) =>
        el("div", { class: "sight" },
          el("div", { class: "sight-head" },
            el("span", { class: "sight-name" }, s.name),
            el("span", { class: "sight-badge" }, s.city),
            el("span", { class: "sight-day" }, `Day ${s.day}・${s.time}`)
          ),
          el("p", { class: "sight-note" }, s.note),
          el("a", {
            class: "btn btn-map",
            href: mapsUrl(s.name, s.city),
            target: "_blank",
            rel: "noopener",
          }, "📍 Google Maps")
        )
      )
    );

    // Rainy
    $("#rainy-list").replaceChildren(...TIPS.rainyPlan.map((r) => el("li", null, r)));

    // Breakfast
    $("#breakfast-list").replaceChildren(
      ...TIPS.breakfast.map((b) =>
        el("div", { class: "bk-item" },
          el("div", { class: "bk-head" },
            el("span", { class: "bk-type" }, b.type),
            el("span", { class: "bk-price" }, b.price)
          ),
          el("div", { class: "bk-place" }, b.place),
          el("div", { class: "bk-note" }, b.note)
        )
      )
    );
  }

  // ============== init ==============
  document.addEventListener("DOMContentLoaded", () => {
    renderCountdown();
    setupTabs();
    renderOverview();
    renderItinerary();
    renderFoodFilters();
    setupSearch();
    renderFoodList();
    renderTransport();
    renderTips();
    // 每分鐘更新倒數
    setInterval(renderCountdown, 60_000);
  });
})();
