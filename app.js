const state = {
  view: "home",
  previousView: "home",
  data: null,
  cart: {},
  roomSearch: { checkIn: "08月02日", checkOut: "08月04日", nights: 2, adults: 2, children: 0, rooms: 1 },
  checkoutCompleted: false,
  keycardOption: "direct",
  bookingFilter: "all",
  menuCategory: "全部",
  orderFilter: "all",
  profileSection: "benefits",
  chatContext: "",
  chatSession: 0,
  pendingChatService: null,
  messages: []
};

const ORDER_TYPES = [
  { id: "all", label: "全部" },
  { id: "booking", label: "住宿" },
  { id: "food", label: "餐饮" },
  { id: "service", label: "服务" },
  { id: "checkout", label: "退房" }
];

const app = document.querySelector("#app");
const bottomNav = document.querySelector("#bottomNav");
const backButton = document.querySelector("#backButton");
const propertySwitcher = document.querySelector("#propertySwitcher");
const noticeButton = document.querySelector("#noticeButton");
const modalLayer = document.querySelector("#modalLayer");
const modalCard = document.querySelector("#modalCard");
const toast = document.querySelector("#toast");
const chatPanel = document.querySelector("#chatPanel");
const chatMessages = document.querySelector("#chatMessages");
const chatContext = document.querySelector("#chatContext");
const iosStatusTime = document.querySelector("#iosStatusTime");

async function init() {
  updateIosStatusTime();
  setInterval(updateIosStatusTime, 60000);
  try {
    const response = await fetch("data.json?v=20260731-profile", { cache: "no-store" });
    state.data = await response.json();
  } catch (error) {
    app.innerHTML = `<div class="page"><div class="page-title"><h2>数据加载失败</h2><p>请通过本地 HTTP 服务打开页面。</p></div></div>`;
    return;
  }
  state.messages = [
    { from: "ai", welcome: true, title: "你好", text: "我是铂菲朗酒店的AI管家，有什么问题都可以告诉我" }
  ];
  render();
  renderChat();
  bindGlobalEvents();
}

function render() {
  const views = { home: renderHome, booking: renderBooking, dining: renderDining, service: renderService, checkout: renderCheckout, orders: renderOrders, profile: renderProfile, profileDetail: renderProfileDetail };
  app.innerHTML = (views[state.view] || renderHome)();
  document.querySelector("#appShell").classList.toggle("dining-mode", state.view === "dining");
  document.querySelector("#appShell").classList.toggle("immersive-top", ["home", "profile"].includes(state.view));
  app.scrollTop = 0;
  syncHeaderControls();
  const activeNavView = state.view === "profileDetail" ? "profile" : state.view;
  document.querySelectorAll(".nav-item").forEach(item => item.classList.toggle("active", item.dataset.view === activeNavView));
  backButton.classList.toggle("hidden", ["home", "booking", "service", "orders", "profile"].includes(state.view));
  bindViewEvents();
}

function renderHome() {
  const { hotel, member } = state.data;
  return `
    <section class="hero">
      <span class="weather-pill">${hotel.city} · ${hotel.weather}</span>
      <div class="hero-copy"><span class="hero-kicker">A BEAUTIFUL STAY, BEAUTIFULLY MADE</span><h2>铂菲朗，致意美好</h2><p>以精致空间与贴心服务，让每一次停留都值得珍藏</p></div>
    </section>
    <section class="booking-widget">
      <div class="date-row">
        <button class="date-field" data-action="date"><small>入住</small><strong>08月02日</strong><span>周日</span></button>
        <div class="night-count">2晚</div>
        <button class="date-field" data-action="date"><small>离店</small><strong>08月04日</strong><span>周二</span></button>
      </div>
      <div class="guest-line"><span>铂菲朗·致美酒店</span><button data-action="guests">${guestSummary(state.roomSearch)} ›</button></div>
      <button class="primary-button" data-view-target="booking">查询房价</button>
    </section>
    ${state.checkoutCompleted ? `<section class="section stay-section">
      <div class="section-heading"><h3>最近行程</h3><button data-view-target="orders">查看记录 ›</button></div>
      <article class="stay-card">
        <div class="stay-card-top"><span class="stay-badge">已退房</span><span>1608 房</span></div>
        <h3>期待与您再次相见</h3>
        <p>退房已由 PMS 确认 · 客房已进入待清扫状态</p>
        <div class="stay-actions"><button data-view-target="orders">查看退房记录</button><button class="checkout-entry" data-action="invoice">申请发票 ›</button></div>
      </article>
    </section>` : `<section class="section stay-section">
      <div class="section-heading"><h3>我的住店</h3><button data-view-target="orders">查看订单 ›</button></div>
      <article class="stay-card">
        <div class="stay-card-top"><span class="stay-badge">在住中</span><span>1608 房</span></div>
        <h3>致美行政大床房</h3>
        <p>08月02日入住 · 08月04日 12:00前退房</p>
        <div class="stay-actions"><button data-view-target="service">住店服务</button><button class="checkout-entry" data-view-target="checkout">无感退房 ›</button></div>
      </article>
    </section>`}
    <section class="section">
      <div class="section-heading"><h3>尊享服务</h3><button data-view-target="service">全部服务 ›</button></div>
      <div class="quick-grid">
        <button class="quick-card" data-view-target="dining"><span class="qicon">◎</span><span>客房点餐</span></button>
        <button class="quick-card" data-action="repair"><span class="qicon">⚒</span><span>设施报修</span></button>
        <button class="quick-card" ${state.checkoutCompleted ? 'data-view-target="orders"' : 'data-view-target="checkout"'}><span class="qicon">✓</span><span>${state.checkoutCompleted ? "退房记录" : "无感退房"}</span></button>
        <button class="quick-card" data-action="concierge"><span class="qicon">✦</span><span>致美管家</span></button>
      </div>
    </section>
    <section class="section">
      <div class="section-heading"><h3>会员礼遇</h3><button data-view-target="profile">查看权益 ›</button></div>
    </section>
    <div class="member-banner">
      <small>BOFEILANG PRIVILEGE · ${member.level}</small><strong>${member.benefit}</strong><p>${member.points.toLocaleString()} 积分已累计，本次住宿可享欢迎水果</p><button data-view-target="profile">进入会员中心</button>
    </div>`;
}

function pageTitle(eyebrow, title, sub) {
  return `<div class="page-title"><span class="eyebrow">${eyebrow}</span><h2>${title}</h2><p>${sub}</p></div>`;
}

function renderBooking() {
  const filters = [
    { id: "all", label: "全部房型" },
    { id: "king", label: "大床房" },
    { id: "executive", label: "行政房" },
    { id: "breakfast", label: "含早餐" },
    { id: "cancellable", label: "可取消" }
  ];
  const rooms = state.data.rooms.filter(room => {
    if (state.bookingFilter === "all") return true;
    if (state.bookingFilter === "king") return room.bedType === "king";
    if (state.bookingFilter === "executive") return room.executive;
    if (state.bookingFilter === "breakfast") return room.breakfast !== "不含早";
    if (state.bookingFilter === "cancellable") return room.cancellable;
    return true;
  }).map(room => ({ room, fit: roomFit(room, state.roomSearch) }))
    .sort((a, b) => b.fit.score - a.fit.score || a.room.memberPrice - b.room.memberPrice);
  return `<section class="page">
    ${pageTitle("STAY WITH BOFEILANG", "选择您的致美居所", `${state.roomSearch.checkIn} — ${state.roomSearch.checkOut} · ${guestSummary(state.roomSearch)}`)}
    <div class="filter-bar">${filters.map(filter => `<button class="chip ${state.bookingFilter === filter.id ? "active" : ""}" data-room-filter="${filter.id}">${filter.label}</button>`).join("")}</div>
    <div class="filter-result"><span>${filters.find(filter => filter.id === state.bookingFilter).label}</span><small>已按入住信息排序 · ${rooms.length} 种</small></div>
    ${rooms.map(({ room, fit }, index) => `
      <article class="room-card ${fit.suitable ? "" : "room-unsuitable"}" data-room-detail="${room.id}" role="button" tabindex="0" aria-label="查看${room.name}详情">
        <div class="room-image ${room.theme} ${room.image ? "has-photo" : ""}">${room.image ? `<img src="${room.image}" alt="${room.name}客房实景">` : ""}<span class="room-tag">${room.tag}</span>${index === 0 && fit.suitable ? `<span class="room-recommend">为您推荐</span>` : ""}<span class="room-stock">仅剩 ${room.inventory} 间</span></div>
        <div class="room-info"><h3>${room.name}</h3><p>${room.subtitle} · ${room.breakfast}</p><span class="room-fit ${fit.suitable ? "" : "warning"}">${fit.message}</span>
          <div class="room-bottom"><div class="price"><small>${state.data.member.level}价</small><strong>¥${room.memberPrice}</strong><span> / 晚</span></div><button data-book-room="${room.id}" ${fit.suitable ? "" : "disabled"}>${fit.suitable ? "选择房型" : "人数超限"}</button></div>
        </div>
      </article>`).join("") || `<div class="room-empty"><strong>当前没有匹配房型</strong><p>可以切换其他筛选条件查看。</p></div>`}
  </section>`;
}

function guestSummary(search) {
  return `${search.rooms}间 · ${search.adults}成人${search.children ? ` · ${search.children}儿童` : ""}`;
}

function roomFit(room, search) {
  const guestsPerRoom = Math.ceil((search.adults + search.children) / search.rooms);
  const adultsPerRoom = Math.ceil(search.adults / search.rooms);
  const childrenPerRoom = Math.ceil(search.children / search.rooms);
  const inventorySufficient = room.inventory >= search.rooms;
  const suitable = inventorySufficient && guestsPerRoom <= room.maxGuests && adultsPerRoom <= room.maxAdults && childrenPerRoom <= room.maxChildren;
  let score = suitable ? 100 : -100;
  if (suitable) {
    score += Math.max(0, 24 - (room.maxGuests - guestsPerRoom) * 8);
    if (search.children > 0 && room.bedType === "twin") score += 24;
    if (search.children > 0 && room.id === "boffo-suite") score += 28;
    if (adultsPerRoom >= 3 && room.bedType === "twin") score += 32;
    if (search.children === 0 && adultsPerRoom <= 2 && room.bedType === "king") score += 16;
  }
  return {
    suitable,
    score,
    message: suitable
      ? `适合本次入住 · 每间最多${room.maxAdults}成人${room.maxChildren ? `${room.maxChildren}儿童` : ""}`
      : !inventorySufficient
        ? `当前仅剩${room.inventory}间，少于您需要的${search.rooms}间`
        : `每间最多${room.maxAdults}成人${room.maxChildren ? `${room.maxChildren}儿童` : ""}，建议增加房间数`
  };
}

function renderDining() {
  const cartCount = Object.values(state.cart).reduce((a, b) => a + b, 0);
  const total = state.data.menu.reduce((sum, item) => sum + (state.cart[item.id] || 0) * item.price, 0);
  const categories = ["全部", "主厨推荐", "深夜食堂", "轻食饮品"];
  const menu = state.menuCategory === "全部" ? state.data.menu : state.data.menu.filter(item => item.category === state.menuCategory);
  return `<section class="page dining-page">
    ${pageTitle("IN-ROOM DINING", "致美客房餐", "营业至 23:30 · 预计 35–45 分钟送达")}
    <div class="menu-tabs">${categories.map(category => `<button class="menu-tab ${state.menuCategory === category ? "active" : ""}" data-menu-category="${category}">${category}</button>`).join("")}</div>
    <div class="menu-list">${menu.map(item => {
      const spriteX = (item.sprite % 4) * 100 / 3;
      const spriteY = Math.floor(item.sprite / 4) * 50;
      return `<article class="menu-item"><div class="food-art" style="--food-x:${spriteX}%;--food-y:${spriteY}%" role="img" aria-label="${item.name}菜品图片"></div><div class="menu-info"><h4>${item.name}</h4><p>${item.description}</p>${item.allergen ? `<span class="allergen">△ ${item.allergen}</span>` : ""}<span class="menu-price">¥${item.price}</span><button class="add-button" data-add-item="${item.id}">+</button></div></article>`;
    }).join("")}</div>
    <div class="cart-bar"><div><small>${cartCount ? `已选 ${cartCount} 件` : "购物车还是空的"}</small><strong>¥${total}</strong></div><button data-action="checkout" ${cartCount ? "" : "disabled"}>去结算</button></div>
  </section>`;
}

function renderService() {
  return `<section class="page">
    ${pageTitle("AT YOUR SERVICE", "住店服务", "已绑定房间 1608 · 服务时间 07:00–23:30")}
    <div class="service-hero"><small>AI CONCIERGE</small><h3>想要什么，直接告诉我</h3><p>您也可以用自然语言描述需求，由致美管家为您办理。</p></div>
    ${state.checkoutCompleted ? "" : `<button class="checkout-banner" data-view-target="checkout"><span><small>EXPRESS CHECK-OUT</small><strong>无感退房，即刻离店</strong><em>已核验住店身份 · 1608房</em></span><b>›</b></button>`}
    <div class="service-list">${state.data.services.map(service => `<button class="service-card" data-service="${service.id}"><span class="service-icon">${service.icon}</span><strong>${service.name}</strong><small>${service.hint}</small></button>`).join("")}</div>
  </section>`;
}

function renderCheckout() {
  if (state.checkoutCompleted) {
    return `<section class="page checkout-page checkout-success-page">
      <div class="success-orbit"><span>✓</span></div>
      <span class="success-kicker">CHECK-OUT COMPLETED</span>
      <h2>退房成功，可以直接离店</h2>
      <p>PMS 已确认 1608 房退房成功，房卡将按酒店规则失效。</p>
      <div class="room-flow-card">
        <div class="flow-title"><strong>客房状态已同步</strong><span>11:26 更新</span></div>
        <div class="room-flow"><div class="done"><i>✓</i><span>退房成功</span></div><b></b><div class="active"><i>✦</i><span>空置·待清扫</span></div><b></b><div><i>3</i><span>已清洁可售</span></div></div>
        <p>客房部已收到清扫任务，完成清扫与检查后才会恢复可售。</p>
      </div>
      <button class="primary-button" data-view-target="home">返回首页</button>
      <button class="checkout-secondary" data-action="invoice">申请电子发票</button>
    </section>`;
  }
  return `<section class="page checkout-page">
    ${pageTitle("EXPRESS CHECK-OUT", "无感退房", "先核对账单，确认后即可直接离店")}
    <div class="identity-strip"><span>✓</span><div><strong>住店身份已验证</strong><small>林女士 · 1608房</small></div></div>
    <div class="checkout-card">
      <div class="checkout-card-head"><span>房账明细</span><small>PMS 实时更新</small></div>
      <div class="bill-row"><span>房费 · 2晚</span><strong>¥2,396</strong></div>
      <div class="bill-row"><span>餐饮及其他已入账消费</span><strong>¥0</strong></div>
      <div class="bill-row settled"><span>已支付</span><strong>-¥2,396</strong></div>
      <div class="bill-total"><span>待支付</span><strong>¥0</strong></div>
      <p><i>✓</i> 当前账单已结清，无需再次支付</p>
    </div>
    <div class="checkout-card keycard-card">
      <div class="checkout-card-head"><span>房卡处理</span><small>不强制归还</small></div>
      <label class="keycard-option ${state.keycardOption === "return" ? "selected" : ""}"><input type="radio" name="keycard" value="return" ${state.keycardOption === "return" ? "checked" : ""}><span><strong>归还至前台或回收箱</strong><small>离店时放入电梯厅房卡回收箱</small></span><i></i></label>
      <label class="keycard-option ${state.keycardOption === "direct" ? "selected" : ""}"><input type="radio" name="keycard" value="direct" ${state.keycardOption === "direct" ? "checked" : ""}><span><strong>不归还，直接离店</strong><small>退房成功后房卡将按酒店规则失效</small></span><i></i></label>
    </div>
    <label class="invoice-line"><span><i>▧</i><span><strong>需要电子发票</strong><small>退房成功后填写开票信息</small></span></span><input type="checkbox" id="invoiceToggle"><b></b></label>
    <div class="checkout-notice"><strong>确认前请留意</strong><p>提交后将由 PMS 确认退房。只有系统返回成功后，才会更新客房状态并创建清扫任务。</p></div>
    <button class="primary-button checkout-submit" data-confirm-checkout>确认退房并直接离店</button>
  </section>`;
}

function renderOrders() {
  const visibleOrders = state.orderFilter === "all"
    ? state.data.orders
    : state.data.orders.filter(order => order.type === state.orderFilter);
  const activeType = ORDER_TYPES.find(type => type.id === state.orderFilter) || ORDER_TYPES[0];
  return `<section class="page">
    ${pageTitle("MY JOURNEY", "我的订单", "住宿、餐饮、服务与退房进度都在这里")}
    <div class="order-filter" role="tablist" aria-label="订单类型">${ORDER_TYPES.map(type => `<button role="tab" aria-selected="${state.orderFilter === type.id}" class="${state.orderFilter === type.id ? "active" : ""}" data-order-filter="${type.id}">${type.label}</button>`).join("")}</div>
    <div id="ordersList">${visibleOrders.length ? visibleOrders.map(order => orderCard(order)).join("") : `<div class="order-empty"><span>◇</span><strong>暂无${activeType.label}订单</strong><p>该类型的订单创建后会显示在这里</p></div>`}</div>
  </section>`;
}

function orderCard(order) {
  const processing = order.status.includes("处理");
  const typeLabel = ORDER_TYPES.find(type => type.id === order.type)?.label || "其他";
  return `<article class="order-card" data-order-type="${order.type}"><div class="order-top"><span class="order-identity"><b>${typeLabel}</b><em>${order.id}</em></span><span class="status ${processing ? "processing" : ""}">${order.status}</span></div><h3>${order.title}</h3><p>${order.meta}</p>${order.requestContent ? `<div class="order-request"><span>客人描述</span><p>${escapeHtml(order.requestContent)}</p></div>` : ""}<div class="order-actions">${order.amount ? `<strong style="margin-right:auto;font-size:13px">¥${order.amount}</strong>` : ""}<button data-chat-order="${order.id}">咨询管家</button><button class="primary" data-order-detail="${order.id}">查看详情</button></div></article>`;
}

function renderProfile() {
  const member = state.data.member;
  return `<section class="page">
    <div class="profile-head"><div class="profile-user"><div class="avatar">林</div><div><h2>${member.name}</h2><p>◆ ${member.level} · ${member.phone}</p><small>会员号 ${member.memberNo}</small></div></div><div class="profile-stats"><button data-profile-section="points"><strong>${member.points}</strong><small>积分</small></button><button data-profile-section="coupons"><strong>${member.coupons}</strong><small>优惠券</small></button><button data-profile-section="benefits"><strong>${state.data.benefits.length}</strong><small>会员权益</small></button></div></div>
    <div class="benefit-card"><div><small>${member.level} · 本期专属权益</small><strong>${member.benefit}</strong><span>距${member.nextLevel}还差 ${member.nextLevelGrowth - member.growth} 成长值</span></div><button data-profile-section="benefits">查看全部 ›</button></div>
    <div class="profile-group-title"><span>资产</span><small>会员资产与业务系统实时同步</small></div>
    <div class="settings-list">
      <button class="setting-row" data-profile-section="points"><span><i>◈</i><span>积分明细<small>${member.expiringPoints}积分将于${member.expiringDate}过期</small></span></span><em>${member.points}分 ›</em></button>
      <button class="setting-row" data-profile-section="coupons"><span><i>◇</i><span>优惠券<small>房费、早餐与客房餐专享券</small></span></span><em>${member.coupons}张 ›</em></button>
    </div>
    <div class="profile-group-title"><span>个人与设置</span><small>仅展示当前服务所需信息</small></div>
    <div class="settings-list">
      <button class="setting-row" data-profile-section="invoices"><span><i>▧</i><span>发票抬头<small>${state.data.invoiceTitles[0].name}</small></span></span><em>${state.data.invoiceTitles.length}个 ›</em></button>
      <button class="setting-row" data-profile-section="personal"><span><i>◎</i><span>常用信息<small>住客、联系方式与住店偏好</small></span></span><em>已完善 ›</em></button>
      <button class="setting-row" data-profile-section="privacy"><span><i>○</i><span>授权与隐私<small>服务通知、营销和偏好授权</small></span></span><em>›</em></button>
      <button class="setting-row" data-profile-section="help"><span><i>?</i><span>帮助与反馈<small>常见问题、联系酒店与意见反馈</small></span></span><em>›</em></button>
    </div>
  </section>`;
}

function renderProfileDetail() {
  const renderers = {
    benefits: renderBenefitsDetail,
    points: renderPointsDetail,
    coupons: renderCouponsDetail,
    invoices: renderInvoicesDetail,
    personal: renderPersonalDetail,
    privacy: renderPrivacyDetail,
    help: renderHelpDetail
  };
  return (renderers[state.profileSection] || renderBenefitsDetail)();
}

function profileDetailPage(kicker, title, description, body) {
  return `<section class="page profile-detail-page">${pageTitle(kicker, title, description)}${body}</section>`;
}

function renderBenefitsDetail() {
  const member = state.data.member;
  const progress = Math.round(member.growth / member.nextLevelGrowth * 100);
  return profileDetailPage("MEMBER PRIVILEGES", "铂金会员权益", "当前可用权益与升级进度", `
    <div class="membership-progress-card"><small>${member.level}</small><strong>${member.growth} / ${member.nextLevelGrowth}</strong><div class="progress-track"><i style="width:${progress}%"></i></div><p>再获得 ${member.nextLevelGrowth - member.growth} 成长值即可升级为${member.nextLevel}</p></div>
    <div class="detail-section-title"><strong>当前权益</strong><span>${state.data.benefits.length}项</span></div>
    <div class="benefit-detail-list">${state.data.benefits.map(item => `<article class="benefit-detail-item"><i>${item.icon}</i><div><strong>${item.title}<em>${item.value}</em></strong><p>${item.description}</p><span>${item.status}</span></div></article>`).join("")}</div>
    <div class="detail-note">权益以预订时展示的实时规则为准，与 CRM 会员中心保持同步。</div>`);
}

function renderPointsDetail() {
  const member = state.data.member;
  return profileDetailPage("POINTS ACCOUNT", "我的积分", "积分获取、使用与过期记录", `
    <div class="asset-summary-card"><small>可用积分</small><strong>${member.points.toLocaleString()}</strong><div><span>将过期</span><b>${member.expiringPoints}积分 · ${member.expiringDate}</b></div></div>
    <div class="detail-section-title"><strong>积分明细</strong><button data-action="point-rules">积分规则 ›</button></div>
    <div class="record-list">${state.data.pointRecords.map(record => `<article><div><strong>${record.title}</strong><small>${record.date}</small></div><b class="${record.type}">${record.change}</b></article>`).join("")}</div>`);
}

function renderCouponsDetail() {
  return profileDetailPage("MY COUPONS", "优惠券", `${state.data.coupons.length}张可用优惠券，下单时自动匹配`, `
    <div class="coupon-tabs"><button class="active">可使用 ${state.data.coupons.length}</button><button>已使用 1</button><button>已过期 0</button></div>
    <div class="coupon-list">${state.data.coupons.map(coupon => `<article class="coupon-card"><div class="coupon-value"><strong>${coupon.unit === "¥" ? coupon.unit : ""}${coupon.value}</strong><small>${coupon.unit === "¥" ? "优惠金" : coupon.unit}</small></div><div class="coupon-info"><strong>${coupon.title}</strong><p>${coupon.condition}</p><small>有效至 ${coupon.expiry}</small></div><button data-action="use-coupon">去使用</button></article>`).join("")}</div>`);
}

function renderInvoicesDetail() {
  return profileDetailPage("INVOICE CENTER", "发票中心", "管理抬头并查看电子发票", `
    <div class="detail-section-title"><strong>常用抬头</strong><button data-action="add-invoice">+新增抬头</button></div>
    <div class="invoice-title-list">${state.data.invoiceTitles.map(item => `<article><div><strong>${item.name}${item.isDefault ? "<em>默认</em>" : ""}</strong><p>${item.type} · ${item.taxNo}</p><small>电子发票接收：${item.email}</small></div><button data-action="edit-invoice">编辑</button></article>`).join("")}</div>
    <div class="detail-section-title"><strong>开票记录</strong><span>${state.data.invoiceRecords.length}条</span></div>
    <div class="record-list">${state.data.invoiceRecords.map(record => `<article><div><strong>${record.title}</strong><small>${record.date} · ${record.order}</small></div><div class="invoice-record-end"><b>¥${record.amount}</b><span>${record.status}</span></div></article>`).join("")}</div>`);
}

function renderPersonalDetail() {
  const p = state.data.guestProfile;
  return profileDetailPage("GUEST PROFILE", "常用信息", "下单与住店服务时可快速带入", `
    <div class="profile-info-card"><div class="profile-info-head"><span class="mini-avatar">林</span><div><strong>${p.guestName} · ${p.gender}</strong><small>默认住客</small></div><button data-action="edit-personal">编辑</button></div>
      <div class="info-line"><span>手机号</span><strong>${p.phone}</strong></div><div class="info-line"><span>电子邮箱</span><strong>${p.email}</strong></div></div>
    <div class="detail-section-title"><strong>住店偏好</strong><span>已授权保存</span></div>
    <div class="preference-grid"><article><small>床型偏好</small><strong>${p.preferredBed}</strong></article><article><small>房间偏好</small><strong>${p.preferredRoom}</strong></article><article><small>餐饮偏好</small><strong>${p.dietary}</strong></article><article><small>到店时间</small><strong>${p.arrival}</strong></article></div>
    <div class="detail-note">当住店偏好与实时房态或酒店规则冲突时，以订单确认页为准。</div>`);
}

function renderPrivacyDetail() {
  return profileDetailPage("PRIVACY & PERMISSIONS", "授权与隐私", "服务通知与营销授权分开管理", `
    <div class="authorization-list">${state.data.authorizations.map(auth => `<article><div><strong>${auth.title}${auth.locked ? "<em>必要</em>" : ""}</strong><p>${auth.description}</p></div><button class="switch ${auth.enabled ? "on" : ""} ${auth.locked ? "locked" : ""}" data-toggle-auth="${auth.id}" aria-pressed="${auth.enabled}"><i></i></button></article>`).join("")}</div>
    <div class="privacy-links"><button data-action="privacy-policy">隐私政策 <span>›</span></button><button data-action="user-agreement">用户服务协议 <span>›</span></button><button data-action="data-request">个人信息查询与更正 <span>›</span></button><button class="danger-link" data-action="account-cancel">账号注销 <span>›</span></button></div>
    <div class="detail-note">订单、支付和工单等数据将按法律义务与酒店数据保存策略处理。</div>`);
}

function renderHelpDetail() {
  return profileDetailPage("HELP CENTER", "帮助与反馈", "常见问题与酒店服务联系方式", `
    <div class="contact-card"><div><small>24小时在线服务</small><strong>致美管家</strong><p>当前 AI 在线，可随时转接人工客服</p></div><button data-action="concierge">立即咨询</button></div>
    <div class="contact-line"><span><i>☎</i><span><strong>酒店服务电话</strong><small>${state.data.hotel.phone}</small></span></span><button data-action="call-hotel">拨打</button></div>
    <div class="detail-section-title"><strong>常见问题</strong><span>${state.data.faqs.length}项</span></div>
    <div class="faq-list">${state.data.faqs.map(item => `<article><strong>${item.question}</strong><p>${item.answer}</p></article>`).join("")}</div>
    <button class="feedback-button" data-action="feedback">提交意见反馈</button><p class="version-line">铂菲朗·致美酒店小程序 · Demo V1.1</p>`);
}

function bindGlobalEvents() {
  bottomNav.addEventListener("click", event => {
    const button = event.target.closest("[data-view]");
    if (!button) return;
    if (button.hasAttribute("data-concierge-nav")) return openChat();
    navigate(button.dataset.view);
  });
  backButton.addEventListener("click", () => navigate(state.previousView || "home"));
  document.querySelector("#closeChat").addEventListener("click", closeChat);
  document.querySelector("#humanButton").addEventListener("click", requestHuman);
  noticeButton.addEventListener("click", showNotices);
  propertySwitcher.addEventListener("click", showPropertySelector);
  app.addEventListener("scroll", syncHeaderControls, { passive: true });
  document.querySelector("#chatForm").addEventListener("submit", event => {
    event.preventDefault();
    const input = document.querySelector("#chatInput");
    if (input.value.trim()) sendChat(input.value.trim());
    input.value = "";
  });
  modalLayer.addEventListener("click", event => { if (event.target === modalLayer) closeModal(); });
}

function bindViewEvents() {
  app.querySelectorAll("[data-view-target]").forEach(button => button.addEventListener("click", () => navigate(button.dataset.viewTarget)));
  app.querySelectorAll("[data-profile-section]").forEach(button => button.addEventListener("click", () => navigateProfileSection(button.dataset.profileSection)));
  app.querySelectorAll("[data-toggle-auth]").forEach(button => button.addEventListener("click", () => toggleAuthorization(button.dataset.toggleAuth)));
  app.querySelectorAll("[data-book-room]").forEach(button => button.addEventListener("click", () => showRoomConfirm(button.dataset.bookRoom)));
  app.querySelectorAll("[data-room-filter]").forEach(button => button.addEventListener("click", () => applyRoomFilter(button.dataset.roomFilter)));
  app.querySelectorAll("[data-menu-category]").forEach(button => button.addEventListener("click", () => applyMenuCategory(button.dataset.menuCategory)));
  app.querySelectorAll("[data-room-detail]").forEach(card => {
    card.addEventListener("click", event => { if (!event.target.closest("button")) showRoomDetail(card.dataset.roomDetail); });
    card.addEventListener("keydown", event => { if (event.key === "Enter" || event.key === " ") showRoomDetail(card.dataset.roomDetail); });
  });
  app.querySelectorAll("[data-add-item]").forEach(button => button.addEventListener("click", () => addToCart(button.dataset.addItem)));
  app.querySelectorAll("[data-service]").forEach(button => button.addEventListener("click", () => showServiceForm(button.dataset.service)));
  app.querySelectorAll('input[name="keycard"]').forEach(input => input.addEventListener("change", () => { state.keycardOption = input.value; render(); }));
  app.querySelectorAll("[data-confirm-checkout]").forEach(button => button.addEventListener("click", showCheckoutConfirm));
  app.querySelectorAll("[data-chat-order]").forEach(button => button.addEventListener("click", () => openChat(`正在咨询订单 ${button.dataset.chatOrder}`)));
  app.querySelectorAll("[data-order-detail]").forEach(button => button.addEventListener("click", () => showOrderDetail(button.dataset.orderDetail)));
  app.querySelectorAll("[data-action]").forEach(button => button.addEventListener("click", () => handleAction(button.dataset.action)));
  app.querySelectorAll("[data-order-filter]").forEach(button => button.addEventListener("click", () => applyOrderFilter(button.dataset.orderFilter)));
}

function applyRoomFilter(filter) {
  state.bookingFilter = filter;
  render();
}

function applyMenuCategory(category) {
  state.menuCategory = category;
  render();
}

function applyOrderFilter(type) {
  state.orderFilter = type;
  render();
}

function navigate(view) {
  if (view === state.view) return;
  state.previousView = state.view;
  state.view = view;
  render();
}

function navigateProfileSection(section) {
  if (state.view !== "profileDetail") state.previousView = state.view;
  state.profileSection = section;
  state.view = "profileDetail";
  render();
}

function toggleAuthorization(id) {
  const authorization = state.data.authorizations.find(item => item.id === id);
  if (!authorization) return;
  if (authorization.locked) return showToast("必要服务通知不可关闭");
  authorization.enabled = !authorization.enabled;
  render();
  showToast(`${authorization.title}已${authorization.enabled ? "开启" : "关闭"}`);
}

function handleAction(action) {
  if (action === "concierge") return openChat();
  if (action === "repair") return showServiceForm("repair");
  if (action === "delivery") return showServiceForm("delivery");
  if (action === "checkout") return showFoodCheckout();
  if (action === "invoice") return navigateProfileSection("invoices");
  if (action === "use-coupon") return navigate("booking");
  if (action === "point-rules") return showInformationModal("积分规则", "每满1元有效房费可获1积分；积分在订单完成并结清后发放，退款时按规则退回或扣减。");
  if (["add-invoice", "edit-invoice"].includes(action)) return showInvoiceForm(action === "add-invoice");
  if (action === "edit-personal") return showPersonalForm();
  if (["privacy-policy", "user-agreement", "data-request", "account-cancel"].includes(action)) return showPrivacyInformation(action);
  if (action === "call-hotel") return showInformationModal("酒店服务电话", `${state.data.hotel.phone}<br><br>正式上线时将调起微信电话确认。`);
  if (action === "feedback") return showFeedbackForm();
  if (action === "guests") return showGuestSelector();
  if (action === "date") return showToast("演示版暂使用默认入住日期");
  showToast("功能已预留，正式版将接入真实业务数据");
}

function showInformationModal(title, content) {
  showModal(`<div class="modal-handle"></div><h3>${title}</h3><div class="modal-rich-text">${content}</div><button class="primary-button" data-close-modal>我知道了</button>`);
  modalCard.querySelector("[data-close-modal]").onclick = closeModal;
}

function showGuestSelector() {
  const draft = { ...state.roomSearch };
  const renderSelector = () => {
    modalCard.innerHTML = `<div class="modal-handle"></div><h3>选择房间和入住人数</h3><p>每间客房需至少有1位成人，房型将按人数适配度排序。</p>
      <div class="guest-selector">
        ${guestStepper("rooms", "房间", "每间至少1位成人", draft.rooms, 1, 4)}
        ${guestStepper("adults", "成人", "18岁及以上", draft.adults, 1, 8)}
        ${guestStepper("children", "儿童", "0–17岁", draft.children, 0, 6)}
      </div>
      <div class="guest-selection-summary"><span>本次入住</span><strong>${guestSummary(draft)}</strong></div>
      <div class="modal-actions"><button data-close-modal>取消</button><button class="confirm" data-save-guests>确认入住信息</button></div>`;
    modalCard.querySelector("[data-close-modal]").onclick = closeModal;
    modalCard.querySelectorAll("[data-guest-step]").forEach(button => button.onclick = () => {
      const key = button.dataset.guestStep;
      const delta = Number(button.dataset.delta);
      const limits = { rooms: [1, 4], adults: [1, 8], children: [0, 6] };
      draft[key] = Math.min(limits[key][1], Math.max(limits[key][0], draft[key] + delta));
      if (key === "rooms" && draft.rooms > draft.adults) draft.adults = draft.rooms;
      if (key === "adults" && draft.adults < draft.rooms) draft.rooms = draft.adults;
      renderSelector();
    });
    modalCard.querySelector("[data-save-guests]").onclick = () => {
      state.roomSearch = draft;
      closeModal();
      render();
      showToast("入住信息已更新，房型将按适配度排序");
    };
  };
  showModal("");
  renderSelector();
}

function guestStepper(key, label, note, value, min, max) {
  return `<div class="guest-stepper"><span><strong>${label}</strong><small>${note}</small></span><div><button data-guest-step="${key}" data-delta="-1" ${value <= min ? "disabled" : ""} aria-label="减少${label}">−</button><b>${value}</b><button data-guest-step="${key}" data-delta="1" ${value >= max ? "disabled" : ""} aria-label="增加${label}">＋</button></div></div>`;
}

function showInvoiceForm(isNew) {
  const invoice = isNew ? { name: "", type: "企业", taxNo: "", email: "" } : state.data.invoiceTitles[0];
  showModal(`<div class="modal-handle"></div><h3>${isNew ? "新增" : "编辑"}发票抬头</h3><p>开票信息将加密保存，仅用于用户主动发起的开票申请。</p><div class="form-row"><label>抬头类型</label><select><option ${invoice.type === "企业" ? "selected" : ""}>企业</option><option ${invoice.type === "个人" ? "selected" : ""}>个人</option></select></div><div class="form-row"><label>发票抬头</label><input value="${invoice.name}" placeholder="请输入发票抬头" /></div><div class="form-row"><label>纳税人识别号</label><input value="${invoice.taxNo}" placeholder="企业抬头必填" /></div><div class="form-row"><label>接收邮箱</label><input value="${invoice.email}" placeholder="用于接收电子发票" /></div><div class="modal-actions"><button data-close-modal>取消</button><button class="confirm" data-save-form>保存抬头</button></div>`);
  modalCard.querySelector("[data-close-modal]").onclick = closeModal;
  modalCard.querySelector("[data-save-form]").onclick = () => { closeModal(); showToast("发票抬头已保存"); };
}

function showPersonalForm() {
  const p = state.data.guestProfile;
  showModal(`<div class="modal-handle"></div><h3>编辑常用住客</h3><p>关键身份信息在下单时仍需按实际入住人确认。</p><div class="form-row"><label>住客姓名</label><input value="${p.guestName}" /></div><div class="form-row"><label>联系手机</label><input value="${p.phone}" /></div><div class="form-row"><label>电子邮箱</label><input value="${p.email}" /></div><div class="form-row"><label>房间偏好</label><input value="${p.preferredRoom}" /></div><div class="form-row"><label>餐饮忌口或过敏信息</label><textarea>${p.dietary}</textarea></div><div class="modal-actions"><button data-close-modal>取消</button><button class="confirm" data-save-form>保存信息</button></div>`);
  modalCard.querySelector("[data-close-modal]").onclick = closeModal;
  modalCard.querySelector("[data-save-form]").onclick = () => { closeModal(); showToast("常用住客信息已保存"); };
}

function showPrivacyInformation(action) {
  const details = {
    "privacy-policy": ["隐私政策", "我们仅在订房、支付、住店服务和会员权益所必需的范围内处理个人信息，并采取加密、脱敏和最小权限管理。"],
    "user-agreement": ["用户服务协议", "使用小程序表示您同意按展示的房价、取消、支付和会员规则使用相关服务。所有交易以业务系统最终状态为准。"],
    "data-request": ["个人信息申请", "您可申请查询、复制或更正个人信息。涉及订单与支付记录时，需完成必要的身份验证。"],
    "account-cancel": ["账号注销", "注销前需结清进行中订单与服务，未使用权益和积分将按会员规则处理。Demo 不会实际注销账号。"]
  };
  showInformationModal(details[action][0], details[action][1]);
}

function showFeedbackForm() {
  showModal(`<div class="modal-handle"></div><h3>意见反馈</h3><p>您的意见将由酒店服务团队跟进，紧急问题请直接联系前台。</p><div class="form-row"><label>反馈类型</label><select><option>功能建议</option><option>住店服务</option><option>订单与支付</option><option>会员权益</option><option>其他</option></select></div><div class="form-row"><label>具体描述</label><textarea placeholder="请输入您的建议或遇到的问题"></textarea></div><div class="form-row"><label>联系方式</label><input value="${state.data.member.phone}" /></div><div class="modal-actions"><button data-close-modal>取消</button><button class="confirm" data-submit-feedback>提交反馈</button></div>`);
  modalCard.querySelector("[data-close-modal]").onclick = closeModal;
  modalCard.querySelector("[data-submit-feedback]").onclick = () => { closeModal(); showToast("反馈已提交，感谢您的建议"); };
}

function showRoomDetail(roomId) {
  const room = state.data.rooms.find(item => item.id === roomId);
  if (!room) return;
  const fit = roomFit(room, state.roomSearch);
  showModal(`<div class="room-detail-sheet">
    <div class="room-detail-photo"><img src="${room.image}" alt="${room.name}客房实景"><span>${room.tag}</span><em>仅剩 ${room.inventory} 间</em></div>
    <div class="room-detail-heading"><div><small>ROOM DETAILS</small><h3>${room.name}</h3></div><button data-close-modal aria-label="关闭">×</button></div>
    <p class="room-detail-description">${room.description}</p>
    <div class="room-detail-facts"><span><small>面积与楼层</small><strong>${room.area}</strong></span><span><small>床型</small><strong>${room.bed}</strong></span><span><small>早餐</small><strong>${room.breakfast}</strong></span><span><small>入住人数</small><strong>最多${room.maxAdults}成人${room.maxChildren ? `${room.maxChildren}儿童` : ""}</strong></span></div>
    <div class="detail-section-title"><strong>客房设施</strong></div>
    <div class="room-amenities">${room.amenities.map(item => `<span>✓ ${item}</span>`).join("")}</div>
    <div class="room-policy"><strong>${room.cancellable ? "限时免费取消" : "预订后不可取消"}</strong><p>${room.cancelPolicy}</p></div>
    <div class="room-detail-action"><div><small>${state.data.member.level}价</small><strong>¥${room.memberPrice}</strong><span>/晚</span></div><button data-detail-book="${room.id}" ${fit.suitable ? "" : "disabled"}>${fit.suitable ? "选择此房型" : "当前入住信息不适用"}</button></div>
  </div>`);
  modalCard.querySelector("[data-close-modal]").onclick = closeModal;
  modalCard.querySelector("[data-detail-book]").onclick = () => showRoomConfirm(room.id);
}

function showRoomConfirm(roomId) {
  const room = state.data.rooms.find(item => item.id === roomId);
  if (!roomFit(room, state.roomSearch).suitable) return showToast("当前房型不适合本次入住人数或所需房间数");
  const total = room.memberPrice * state.roomSearch.nights * state.roomSearch.rooms;
  showModal(`<div class="modal-handle"></div><h3>确认预订信息</h3><p>库存已暂时为您保留，请确认后创建待支付订单。</p><div class="confirm-summary"><div class="confirm-line"><span>房型</span><strong>${room.name}</strong></div><div class="confirm-line"><span>日期</span><strong>${state.roomSearch.checkIn}—${state.roomSearch.checkOut}</strong></div><div class="confirm-line"><span>入住</span><strong>${guestSummary(state.roomSearch)}</strong></div><div class="confirm-line"><span>权益</span><strong>${room.breakfast}</strong></div><div class="confirm-line"><span>总价</span><strong>¥${total}</strong></div></div><div class="modal-actions"><button data-close-modal>返回修改</button><button class="confirm" data-confirm-booking="${room.id}">确认并去支付</button></div>`);
  modalCard.querySelector("[data-close-modal]").onclick = closeModal;
  modalCard.querySelector("[data-confirm-booking]").onclick = () => createBooking(room);
}

function createBooking(room) {
  const id = `BKG${Date.now().toString().slice(-10)}`;
  state.data.orders.unshift({ id, type: "booking", title: `${room.name} · ${state.roomSearch.rooms}间`, meta: `${state.roomSearch.checkIn} — ${state.roomSearch.checkOut} · ${state.roomSearch.nights}晚 · ${state.roomSearch.adults + state.roomSearch.children}位宾客`, status: "待支付", amount: room.memberPrice * state.roomSearch.nights * state.roomSearch.rooms });
  closeModal();
  showToast("待支付订单已创建，即将唤起微信支付");
  setTimeout(() => navigate("orders"), 650);
}

function addToCart(id) {
  state.cart[id] = (state.cart[id] || 0) + 1;
  render();
  showToast("已加入购物车");
}

function showFoodCheckout() {
  const selected = state.data.menu.filter(item => state.cart[item.id]).map(item => `${item.name} × ${state.cart[item.id]}`);
  const total = state.data.menu.reduce((sum, item) => sum + (state.cart[item.id] || 0) * item.price, 0);
  showModal(`<div class="modal-handle"></div><h3>确认并支付餐饮订单</h3><p>请核对餐品、过敏原与忌口；完成支付后订单才会提交餐厅。</p><div class="form-row"><label>送达房间</label><input data-food-room inputmode="numeric" maxlength="4" autocomplete="off" placeholder="请输入房间号" /></div><div class="confirm-summary"><div class="confirm-line"><span>餐品</span><strong>${selected.join("、")}</strong></div><div class="confirm-line"><span>预计送达</span><strong>35–45 分钟</strong></div><div class="confirm-line"><span>付款方式</span><strong>微信支付</strong></div><div class="confirm-line"><span>应付</span><strong>¥${total}</strong></div></div><div class="form-row"><label>忌口或备注</label><input data-food-note placeholder="例：不放葱，对花生过敏" /></div><div class="modal-actions"><button data-close-modal>返回修改</button><button class="confirm" data-confirm-food>确认并支付 ¥${total}</button></div>`);
  modalCard.querySelector("[data-close-modal]").onclick = closeModal;
  modalCard.querySelector("[data-confirm-food]").onclick = () => {
    const button = modalCard.querySelector("[data-confirm-food]");
    const roomInput = modalCard.querySelector("[data-food-room]");
    const room = roomInput.value.trim();
    if (!/^\d{3,4}$/.test(room)) {
      showToast("请输入正确的房间号");
      roomInput.focus();
      return;
    }
    const note = modalCard.querySelector("[data-food-note]").value.trim();
    button.disabled = true;
    button.textContent = "正在调起微信支付…";
    setTimeout(() => {
      state.data.orders.unshift({ id: `FD${Date.now().toString().slice(-10)}`, type: "food", title: selected.join("、"), meta: `${room} 房 · 微信支付 ¥${total} · 预计35–45分钟送达`, status: "已支付 · 餐厅确认中", amount: total, requestContent: note });
      state.cart = {};
      closeModal();
      showToast(`支付成功，餐品将送至 ${room} 房`);
      setTimeout(() => navigate("orders"), 600);
    }, 900);
  };
}

function showCheckoutConfirm() {
  const keycardText = state.keycardOption === "return" ? "归还至前台或回收箱" : "不归还，直接离店";
  showModal(`<div class="modal-handle"></div><h3>最后确认退房信息</h3><p>本次操作将向 PMS 提交退房请求，请确认关键信息。</p><div class="confirm-summary"><div class="confirm-line"><span>退房酒店</span><strong>铂菲朗·致美酒店</strong></div><div class="confirm-line"><span>房间</span><strong>1608房</strong></div><div class="confirm-line"><span>待支付账单</span><strong>¥0（已结清）</strong></div><div class="confirm-line"><span>房卡处理</span><strong>${keycardText}</strong></div></div><div class="modal-actions"><button data-close-modal>返回检查</button><button class="confirm" data-execute-checkout>确认提交退房</button></div>`);
  modalCard.querySelector("[data-close-modal]").onclick = closeModal;
  modalCard.querySelector("[data-execute-checkout]").onclick = completeCheckout;
}

function completeCheckout() {
  const button = modalCard.querySelector("[data-execute-checkout]");
  button.disabled = true;
  button.textContent = "正在等待 PMS 确认…";
  setTimeout(() => {
    state.checkoutCompleted = true;
    if (!state.data.orders.some(order => order.type === "checkout")) {
      state.data.orders.unshift({ id: `CO${Date.now().toString().slice(-10)}`, type: "checkout", title: "1608房 · 无感退房", meta: "账单已结清 · 已创建客房清扫任务", status: "退房成功", amount: 0 });
    }
    closeModal();
    render();
    showToast("退房成功，您可以直接离店");
  }, 900);
}

function showServiceForm(serviceId) {
  const service = state.data.services.find(item => item.id === serviceId) || state.data.services[5];
  showModal(`<div class="modal-handle"></div><h3>${service.name}</h3><p>已安全带入您的住店信息，提交前请再次确认。</p><div class="form-row"><label>房间</label><input value="1608" readonly /></div><div class="form-row"><label>需求描述</label><textarea data-service-request placeholder="请描述具体情况，例如：空调不制冷并有异响"></textarea></div><div class="form-row"><label>方便服务时间</label><select data-service-time><option>现在可以</option><option>30分钟后</option><option>1小时后</option><option>暂不方便上门</option></select></div><div class="modal-actions"><button data-close-modal>取消</button><button class="confirm" data-confirm-service>确认提交工单</button></div>`);
  modalCard.querySelector("[data-close-modal]").onclick = closeModal;
  modalCard.querySelector("[data-confirm-service]").onclick = () => {
    const id = `SV${Date.now().toString().slice(-10)}`;
    const requestContent = modalCard.querySelector("[data-service-request]").value.trim();
    const serviceTime = modalCard.querySelector("[data-service-time]").value;
    state.data.orders.unshift({ id, type: "service", title: service.name, meta: "房间 1608 · 预计15分钟响应", status: "已受理", amount: 0, requestContent, serviceTime });
    closeModal(); showToast(`工单 ${id} 已创建`); setTimeout(() => navigate("orders"), 600);
  };
}

function showOrderDetail(id) {
  const order = state.data.orders.find(item => item.id === id);
  showModal(`<div class="modal-handle"></div><h3>${order.title}</h3><p>订单号 ${order.id}</p><div class="confirm-summary"><div class="confirm-line"><span>当前状态</span><strong>${order.status}</strong></div><div class="confirm-line"><span>订单信息</span><strong>${order.meta}</strong></div>${order.requestContent ? `<div class="confirm-line request-detail"><span>客人描述</span><strong>${escapeHtml(order.requestContent)}</strong></div>` : ""}${order.serviceTime ? `<div class="confirm-line"><span>方便时间</span><strong>${escapeHtml(order.serviceTime)}</strong></div>` : ""}${order.amount ? `<div class="confirm-line"><span>订单金额</span><strong>¥${order.amount}</strong></div>` : ""}<div class="confirm-line"><span>服务来源</span><strong>铂菲朗·致美小程序</strong></div></div><div class="modal-actions"><button data-close-modal>关闭</button><button class="confirm" data-ask-order>咨询智能管家</button></div>`);
  modalCard.querySelector("[data-close-modal]").onclick = closeModal;
  modalCard.querySelector("[data-ask-order]").onclick = () => { closeModal(); openChat(`正在咨询订单 ${id}`); };
}

function showNotices() {
  showModal(`<div class="modal-handle"></div><h3>服务消息</h3><p>订单和酒店服务进度将在这里同步。</p>${state.data.notices.map(n => `<div class="confirm-summary"><div class="confirm-line"><strong>${n.title}</strong><span>${n.time}</span></div><p style="font-size:10px;color:var(--muted);margin:7px 0 0;line-height:1.6">${n.body}</p></div>`).join("")}<button class="primary-button" data-close-modal>我知道了</button>`);
  modalCard.querySelector("[data-close-modal]").onclick = closeModal;
}

function showPropertySelector() {
  showModal(`<div class="modal-handle"></div><h3>选择门店</h3><p>当前 Demo 为单门店演示，数据结构已预留集团化扩展。</p><div class="confirm-summary"><div class="confirm-line"><strong>铂菲朗·致美酒店</strong><span>当前门店 ✓</span></div><div class="confirm-line"><span>${state.data.hotel.address}</span></div></div><button class="primary-button" data-close-modal>确定</button>`);
  modalCard.querySelector("[data-close-modal]").onclick = closeModal;
}

function showModal(html) { modalCard.innerHTML = html; modalLayer.classList.add("open"); modalLayer.setAttribute("aria-hidden", "false"); }
function closeModal() { modalLayer.classList.remove("open"); modalLayer.setAttribute("aria-hidden", "true"); }
function showToast(message) { toast.textContent = message; toast.classList.add("show"); clearTimeout(showToast.timer); showToast.timer = setTimeout(() => toast.classList.remove("show"), 2200); }

function openChat(context = "") {
  state.chatContext = context;
  chatContext.textContent = context ? `已携带上下文：${context}` : "";
  chatContext.classList.toggle("visible", Boolean(context));
  chatPanel.classList.add("open"); chatPanel.setAttribute("aria-hidden", "false");
  renderChat(); setTimeout(() => document.querySelector("#chatInput").focus(), 350);
}
function closeChat() {
  chatPanel.classList.remove("open");
  chatPanel.setAttribute("aria-hidden", "true");
  state.chatSession += 1;
  state.chatContext = "";
  state.pendingChatService = null;
  state.messages = [
    { from: "ai", welcome: true, title: "你好", text: "我是铂菲朗酒店的AI管家，有什么问题都可以告诉我" }
  ];
  const input = document.querySelector("#chatInput");
  input.value = "";
  chatContext.textContent = "";
  chatContext.classList.remove("visible");
  renderChat();
}

function renderChat() {
  if (!state.data) return;
  const isWelcome = state.messages.length === 1 && state.messages[0].welcome;
  chatMessages.classList.toggle("welcome-state", isWelcome);
  chatMessages.innerHTML = state.messages.map(message => message.welcome
    ? `<div class="chat-welcome"><strong>${message.title}</strong><p>${message.text}</p><div class="welcome-service-grid">${state.data.services.slice(0, 6).map(service => `<button class="welcome-service-card" data-welcome-service="${service.id}"><i>${service.icon}</i><span><b>${service.name}</b><small>${service.hint}</small></span></button>`).join("")}</div></div>`
    : `<div class="message ${message.from}"><div class="bubble">${message.text}${message.extra || ""}</div><div class="time">${message.time}</div></div>`).join("");
  chatMessages.querySelectorAll("[data-welcome-service]").forEach(button => button.onclick = () => {
    const input = document.querySelector("#chatInput");
    input.value = buildServicePrompt(button.dataset.welcomeService);
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  });
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

function buildServicePrompt(serviceId) {
  const prompts = {
    clean: "需要客房清洁，房间号：____，服务时间：____。",
    repair: "需要设施报修，房间号：____，问题描述：____，方便上门时间：____。",
    delivery: "需要送物到房，房间号：____，物品及数量：____。",
    wake: "需要叫醒服务，房间号：____，叫醒时间：____。",
    luggage: "需要行李服务，房间号：____，服务时间：____，行李数量：____。",
    other: "需要其他住店服务，房间号：____，需求内容：____。"
  };
  return prompts[serviceId] || prompts.other;
}

function sendChat(text) {
  const session = state.chatSession;
  if (state.messages.length === 1 && state.messages[0].welcome) state.messages = [];
  state.messages.push({ from: "user", text: escapeHtml(text), time: timeNow() });
  renderChat();
  const waiting = { from: "ai", text: "", extra: `<div class="tool-status"><span class="loader"></span>${getToolStatus(text)}</div>`, time: timeNow() };
  state.messages.push(waiting); renderChat();
  setTimeout(() => {
    if (session !== state.chatSession) return;
    state.messages.pop(); state.messages.push(generateReply(text)); renderChat();
  }, 900);
}

function getToolStatus(text) {
  if (state.pendingChatService && /(改|修改|调整|换成|时间|明天|明早|早上|上午|下午|晚上|瓶)/.test(text)) return "正在更新服务内容…";
  if (/(空调|报修|坏|不制冷)/.test(text)) return "正在识别问题与服务优先级…";
  if (/(清洁|打扫|清理)/.test(text)) return "正在确认客房清洁时间…";
  if (/(矿泉水|饮用水|毛巾|牙刷|送物)/.test(text)) return "正在准备客房服务信息…";
  if (/(叫醒|唤醒)/.test(text)) return "正在设置叫醒时间…";
  if (/(行李|寄存)/.test(text)) return "正在安排礼宾行李服务…";
  if (/(积分|会员|优惠券)/.test(text)) return "正在验证身份并查询会员权益…";
  if (/(明晚|房态|房型|订房|大床房|双床房|还有.*房)/.test(text)) return "正在查询实时房态与会员价…";
  if (findHotelKnowledge(text)) return "正在查询酒店服务信息…";
  return "正在查询已发布的酒店信息…";
}

function findHotelKnowledge(text) {
  const normalized = text.toLowerCase();
  return (state.data.conciergeKnowledge || []).find(item => item.keywords.some(keyword => normalized.includes(keyword.toLowerCase())));
}

function extractServiceRoom(text) {
  const match = text.match(/房间号[:：]?\s*(\d{3,4})/) || text.match(/(\d{3,4})\s*号?房/);
  return match ? (match[1] || match[2]) : "";
}

function extractServiceTime(text) {
  const match = text.match(/(明天|明早|今晚|早上|上午|下午|晚上)?\s*(\d{1,2})(?:[:：点时])(?:(\d{1,2})分?)?/);
  if (!match) return "";
  let hour = Number(match[2]);
  if (/(下午|晚上|今晚)/.test(match[1] || "") && hour < 12) hour += 12;
  const minute = String(Number(match[3] || 0)).padStart(2, "0");
  const prefix = /(明天|明早)/.test(match[1] || "") || /明天|明早/.test(text) ? "明早 " : "";
  return `${prefix}${hour}:${minute}`;
}

function generateReply(text) {
  let reply = "我可以协助处理订房订餐、住店服务、入住退房、账单发票、酒店设施与交通等问题。请补充具体需求、时间或数量，我会继续为您处理。";
  let extra = "";
  if (/(人工|前台|经理)/.test(text)) return { from: "ai", text: "好的，已为您进入人工服务队列。预计等待 2 分钟，对话摘要会同步给客服，您无需重复描述。", time: timeNow() };
  const modificationReply = updatePendingChatService(text);
  if (modificationReply) {
    setTimeout(bindChatCardEvents, 0);
    return { from: "ai", text: modificationReply.text, extra: modificationReply.extra, time: timeNow() };
  }
  if (text.includes("____")) return { from: "ai", text: "请先在快捷模板中补充房间号、服务时间或具体需求，再发送给我，我会根据您填写的内容生成确认信息。", time: timeNow() };
  const knowledge = findHotelKnowledge(text);
  const requestedRoom = extractServiceRoom(text) || "1608";
  const requestedTime = extractServiceTime(text);
  if (/(空调|报修|坏|不制冷)/.test(text)) {
    state.pendingChatService = { id: "repair", room: requestedRoom, request: "空调不制冷", summary: `${requestedRoom}房 · 空调不制冷 · 高优先级` };
    reply = `抱歉影响了您的休息。我已识别为「空调不制冷」，将优先安排工程人员。请确认现在方便进入 ${requestedRoom} 房检查吗？`; extra = buildPendingServiceCard(state.pendingChatService);
  } else if (/(清洁|打扫|清理)/.test(text)) {
    state.pendingChatService = { id: "clean", room: requestedRoom, time: requestedTime || "现在", request: "常规客房清洁并补充客用品", summary: `${requestedRoom}房 · ${requestedTime || "现在"} · 常规客房清洁` };
    reply = `收到，已为您整理好 ${requestedRoom} 房的客房清洁需求，请确认服务内容后提交。`; extra = buildPendingServiceCard(state.pendingChatService);
  } else if (/(矿泉水|饮用水|毛巾|牙刷|送物)/.test(text)) {
    state.pendingChatService = { id: "delivery", room: requestedRoom, item: "矿泉水", quantity: 2, unit: "瓶", summary: `送至${requestedRoom}房 · 矿泉水 × 2瓶` };
    reply = "可以的。我已为您准备了送物确认卡，提交后预计 15 分钟内送达。"; extra = buildPendingServiceCard(state.pendingChatService);
  } else if (/(叫醒|唤醒)/.test(text)) {
    state.pendingChatService = { id: "wake", room: requestedRoom, time: requestedTime || "待填写", summary: `${requestedRoom}房 · ${requestedTime || "时间待确认"} · 电话叫醒` };
    reply = `好的，已为 ${requestedRoom} 房记录${requestedTime || "待确认时间"}的叫醒需求，请确认后提交。`; extra = buildPendingServiceCard(state.pendingChatService);
  } else if (/(行李|寄存)/.test(text)) {
    state.pendingChatService = { id: "luggage", room: requestedRoom, time: requestedTime || "时间待确认", quantity: 1, summary: `${requestedRoom}房 · ${requestedTime || "时间待确认"} · 1件行李` };
    reply = `可以的，已记录 ${requestedRoom} 房的行李服务需求，请核对时间和数量后提交。`; extra = buildPendingServiceCard(state.pendingChatService);
  } else if (/(积分|会员|优惠券)/.test(text)) {
    reply = `您当前是${state.data.member.level}，可用积分 <strong>${state.data.member.points}</strong> 分，还有 ${state.data.member.coupons} 张优惠券。本次入住可享延迟退房至 14:00。`;
  } else if (knowledge) {
    reply = knowledge.reply;
    if (knowledge.actionView) extra = `<div class="chat-card"><div class="chat-card-main"><h4>${knowledge.title}</h4><p>${knowledge.summary}</p></div><div class="chat-card-actions"><button data-chat-view="${knowledge.actionView}">${knowledge.actionLabel}</button></div></div>`;
  } else if (/(明晚|房态|房型|订房|大床房|双床房|还有.*房)/.test(text)) {
    const room = state.data.rooms[0]; reply = "已查到明晚的实时房态。结合您的铂金会员身份，这间行政大床房更合适："; extra = `<div class="chat-card"><div class="chat-card-main"><h4>${room.name}</h4><p>${room.subtitle} · ${room.breakfast}</p><span class="card-price">会员价 ¥${room.memberPrice}/晚</span></div><div class="chat-card-actions"><button data-chat-more>查看更多</button><button data-chat-book="${room.id}">选择房型</button></div></div>`;
  } else if (/(药店|发烧|不舒服)/.test(text)) {
    reply = "附近 1.2 公里有一家 24 小时药店，驾车约 5 分钟。听到您身体不适，我也很关心。如果情况紧急，请立即联系 120；需要我通知前台为您提供体温计或出行协助吗？";
  }
  setTimeout(bindChatCardEvents, 0);
  return { from: "ai", text: reply, extra, time: timeNow() };
}

function updatePendingChatService(text) {
  const pending = state.pendingChatService;
  if (!pending) return "";
  const cardMessage = [...state.messages].reverse().find(message => message.extra && message.extra.includes(`data-chat-service="${pending.id}"`));
  const numberMap = { 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 };
  const quantityMatch = text.match(/([一二两三四五六七八九十\d]+)\s*(瓶|条|套|个|床|只|件|双|支)/);
  const itemMatch = text.match(/(矿泉水|饮用水|毛巾|牙刷|拖鞋|浴袍|被子|枕头|充电器|转换插头)/);
  if (pending.id === "delivery" && (quantityMatch || itemMatch)) {
    if (quantityMatch) {
      pending.quantity = Number(quantityMatch[1]) || numberMap[quantityMatch[1]] || pending.quantity;
      pending.unit = quantityMatch[2];
    }
    if (itemMatch) pending.item = itemMatch[1];
    pending.summary = `送至${pending.room || "当前"}房 · ${pending.item} × ${pending.quantity}${pending.unit}`;
    if (cardMessage) cardMessage.extra = "";
    return { text: `好的，送物内容已修改为${pending.quantity}${pending.unit}${pending.item}，请再次确认后提交。`, extra: buildPendingServiceCard(pending) };
  }
  const timeMatch = text.match(/(明天|明早|早上|上午|下午|晚上)?\s*(\d{1,2})(?:[:：点时])(?:(\d{1,2})分?)?/);
  if (["clean", "wake", "luggage"].includes(pending.id) && timeMatch) {
    let hour = Number(timeMatch[2]);
    if (/(下午|晚上)/.test(timeMatch[1] || "") && hour < 12) hour += 12;
    const minute = String(Number(timeMatch[3] || 0)).padStart(2, "0");
    const prefix = /(明天|明早)/.test(timeMatch[1] || "") || /明天|明早/.test(text) ? "明早 " : "";
    pending.time = `${prefix}${hour}:${minute}`;
    pending.summary = pending.id === "wake" ? `${pending.room || "当前"}房 · ${pending.time} · 电话叫醒` : pending.id === "clean" ? `${pending.room || "当前"}房 · ${pending.time} · ${pending.request}` : `${pending.room || "当前"}房 · ${pending.time} · ${pending.quantity}件行李`;
    if (cardMessage) cardMessage.extra = "";
    const serviceLabel = pending.id === "wake" ? "叫醒时间" : pending.id === "clean" ? "清洁时间" : "行李服务时间";
    return { text: `好的，${serviceLabel}已修改为${pending.time}，请根据新内容再次确认。`, extra: buildPendingServiceCard(pending) };
  }
  const luggageQuantityMatch = text.match(/([一二两三四五六七八九十\d]+)\s*(?:件|个|只)(?:行李)?/);
  if (pending.id === "luggage" && luggageQuantityMatch) {
    pending.quantity = Number(luggageQuantityMatch[1]) || numberMap[luggageQuantityMatch[1]] || pending.quantity;
    pending.summary = `${pending.room || "当前"}房 · ${pending.time} · ${pending.quantity}件行李`;
    if (cardMessage) cardMessage.extra = "";
    return { text: `好的，行李数量已修改为${pending.quantity}件，请根据新内容再次确认。`, extra: buildPendingServiceCard(pending) };
  }
  const contentMatch = text.match(/(?:改为|修改为|换成|调整为|只需要|需求改成)\s*(.+)/);
  if (pending.id === "repair" && (contentMatch || /(电视|灯|马桶|淋浴|门锁|网络).*(坏|无法|打不开|不工作)/.test(text))) {
    pending.request = (contentMatch ? contentMatch[1] : text).replace(/[。！!]+$/, "");
    pending.summary = `${pending.room || "当前"}房 · ${pending.request} · 高优先级`;
    if (cardMessage) cardMessage.extra = "";
    return { text: `好的，报修内容已修改为“${escapeHtml(pending.request)}”，请根据新内容再次确认。`, extra: buildPendingServiceCard(pending) };
  }
  if (pending.id === "clean" && (contentMatch || /(不用|不要|只清洁|重点清洁)/.test(text))) {
    pending.request = (contentMatch ? contentMatch[1] : text).replace(/[。！!]+$/, "");
    pending.summary = `${pending.room || "当前"}房 · ${pending.time} · ${pending.request}`;
    if (cardMessage) cardMessage.extra = "";
    return { text: `好的，清洁要求已修改为“${escapeHtml(pending.request)}”，请根据新内容再次确认。`, extra: buildPendingServiceCard(pending) };
  }
  return "";
}

function buildPendingServiceCard(pending) {
  const titles = {
    clean: "客房清洁",
    repair: "设施报修确认",
    delivery: `${pending.item || "矿泉水"} × ${pending.quantity || 2}${pending.unit || "瓶"}`,
    wake: "叫醒服务",
    luggage: "行李运送"
  };
  return `<div class="chat-card"><div class="chat-card-main"><h4>${escapeHtml(titles[pending.id] || "住店服务")}</h4><p>${escapeHtml(pending.summary || "服务内容待确认")}</p></div><div class="chat-card-actions"><button data-chat-service="${pending.id}">确认提交</button></div></div>`;
}

function bindChatCardEvents() {
  chatMessages.querySelectorAll("[data-chat-book]").forEach(button => button.onclick = () => { closeChat(); showRoomConfirm(button.dataset.chatBook); });
  chatMessages.querySelectorAll("[data-chat-service]").forEach(button => button.onclick = () => confirmChatService(button.dataset.chatService));
  chatMessages.querySelectorAll("[data-chat-more]").forEach(button => button.onclick = () => { closeChat(); navigate("booking"); });
  chatMessages.querySelectorAll("[data-chat-view]").forEach(button => button.onclick = () => { closeChat(); navigate(button.dataset.chatView); });
}

function confirmChatService(serviceId) {
  const service = state.data.services.find(item => item.id === serviceId) || state.data.services[5];
  const pending = state.pendingChatService && state.pendingChatService.id === serviceId ? state.pendingChatService : null;
  const confirmations = {
    clean: `好的，${pending?.room || "当前"}房${pending?.time || "现在"}的客房清洁服务已为您提交，清洁要求为“${escapeHtml(pending?.request || "常规客房清洁")}”。`,
    repair: `好的，${pending?.room || "当前"}房“${escapeHtml(pending?.request || "设施报修")}”的报修服务已为您提交，工程人员预计15分钟内响应。`,
    delivery: `好的，${pending?.quantity || 2}${pending?.unit || "瓶"}${escapeHtml(pending?.item || "矿泉水")}的送物服务已为您提交，预计15分钟内送达${pending?.room || "当前"}房。`,
    wake: `好的，${pending?.room || "当前"}房${pending?.time || "待确认时间"}的电话叫醒已为您提交。`,
    luggage: `好的，${pending?.room || "当前"}房${pending?.time || "待确认时间"}的${pending?.quantity || 1}件行李运送服务已为您提交。`,
    other: "好的，您的住店需求已为您提交，服务人员将尽快联系您。"
  };
  const sourceMessage = [...state.messages].reverse().find(message => message.extra && message.extra.includes(`data-chat-service="${serviceId}"`));
  if (sourceMessage) sourceMessage.extra = "";
  const confirmation = confirmations[serviceId] || confirmations.other;
  state.data.orders.unshift({
    id: `SV${Date.now().toString().slice(-10)}`,
    type: "service",
    title: service.name,
    meta: `房间 ${pending?.room || "待确认"} · 已提交至酒店服务中心`,
    status: "已受理",
    amount: 0,
    requestContent: confirmation
  });
  state.messages.push({ from: "user", text: "确认提交", time: timeNow() });
  state.messages.push({ from: "ai", text: confirmation, time: timeNow() });
  state.pendingChatService = null;
  renderChat();
  setTimeout(bindChatCardEvents, 0);
}

function requestHuman() { sendChat("请帮我转人工客服"); }
function syncHeaderControls() {
  const distance = Math.min(app.scrollTop, 72);
  const progress = distance / 72;
  const transform = `translate3d(0, ${-distance}px, 0)`;
  [propertySwitcher, noticeButton].forEach(control => {
    control.style.transform = transform;
    control.style.opacity = String(1 - progress);
    control.style.pointerEvents = progress > .85 ? "none" : "auto";
  });
}
function updateIosStatusTime() { iosStatusTime.textContent = new Intl.DateTimeFormat("zh-CN", { hour: "numeric", minute: "2-digit", hour12: false }).format(new Date()).replace(/^0/, ""); }
function timeNow() { return new Intl.DateTimeFormat("zh-CN", { hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date()); }
function escapeHtml(value) { return value.replace(/[&<>'"]/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[char]); }

init();
