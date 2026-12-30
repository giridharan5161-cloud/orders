(() => {
  const WORKSPACES_KEY = "food_order_workspaces_v1";
  const ACTIVE_WS_KEY = "food_order_active_ws_v1";
  const STORAGE_BASE = "food_order_notes_v3";
  const COUNTER_BASE = "food_order_counter_v3";
  const STAFF_BASE = "food_order_staff_v2";
  const MENU_BASE = "food_order_shared_menu_v3";
  const SESSION_KEY = "food_order_session_v2";
  const THEME_KEY = "food_order_theme_v3";
  const CLOUD_CFG_KEY = "food_order_cloud_cfg_v1";
  const TAX_BASE = "food_order_tax_v1";

  // Optional: Hardcode your Firebase Realtime DB URL here before web hosting so all devices auto-connect!
  const DEFAULT_CLOUD_DB_URL = "";
  const DEFAULT_WORKSPACE = { id: "the-square", name: "The Square", blankMenu: false };

  function loadWorkspaces() {
    try {
      const raw = localStorage.getItem(WORKSPACES_KEY);
      if (raw) {
        const list = JSON.parse(raw);
        if (Array.isArray(list) && list.length > 0) return list;
      }
    } catch {}
    const initial = [DEFAULT_WORKSPACE];
    localStorage.setItem(WORKSPACES_KEY, JSON.stringify(initial));
    return initial;
  }

  let workspaces = loadWorkspaces();
  let activeWorkspaceId = localStorage.getItem(ACTIVE_WS_KEY) || workspaces[0].id;
  if (!workspaces.some((w) => w.id === activeWorkspaceId)) {
    activeWorkspaceId = workspaces[0].id;
  }

  function wsKey(base) {
    // Keep legacy root keys for default 'the-square' so existing data is preserved seamlessly
    return activeWorkspaceId === "the-square" ? base : `${base}__${activeWorkspaceId}`;
  }

  function getActiveWorkspace() {
    return workspaces.find((w) => w.id === activeWorkspaceId) || workspaces[0];
  }

  function saveWorkspaces() {
    localStorage.setItem(WORKSPACES_KEY, JSON.stringify(workspaces));
    pushServerWorkspaces();
  }

  const DEFAULT_MENU = Array.isArray(window.THE_SQUARE_DEFAULT_MENU) && window.THE_SQUARE_DEFAULT_MENU.length
    ? window.THE_SQUARE_DEFAULT_MENU
    : [
        { id: "f-1", section: "Food", name: "Chicken Biryani", category: "Mains", price: "", diet: "Non-Veg", available: true, addedBy: "Default" },
        { id: "b-1", section: "Beverage", name: "Fresh Lime Soda", category: "Refreshments", price: "", diet: "", available: true, addedBy: "Default" },
      ];

  const DEFAULT_STAFF = [];

  const DEFAULT_TABLES = [
    "Table 1", "Table 2", "Table 3", "Table 4",
    "Table 5", "Table 6", "Table 7", "Table 8",
    "Parcel", "Delivery",
  ];

  const SAMPLE_ORDERS = [];

  // State
  let staffList = loadStaff();
  let menuItems = loadMenu();
  let orders = loadOrders();
  let orderCounter = loadCounter();
  let currentUser = loadSession();
  let activeScreen = "orders";
  let loginRoleTab = "Waiter";
  let composerSection = "Food";
  let activeMenuSection = "Food";
  let activeMenuCat = "All";
  let activeMenuDiet = "all";
  let draftItems = [];
  let selectedType = "Dine-In";
  let currentFilter = "active";
  let currentDeptFilter = "all";
  let currentStaffFilter = "all";
  let currentQty = 1;

  // DOM: Login
  const loginView = document.getElementById("loginView");
  const appShell = document.getElementById("appShell");
  const loginWorkspaceSelect = document.getElementById("loginWorkspaceSelect");
  const headerWorkspaceSelect = document.getElementById("headerWorkspaceSelect");
  const savedStaffSection = document.getElementById("savedStaffSection");
  const quickStaffGrid = document.getElementById("quickStaffGrid");
  const loginForm = document.getElementById("loginForm");
  const loginNameInput = document.getElementById("loginName");
  const loginRoleSelect = document.getElementById("loginRoleSelect");
  const loginPinInput = document.getElementById("loginPin");

  // DOM: Header & Nav
  const navPills = document.querySelectorAll(".nav-pill");
  const pwaInstallBtn = document.getElementById("pwaInstallBtn");
  const syncStatusPill = document.getElementById("syncStatusPill");
  const liveClock = document.getElementById("liveClock");
  const userAvatar = document.getElementById("userAvatar");
  const userNameDisplay = document.getElementById("userNameDisplay");
  const userRoleDisplay = document.getElementById("userRoleDisplay");
  const themeToggle = document.getElementById("themeToggle");
  const iconSun = document.getElementById("iconSun");
  const iconMoon = document.getElementById("iconMoon");
  const logoutBtn = document.getElementById("logoutBtn");

  // DOM: Screens
  const screenOrders = document.getElementById("screenOrders");
  const screenMenu = document.getElementById("screenMenu");
  const screenManager = document.getElementById("screenManager");

  // DOM: Composer
  const composerPanel = document.getElementById("composerPanel");
  const sheetBackdrop = document.getElementById("sheetBackdrop");
  const closeSheetBtn = document.getElementById("closeSheetBtn");
  const mobileNewBtn = document.getElementById("mobileNewBtn");

  const orderForm = document.getElementById("orderForm");
  const composerTitle = document.getElementById("composerTitle");
  const editingOrderId = document.getElementById("editingOrderId");
  const cancelEditBtn = document.getElementById("cancelEditBtn");
  const saveOrderLabel = document.getElementById("saveOrderLabel");
  const resetFormBtn = document.getElementById("resetFormBtn");

  const typeCards = document.querySelectorAll(".type-card");
  const orderRefInput = document.getElementById("orderRef");
  const orderStaffSelect = document.getElementById("orderStaffSelect");
  const quickChips = document.querySelectorAll(".chip");
  const itemNameInput = document.getElementById("itemNameInput");
  const qtyMinus = document.getElementById("qtyMinus");
  const qtyPlus = document.getElementById("qtyPlus");
  const qtyValue = document.getElementById("qtyValue");
  const addItemBtn = document.getElementById("addItemBtn");
  const draftItemsList = document.getElementById("draftItemsList");
  const orderNoteInput = document.getElementById("orderNote");
  const openMenuScreenLink = document.getElementById("openMenuScreenLink");
  const composerSectionBtns = document.querySelectorAll(".section-switch-btn");
  const missingMenuPrompt = document.getElementById("missingMenuPrompt");
  const missingMenuText = document.getElementById("missingMenuText");
  const quickSaveToMenuBtn = document.getElementById("quickSaveToMenuBtn");
  const composerMenuChips = document.getElementById("composerMenuChips");

  // DOM: Shared Menu Screen (My DigiMenu Style)
  const toggleAddMenuBtn = document.getElementById("toggleAddMenuBtn");
  const addMenuDrawer = document.getElementById("addMenuDrawer");
  const menuSectionTabs = document.querySelectorAll(".menu-sec-tab");
  const menuCountFood = document.getElementById("menuCountFood");
  const menuCountBev = document.getElementById("menuCountBev");
  const addMenuCardTitle = document.getElementById("addMenuCardTitle");
  const menuCountBadge = document.getElementById("menuCountBadge");
  const importMenuCsvInput = document.getElementById("importMenuCsvInput");
  const exportMenuCsvBtn = document.getElementById("exportMenuCsvBtn");
  const addMenuForm = document.getElementById("addMenuForm");
  const newMenuItemName = document.getElementById("newMenuItemName");
  const newMenuItemCat = document.getElementById("newMenuItemCat");
  const newMenuItemPrice = document.getElementById("newMenuItemPrice");
  const menuCategorySuggestions = document.getElementById("menuCategorySuggestions");
  const newMenuItemPhoto = document.getElementById("newMenuItemPhoto");
  const newMenuPhotoLabel = document.getElementById("newMenuPhotoLabel");
  const menuCatTabsWrap = document.getElementById("menuCatTabs");
  const dietFilterPills = document.querySelectorAll(".diet-pill");
  const menuSearchInput = document.getElementById("menuSearchInput");
  const sharedMenuGrid = document.getElementById("sharedMenuGrid");

  // DOM: Floating Cart Bar
  const floatingCartBar = document.getElementById("floatingCartBar");
  const cartBarCount = document.getElementById("cartBarCount");
  const cartBarTotal = document.getElementById("cartBarTotal");
  const cartBarOpenBtn = document.getElementById("cartBarOpenBtn");

  // DOM: Edit Menu Item Modal
  const editMenuModal = document.getElementById("editMenuModal");
  const closeEditMenuModal = document.getElementById("closeEditMenuModal");
  const cancelEditMenuBtn = document.getElementById("cancelEditMenuBtn");
  const editMenuForm = document.getElementById("editMenuForm");
  const editMenuId = document.getElementById("editMenuId");
  const editMenuPreview = document.getElementById("editMenuPreview");
  const editMenuPhotoInput = document.getElementById("editMenuPhotoInput");
  const editMenuResetPhotoBtn = document.getElementById("editMenuResetPhotoBtn");
  const editAutoPhotoGallery = document.getElementById("editAutoPhotoGallery");
  const editMenuName = document.getElementById("editMenuName");
  const editMenuSection = document.getElementById("editMenuSection");
  const editMenuCategory = document.getElementById("editMenuCategory");
  const editMenuPrice = document.getElementById("editMenuPrice");
  const editMenuDiet = document.getElementById("editMenuDiet");
  const editMenuAvailable = document.getElementById("editMenuAvailable");
  const editMenuDesc = document.getElementById("editMenuDesc");

  let pendingEditMenuPhoto = undefined; // undefined = unchanged, null = reset to auto, string = new photo data URL

  let pendingNewMenuPhoto = null;

  // DOM: Orders Board
  const filterTabs = document.querySelectorAll(".tab-btn");
  const tabCountActive = document.getElementById("tabCountActive");
  const tabCountDone = document.getElementById("tabCountDone");
  const tabCountAll = document.getElementById("tabCountAll");
  const deptFilterSelect = document.getElementById("deptFilterSelect");
  const staffFilterSelect = document.getElementById("staffFilterSelect");
  const searchInput = document.getElementById("searchInput");
  const clearDoneBtn = document.getElementById("clearDoneBtn");
  const ordersGrid = document.getElementById("ordersGrid");
  const emptyState = document.getElementById("emptyState");
  const emptyTitle = document.getElementById("emptyTitle");
  const emptyDesc = document.getElementById("emptyDesc");

  // DOM: Manage Screen
  const addWorkspaceForm = document.getElementById("addWorkspaceForm");
  const newWorkspaceName = document.getElementById("newWorkspaceName");
  const newWorkspaceMenuMode = document.getElementById("newWorkspaceMenuMode");
  const workspaceCountBadge = document.getElementById("workspaceCountBadge");
  const workspaceListEl = document.getElementById("workspaceListEl");
  const gstSettingsForm = document.getElementById("gstSettingsForm");
  const cgstRateInput = document.getElementById("cgstRateInput");
  const sgstRateInput = document.getElementById("sgstRateInput");
  const gstSummaryBadge = document.getElementById("gstSummaryBadge");
  const gstPresetBtns = document.querySelectorAll(".gst-preset");
  const cloudSyncForm = document.getElementById("cloudSyncForm");
  const cloudDbUrlInput = document.getElementById("cloudDbUrlInput");
  const cloudRoomInput = document.getElementById("cloudRoomInput");
  const cloudDisconnectBtn = document.getElementById("cloudDisconnectBtn");
  const cloudSyncBadge = document.getElementById("cloudSyncBadge");
  const exportShiftBtn = document.getElementById("exportShiftBtn");
  const mgrClearDoneBtn = document.getElementById("mgrClearDoneBtn");
  const mgrTotalOrdersBadge = document.getElementById("mgrTotalOrdersBadge");
  const mgrBreakdownBars = document.getElementById("mgrBreakdownBars");
  const addStaffForm = document.getElementById("addStaffForm");
  const newStaffName = document.getElementById("newStaffName");
  const newStaffRole = document.getElementById("newStaffRole");
  const mgrStaffRoster = document.getElementById("mgrStaffRoster");
  const mgrLogBody = document.getElementById("mgrLogBody");

  // DOM: Stats & Toast
  const statActive = document.getElementById("statActive");
  const statItems = document.getElementById("statItems");
  const statDone = document.getElementById("statDone");
  const toastEl = document.getElementById("toast");

  let toastTimer = null;

  // ==================== STORAGE (SCOPED PER WORKSPACE) ====================
  function loadStaff() {
    try {
      const raw = localStorage.getItem(wsKey(STAFF_BASE));
      if (raw) return JSON.parse(raw);
      localStorage.setItem(wsKey(STAFF_BASE), JSON.stringify(DEFAULT_STAFF));
      return [...DEFAULT_STAFF];
    } catch {
      return [...DEFAULT_STAFF];
    }
  }

  function saveStaff() {
    localStorage.setItem(wsKey(STAFF_BASE), JSON.stringify(staffList));
    pushCloudKey("staff", staffList);
  }

  function normalizeKey(section, name) {
    return `${(section || "Food").trim().toLowerCase()}|${(name || "").replace(/\s+/g, " ").trim().toLowerCase()}`;
  }

  function dedupeMenuArray(list) {
    const seen = new Set();
    const result = [];
    let removed = 0;
    (list || []).forEach((item) => {
      if (!item || !item.name) return;
      const cleanName = item.name.replace(/\s+/g, " ").trim();
      if (!cleanName) return;
      const section = item.section === "Beverage" ? "Beverage" : "Food";
      const key = normalizeKey(section, cleanName);
      if (seen.has(key)) {
        removed += 1;
        return;
      }
      seen.add(key);
      result.push({
        ...item,
        name: cleanName,
        section,
        category: (item.category || (section === "Beverage" ? "Beverages" : "Mains")).trim(),
      });
    });
    return { items: result, removed };
  }

  function loadMenu() {
    try {
      const raw = localStorage.getItem(wsKey(MENU_BASE));
      if (raw) {
        const parsed = JSON.parse(raw);
        const { items, removed } = dedupeMenuArray(parsed);
        if (removed > 0) localStorage.setItem(wsKey(MENU_BASE), JSON.stringify(items));
        return items;
      }
      const ws = getActiveWorkspace();
      const seed = ws && ws.blankMenu ? [] : DEFAULT_MENU;
      const { items } = dedupeMenuArray(seed);
      localStorage.setItem(wsKey(MENU_BASE), JSON.stringify(items));
      return items;
    } catch {
      return [];
    }
  }

  function saveMenu() {
    const { items } = dedupeMenuArray(menuItems);
    menuItems = items;
    localStorage.setItem(wsKey(MENU_BASE), JSON.stringify(menuItems));
    pushCloudKey("menu", menuItems);
  }

  // ==================== HYBRID FOOD IMAGES (REAL AUTO PHOTOS + FALLBACK + MANUAL) ====================
  const PHOTO_PRESETS = {
    biryani: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=360&q=80",
    dosa: "https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=360&q=80",
    indianCurry: "https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=360&q=80",
    paratha: "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=360&q=80",
    eggs: "https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=360&q=80",
    bakery: "https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=360&q=80",
    fruits: "https://images.unsplash.com/photo-1519996529931-28324d5a630e?auto=format&fit=crop&w=360&q=80",
    soup: "https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=360&q=80",
    salad: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=360&q=80",
    prawns: "https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=360&q=80",
    chicken: "https://images.unsplash.com/photo-1610057099443-fde8c4d50f91?auto=format&fit=crop&w=360&q=80",
    wings: "https://images.unsplash.com/photo-1527477396000-e27163b481c2?auto=format&fit=crop&w=360&q=80",
    steak: "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=360&q=80",
    paneer: "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=360&q=80",
    fries: "https://images.unsplash.com/photo-1576107232684-1279f390859f?auto=format&fit=crop&w=360&q=80",
    sandwich: "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=360&q=80",
    burger: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=360&q=80",
    pizza: "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=360&q=80",
    pasta: "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=360&q=80",
    dessert: "https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&w=360&q=80",
    cocktail: "https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?auto=format&fit=crop&w=360&q=80",
    beer: "https://images.unsplash.com/photo-1535958636474-b021ee887b13?auto=format&fit=crop&w=360&q=80",
    whisky: "https://images.unsplash.com/photo-1527281400683-1aae777175f8?auto=format&fit=crop&w=360&q=80",
    vodkaGin: "https://images.unsplash.com/photo-1551538827-9c037cb4f32a?auto=format&fit=crop&w=360&q=80",
    redWine: "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&w=360&q=80",
    whiteWine: "https://images.unsplash.com/photo-1558001373-7b93ee48ffa0?auto=format&fit=crop&w=360&q=80",
    coffee: "https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=360&q=80",
    tea: "https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=360&q=80",
    juice: "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=360&q=80",
  };

  function getFallbackSvgImage(name, category) {
    const shortLabel = (name || category || "Dish").slice(0, 16).replace(/[<>&"]/g, "");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="220" viewBox="0 0 320 220">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#ea580c"/>
          <stop offset="100%" stop-color="#f59e0b"/>
        </linearGradient>
      </defs>
      <rect width="320" height="220" fill="url(#g)"/>
      <circle cx="275" cy="35" r="64" fill="rgba(255,255,255,0.14)"/>
      <text x="160" y="118" text-anchor="middle" font-family="sans-serif" font-size="20" font-weight="800" fill="#ffffff">${shortLabel}</text>
    </svg>`;
    return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
  }

  function getAutoFoodImage(name, category, section) {
    const n = `${name || ""} ${category || ""}`.toLowerCase();

    if (section === "Beverage" || /whisky|whiksy|scotch|bourbon|vodka|gin|rum|beer|wine|cocktail|mocktail|liquor|brandy|cognac|refreshment|beverage/.test(n)) {
      if (/red wine|shiraz|shiraj|cabernet|merlot|malbec/.test(n)) return PHOTO_PRESETS.redWine;
      if (/white wine|chardonnay|sauvignon|sparkling|champagne|prosecco/.test(n)) return PHOTO_PRESETS.whiteWine;
      if (/beer|king fisher|kingfisher|sterren|british empire|lager|ipa/.test(n)) return PHOTO_PRESETS.beer;
      if (/whisky|whiksy|chivas|glenfiddich|talisker|glenlivet|dewars|jack daniels|johnnie|ballantine|jim beam|jameson|teachers|grants|pipers|scottish|rum|brandy|cognac|old monk|bacardi|hennessy/.test(n)) return PHOTO_PRESETS.whisky;
      if (/vodka|absolut|ketel|smirnoff|eristoff|gin|monkey 47|beefeater|tanqueray|bombay/.test(n)) return PHOTO_PRESETS.vodkaGin;
      if (/coffee|cappuccino|latte|americano|espresso|mocha|chocolate/.test(n)) return PHOTO_PRESETS.coffee;
      if (/tea|chai|basil/.test(n)) return PHOTO_PRESETS.tea;
      if (/juice|water|soda|red bull|7up|pepsi|sprite|cola|lime|mocktail/.test(n)) return PHOTO_PRESETS.juice;
      return PHOTO_PRESETS.cocktail;
    }

    if (/biryani|pulao|fried rice|rice/.test(n)) return PHOTO_PRESETS.biryani;
    if (/dosa|idli|dakshin|uttapam|vada/.test(n)) return PHOTO_PRESETS.dosa;
    if (/parotta|paratha|naan|roti|kulcha|chapati|bread/.test(n)) return PHOTO_PRESETS.paratha;
    if (/pizza|margherita|pepperoni/.test(n)) return PHOTO_PRESETS.pizza;
    if (/pasta|spaghetti|penne|lasagna|risotto|noodle|pho/.test(n)) return PHOTO_PRESETS.pasta;
    if (/burger|juicy lucy/.test(n)) return PHOTO_PRESETS.burger;
    if (/sandwich|reuben|burrito|wrap|quesadilla|bao|crostini/.test(n)) return PHOTO_PRESETS.sandwich;
    if (/wing/.test(n)) return PHOTO_PRESETS.wings;
    if (/prawn|shrimp|fish|salmon|seafood|calamari|camarone/.test(n)) return PHOTO_PRESETS.prawns;
    if (/steak|beef|tenderloin|pork|lamb|mutton/.test(n)) return PHOTO_PRESETS.steak;
    if (/chicken|murgh|satay|65|tikka|kebab/.test(n)) return PHOTO_PRESETS.chicken;
    if (/paneer|tofu|pakora|kebab|spanakopita|dahi/.test(n)) return PHOTO_PRESETS.paneer;
    if (/fries|corn|spring roll|poh|chaat/.test(n)) return PHOTO_PRESETS.fries;
    if (/soup|bisque|zuppa|broth/.test(n)) return PHOTO_PRESETS.soup;
    if (/salad|caesar|ceasar|ensalada|watermelon|feta/.test(n)) return PHOTO_PRESETS.salad;
    if (/egg|omelet|toast/.test(n)) return PHOTO_PRESETS.eggs;
    if (/croissant|viennoiserie|donut|cake|brownie|ice cream|sweet|dessert|tiramisu|pudding|halwa|gulab/.test(n)) return PHOTO_PRESETS.dessert;
    if (/fruit/.test(n)) return PHOTO_PRESETS.fruits;
    if (/breakfast/.test(n)) return PHOTO_PRESETS.eggs;
    return PHOTO_PRESETS.indianCurry;
  }

  function getMenuItemImage(item) {
    return item.image ? item.image : getAutoFoodImage(item.name, item.category, item.section);
  }

  function attachImageFallback(imgEl, name, category) {
    imgEl.onerror = () => {
      imgEl.onerror = null;
      imgEl.src = getFallbackSvgImage(name, category);
    };
  }

  function compressImageFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Read failed"));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("Invalid image"));
        img.onload = () => {
          const maxDim = 360;
          let { width, height } = img;
          if (width > height && width > maxDim) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else if (height > maxDim) {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL("image/jpeg", 0.78));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function addItemToSharedMenu(name, category, section = "Food", imageData = null, price = "", desc = "", diet = "") {
    const clean = (name || "").replace(/\s+/g, " ").trim();
    if (!clean) return { item: null, duplicate: false };
    const sec = section === "Beverage" ? "Beverage" : "Food";
    const key = normalizeKey(sec, clean);

    const existing = menuItems.find((m) => normalizeKey(m.section, m.name) === key);
    if (existing) {
      existing.available = true;
      if (imageData) existing.image = imageData;
      if (price) existing.price = price;
      saveMenu();
      return { item: existing, duplicate: true };
    }
    const created = {
      id: (sec === "Beverage" ? "b-" : "f-") + Date.now() + Math.random().toString(36).slice(2, 5),
      section: sec,
      name: clean,
      category: (category || (sec === "Beverage" ? "Beverages" : "Specials")).trim(),
      price: (price || "").trim(),
      desc: (desc || "").trim(),
      diet: diet || "",
      available: true,
      image: imageData || null,
      addedBy: currentUser ? currentUser.name : "Staff",
    };
    menuItems.unshift(created);
    saveMenu();
    return { item: created, duplicate: false };
  }

  // RFC4180 CSV Parser (handles quoted fields & commas)
  function parseCsvText(text) {
    const rows = [];
    let row = [];
    let cur = "";
    let inQuotes = false;

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (inQuotes) {
        if (ch === '"' && text[i + 1] === '"') {
          cur += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          cur += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === ",") {
          row.push(cur);
          cur = "";
        } else if (ch === "\r" || ch === "\n") {
          if (ch === "\r" && text[i + 1] === "\n") i++;
          row.push(cur);
          if (row.some((cell) => cell.trim() !== "")) rows.push(row);
          row = [];
          cur = "";
        } else {
          cur += ch;
        }
      }
    }
    if (cur.length > 0 || row.length > 0) {
      row.push(cur);
      if (row.some((cell) => cell.trim() !== "")) rows.push(row);
    }
    return rows;
  }

  function importCsvIntoMenu(csvText, targetSection, fileName = "") {
    const rows = parseCsvText(csvText);
    if (rows.length < 2) return { added: 0, skipped: 0 };

    const headers = rows[0].map((h) => h.trim().toLowerCase());
    const idxCat = headers.findIndex((h) => h.includes("category name") || h === "category");
    const idxName = headers.findIndex((h) => h.includes("item name") || h === "name" || h === "dish");
    const idxDesc = headers.findIndex((h) => h.includes("item description") || h === "description");
    const idxPrice = headers.findIndex((h) => h.includes("item price") || h === "price");

    if (idxName === -1) return { added: 0, skipped: 0, error: "No 'Item Name' column found" };

    // Auto-detect section strictly from filename or Beverage category prefix
    let detectedSection = targetSection;
    const lowerFile = (fileName || "").toLowerCase();
    if (lowerFile.includes("drink") || lowerFile.includes("beverage")) {
      detectedSection = "Beverage";
    } else if (lowerFile.includes("food")) {
      detectedSection = "Food";
    } else if (idxCat !== -1) {
      const hasBevPrefix = rows.slice(1, 20).some((r) => /^beverage\s*\//i.test((r[idxCat] || "").trim()));
      if (hasBevPrefix) detectedSection = "Beverage";
    }

    let currentCat = detectedSection === "Beverage" ? "Beverages" : "Mains";
    let added = 0;
    let skipped = 0;

    for (let i = 1; i < rows.length; i++) {
      const r = rows[i];
      if (idxCat !== -1 && r[idxCat] && r[idxCat].trim()) {
        currentCat = r[idxCat]
          .replace(/^Beverage\s*\/\s*/i, "")
          .replace(/^All Day Menu\s*\/\s*/i, "All Day - ")
          .replace(/\s+/g, " ")
          .trim();
        if (currentCat.toUpperCase() === "WHIKSY") currentCat = "WHISKY";
      }
      const name = (r[idxName] || "").replace(/\s+/g, " ").trim();
      if (!name) continue;

      const desc = idxDesc !== -1 ? (r[idxDesc] || "").trim() : "";
      const price = idxPrice !== -1 ? (r[idxPrice] || "").trim() : "";
      let diet = "";
      if (detectedSection === "Food") {
        if (/\bnon[\s-]*veg\b/i.test(desc)) diet = "Non-Veg";
        else if (/\bveg\b/i.test(desc)) diet = "Veg";
      }

      const res = addItemToSharedMenu(name, currentCat, detectedSection, null, price, desc, diet);
      if (res.duplicate) skipped++;
      else if (res.item) added++;
    }

    return { added, skipped, section: detectedSection };
  }

  function exportMenuToCsv(section) {
    const list = menuItems.filter((m) => m.section === section);
    const esc = (v) => `"${String(v || "").replace(/"/g, '""')}"`;
    const header = ["Section", "Category Name", "Item Name", "Item Description", "Item Price", "Diet", "Available"];
    const lines = [
      header.join(","),
      ...list.map((m) =>
        [m.section, m.category, m.name, m.desc || "", m.price || "", m.diet || "", m.available === false ? "No" : "Yes"]
          .map(esc)
          .join(",")
      ),
    ];
    const blob = new Blob([lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `OrderNote_${section}_Menu.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`Exported ${list.length} ${section} items to CSV`);
  }

  function loadOrders() {
    try {
      const raw = localStorage.getItem(wsKey(STORAGE_BASE));
      if (raw !== null) {
        const parsed = JSON.parse(raw);
        // Strip legacy sample orders (Arun/Priya) automatically
        const cleaned = Array.isArray(parsed)
          ? parsed.filter((o) => o && !String(o.id || "").startsWith("sample-"))
          : [];
        if (cleaned.length !== (Array.isArray(parsed) ? parsed.length : 0)) {
          localStorage.setItem(wsKey(STORAGE_BASE), JSON.stringify(cleaned));
        }
        return cleaned;
      }
      localStorage.setItem(wsKey(STORAGE_BASE), JSON.stringify([]));
      localStorage.setItem(wsKey(COUNTER_BASE), "100");
      return [];
    } catch {
      return [];
    }
  }

  function saveOrders() {
    localStorage.setItem(wsKey(STORAGE_BASE), JSON.stringify(orders));
    pushCloudKey("orders", orders);
  }

  // ==================== MULTI-WORKSPACE ENGINE ====================
  function createWorkspace(name, blankMenu = false) {
    const clean = (name || "").replace(/\s+/g, " ").trim();
    if (!clean) return null;
    const slug =
      clean
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "property";
    let id = slug;
    let n = 2;
    while (workspaces.some((w) => w.id === id)) {
      id = `${slug}-${n++}`;
    }
    const ws = { id, name: clean, blankMenu: !!blankMenu };
    workspaces.push(ws);
    saveWorkspaces();
    populateWorkspaceSelectors();
    return ws;
  }

  function switchWorkspace(wsId, silent = false) {
    if (!workspaces.some((w) => w.id === wsId)) return;
    activeWorkspaceId = wsId;
    localStorage.setItem(ACTIVE_WS_KEY, wsId);

    staffList = loadStaff();
    menuItems = loadMenu();
    orders = loadOrders();
    orderCounter = loadCounter();
    taxSettings = loadTaxSettings();
    draftItems = [];
    activeMenuCat = "All";
    currentStaffFilter = "all";
    lastCloudHash = "";

    populateWorkspaceSelectors();
    populateStaffDropdowns();
    renderQuickStaffGrid();
    updateTaxUI();
    resetComposer();
    renderAll();

    if (serverSyncEnabled) {
      pullFromServer(true);
    } else if (cloudConfig && cloudConfig.url) {
      cloudConfig.room = activeWorkspaceId;
      saveCloudConfig(cloudConfig);
      startCloudSync(true);
    }

    if (!silent) {
      showToast(`Switched to ${getActiveWorkspace().name}`);
    }
  }

  function populateWorkspaceSelectors() {
    [loginWorkspaceSelect, headerWorkspaceSelect].forEach((sel) => {
      if (!sel) return;
      sel.innerHTML = "";
      workspaces.forEach((ws) => {
        const opt = document.createElement("option");
        opt.value = ws.id;
        opt.textContent = `🏢 ${ws.name}`;
        sel.appendChild(opt);
      });
      sel.value = activeWorkspaceId;
    });
  }

  function renderWorkspacesCard() {
    if (!workspaceListEl) return;
    workspaceCountBadge.textContent = `${workspaces.length} Propert${workspaces.length === 1 ? "y" : "ies"}`;
    workspaceListEl.innerHTML = "";

    workspaces.forEach((ws) => {
      const isActive = ws.id === activeWorkspaceId;
      const li = document.createElement("li");
      li.className = "roster-item";

      const left = document.createElement("div");
      left.innerHTML = `<strong></strong>${isActive ? `<span class="ws-active-pill">Active</span>` : ""}`;
      left.querySelector("strong").textContent = `🏢 ${ws.name}`;

      const right = document.createElement("div");
      right.style.display = "flex";
      right.style.gap = "6px";

      if (!isActive) {
        const swBtn = document.createElement("button");
        swBtn.type = "button";
        swBtn.className = "btn-ghost btn-sm";
        swBtn.textContent = "Switch";
        swBtn.addEventListener("click", () => switchWorkspace(ws.id));
        right.appendChild(swBtn);
      }

      const renBtn = document.createElement("button");
      renBtn.type = "button";
      renBtn.className = "btn-ghost btn-sm";
      renBtn.textContent = "Rename";
      renBtn.addEventListener("click", () => {
        const next = window.prompt("Rename property / workspace:", ws.name);
        if (!next || !next.trim()) return;
        ws.name = next.trim();
        saveWorkspaces();
        populateWorkspaceSelectors();
        renderWorkspacesCard();
        showToast(`Renamed to ${ws.name}`);
      });
      right.appendChild(renBtn);

      if (workspaces.length > 1) {
        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "draft-remove";
        delBtn.title = "Delete property";
        delBtn.textContent = "✕";
        delBtn.addEventListener("click", () => {
          if (!window.confirm(`Delete property "${ws.name}"?`)) return;
          workspaces = workspaces.filter((w) => w.id !== ws.id);
          saveWorkspaces();
          if (ws.id === activeWorkspaceId) {
            switchWorkspace(workspaces[0].id, true);
          } else {
            populateWorkspaceSelectors();
            renderWorkspacesCard();
          }
          showToast(`Deleted ${ws.name}`);
        });
        right.appendChild(delBtn);
      }

      li.append(left, right);
      workspaceListEl.appendChild(li);
    });
  }

  // ==================== LINUX SERVER REAL-TIME SYNC (SSE + REST) & CLOUD SYNC ====================
  let serverSyncEnabled = false;
  let sseSource = null;
  let cloudConfig = loadCloudConfig();
  let cloudPollTimer = null;
  let lastCloudHash = "";
  let deferredInstallPrompt = null;

  async function pushServerWorkspaces() {
    if (!serverSyncEnabled) return;
    try {
      await fetch("/api/workspaces", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(workspaces),
      });
    } catch {}
  }

  async function pullFromServer(silent = true) {
    if (!serverSyncEnabled) return;
    try {
      const room = encodeURIComponent(activeWorkspaceId || "the-square");
      const res = await fetch(`/api/state/${room}`, { cache: "no-store" });
      if (!res.ok) return;
      const payload = await res.json();

      if (Array.isArray(payload.workspaces) && payload.workspaces.length > 0) {
        workspaces = payload.workspaces;
        localStorage.setItem(WORKSPACES_KEY, JSON.stringify(workspaces));
        populateWorkspaceSelectors();
      } else if (workspaces.length > 0) {
        pushServerWorkspaces();
      }

      const data = payload.data;
      if (!data) {
        // Initialize this workspace room on server
        await pushCloudKey("orders", orders);
        await pushCloudKey("menu", menuItems);
        await pushCloudKey("staff", staffList);
        await pushCloudKey("tax", taxSettings);
        return;
      }

      const hash = JSON.stringify(data);
      if (hash === lastCloudHash) return;
      lastCloudHash = hash;

      if (Array.isArray(data.orders)) {
        orders = data.orders;
        localStorage.setItem(wsKey(STORAGE_BASE), JSON.stringify(orders));
      }
      if (Array.isArray(data.menu) && data.menu.length > 0) {
        const { items } = dedupeMenuArray(data.menu);
        menuItems = items;
        localStorage.setItem(wsKey(MENU_BASE), JSON.stringify(menuItems));
      }
      if (Array.isArray(data.staff)) {
        staffList = data.staff;
        localStorage.setItem(wsKey(STAFF_BASE), JSON.stringify(staffList));
        populateStaffDropdowns();
        renderQuickStaffGrid();
      }
      if (data.tax && typeof data.tax === "object") {
        taxSettings = {
          cgst: Number(data.tax.cgst) || 0,
          sgst: Number(data.tax.sgst) || 0,
        };
        localStorage.setItem(wsKey(TAX_BASE), JSON.stringify(taxSettings));
        updateTaxUI();
      }
      renderAll();
      if (!silent) showToast("Connected to Live Server!");
    } catch {}
  }

  async function initLinuxServerSync() {
    if (location.protocol === "file:") return false;
    try {
      const res = await fetch("/api/health", { cache: "no-store" });
      if (!res.ok) return false;
      const info = await res.json();
      if (!info || !info.ok) return false;

      serverSyncEnabled = true;
      updateSyncUI(true, "🟢 Live Server");
      await pullFromServer(true);

      // Instant real-time updates via Server-Sent Events (SSE)
      if ("EventSource" in window) {
        if (sseSource) sseSource.close();
        sseSource = new EventSource("/api/events");
        sseSource.onmessage = (evt) => {
          try {
            const msg = JSON.parse(evt.data);
            if (msg.type === "workspaces" || (msg.type === "update" && msg.room === activeWorkspaceId)) {
              pullFromServer(true);
            }
          } catch {}
        };
      }
      // Lightweight safety fallback poll every 8s in case proxy buffers SSE
      clearInterval(cloudPollTimer);
      cloudPollTimer = setInterval(() => pullFromServer(true), 8000);
      return true;
    } catch {
      return false;
    }
  }

  function loadCloudConfig() {
    try {
      const raw = localStorage.getItem(CLOUD_CFG_KEY);
      if (raw) return JSON.parse(raw);
    } catch {}
    if (DEFAULT_CLOUD_DB_URL) {
      return { url: DEFAULT_CLOUD_DB_URL.replace(/\/+$/, ""), room: activeWorkspaceId };
    }
    return { url: "", room: activeWorkspaceId };
  }

  function saveCloudConfig(cfg) {
    cloudConfig = cfg;
    localStorage.setItem(CLOUD_CFG_KEY, JSON.stringify(cfg));
  }

  function getCloudEndpoint(key) {
    if (!cloudConfig || !cloudConfig.url) return null;
    const base = cloudConfig.url.replace(/\/+$/, "");
    const room = (activeWorkspaceId || "the-square").replace(/[^a-zA-Z0-9_-]/g, "");
    return key ? `${base}/ordernote/${room}/${key}.json` : `${base}/ordernote/${room}.json`;
  }

  function updateSyncUI(connected, customLabel) {
    if (syncStatusPill) {
      syncStatusPill.textContent = connected ? (customLabel || "🟢 Live Sync") : "Local";
      syncStatusPill.classList.toggle("is-live", connected);
    }
    if (cloudSyncBadge) {
      cloudSyncBadge.textContent = serverSyncEnabled
        ? `Linux Live Server (${activeWorkspaceId})`
        : connected
        ? `Connected (${activeWorkspaceId})`
        : "Local Only";
    }
    if (cloudDisconnectBtn) {
      cloudDisconnectBtn.classList.toggle("hidden", !connected || serverSyncEnabled);
    }
    if (cloudDbUrlInput) cloudDbUrlInput.value = cloudConfig.url || "";
    if (cloudRoomInput) cloudRoomInput.value = activeWorkspaceId;
  }

  async function pushCloudKey(key, data) {
    if (serverSyncEnabled) {
      try {
        const room = encodeURIComponent(activeWorkspaceId || "the-square");
        await fetch(`/api/state/${room}/${key}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
      } catch {}
      return;
    }
    const endpoint = getCloudEndpoint(key);
    if (!endpoint) return;
    try {
      await fetch(endpoint, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
    } catch {}
  }

  async function pullFromCloud(silent = true) {
    const endpoint = getCloudEndpoint("");
    if (!endpoint) return;
    try {
      const res = await fetch(endpoint, { cache: "no-store" });
      if (!res.ok) throw new Error("Sync failed");
      const data = await res.json();
      updateSyncUI(true);

      if (!data) {
        await pushCloudKey("orders", orders);
        await pushCloudKey("menu", menuItems);
        await pushCloudKey("staff", staffList);
        await pushCloudKey("tax", taxSettings);
        return;
      }

      const hash = JSON.stringify(data);
      if (hash === lastCloudHash) return;
      lastCloudHash = hash;

      if (Array.isArray(data.orders)) {
        orders = data.orders;
        localStorage.setItem(wsKey(STORAGE_BASE), JSON.stringify(orders));
      }
      if (Array.isArray(data.menu)) {
        const { items } = dedupeMenuArray(data.menu);
        menuItems = items;
        localStorage.setItem(wsKey(MENU_BASE), JSON.stringify(menuItems));
      }
      if (Array.isArray(data.staff)) {
        staffList = data.staff;
        localStorage.setItem(wsKey(STAFF_BASE), JSON.stringify(staffList));
        populateStaffDropdowns();
        renderQuickStaffGrid();
      }
      if (data.tax && typeof data.tax === "object") {
        taxSettings = {
          cgst: Number(data.tax.cgst) || 0,
          sgst: Number(data.tax.sgst) || 0,
        };
        localStorage.setItem(wsKey(TAX_BASE), JSON.stringify(taxSettings));
        updateTaxUI();
      }
      renderAll();
      if (!silent) showToast(`Live Sync Connected (${getActiveWorkspace().name})`);
    } catch {
      if (!silent) showToast("Could not connect to Cloud DB URL");
    }
  }

  function startCloudSync(silent = true) {
    clearInterval(cloudPollTimer);
    if (!cloudConfig || !cloudConfig.url) {
      updateSyncUI(false);
      return;
    }
    updateSyncUI(true);
    pullFromCloud(silent);
    cloudPollTimer = setInterval(() => pullFromCloud(true), 3500);
  }

  function initPWA() {
    if ("serviceWorker" in navigator && location.protocol !== "file:") {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      if (pwaInstallBtn) pwaInstallBtn.classList.remove("hidden");
    });
    window.addEventListener("appinstalled", () => {
      deferredInstallPrompt = null;
      if (pwaInstallBtn) pwaInstallBtn.classList.add("hidden");
      showToast("OrderNote installed as App!");
    });
  }

  function loadCounter() {
    const val = parseInt(localStorage.getItem(wsKey(COUNTER_BASE)), 10);
    return Number.isFinite(val) && val >= 100 ? val : 100;
  }

  function nextOrderNumber() {
    orderCounter += 1;
    localStorage.setItem(wsKey(COUNTER_BASE), String(orderCounter));
    return orderCounter;
  }

  function loadSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function saveSession(user) {
    currentUser = user;
    if (user) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  }

  function parseNumericPrice(val) {
    if (val === null || val === undefined || val === "") return 0;
    const num = parseFloat(String(val).replace(/[^0-9.]/g, ""));
    return Number.isFinite(num) && num > 0 ? num : 0;
  }

  function formatRupees(amount) {
    const num = parseNumericPrice(amount);
    if (!num) return "";
    return Number.isInteger(num)
      ? `₹${num.toLocaleString("en-IN")}`
      : `₹${num.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  function lookupItemPrice(name, section) {
    const clean = (name || "").trim().toLowerCase();
    const match =
      menuItems.find(
        (m) => m.name.toLowerCase() === clean && (!section || m.section === section)
      ) || menuItems.find((m) => m.name.toLowerCase() === clean);
    return match ? parseNumericPrice(match.price) : 0;
  }

  function getItemUnitPrice(item) {
    const stored = parseNumericPrice(item.price);
    return stored > 0 ? stored : lookupItemPrice(item.name, item.section);
  }

  function loadTaxSettings() {
    try {
      const raw = localStorage.getItem(wsKey(TAX_BASE));
      if (raw) {
        const p = JSON.parse(raw);
        return {
          cgst: Number.isFinite(Number(p.cgst)) ? Math.max(0, Number(p.cgst)) : 9,
          sgst: Number.isFinite(Number(p.sgst)) ? Math.max(0, Number(p.sgst)) : 9,
        };
      }
    } catch {}
    return { cgst: 9, sgst: 9 };
  }

  let taxSettings = loadTaxSettings();

  function saveTaxSettings(next) {
    taxSettings = {
      cgst: Math.max(0, Math.min(50, Number(next.cgst) || 0)),
      sgst: Math.max(0, Math.min(50, Number(next.sgst) || 0)),
    };
    localStorage.setItem(wsKey(TAX_BASE), JSON.stringify(taxSettings));
    pushCloudKey("tax", taxSettings);
    updateTaxUI();
  }

  function updateTaxUI() {
    if (cgstRateInput) cgstRateInput.value = String(taxSettings.cgst);
    if (sgstRateInput) sgstRateInput.value = String(taxSettings.sgst);
    if (gstSummaryBadge) {
      const sum = +(taxSettings.cgst + taxSettings.sgst).toFixed(2);
      gstSummaryBadge.textContent =
        sum > 0
          ? `CGST ${taxSettings.cgst}% + SGST ${taxSettings.sgst}% = ${sum}%`
          : "GST Disabled (0%)";
    }
  }

  function calculateBill(orderItems) {
    const subtotal = (orderItems || []).reduce(
      (sum, it) => sum + getItemUnitPrice(it) * (it.qty || 1),
      0
    );
    const cgstAmt = +(subtotal * (taxSettings.cgst / 100)).toFixed(2);
    const sgstAmt = +(subtotal * (taxSettings.sgst / 100)).toFixed(2);
    const grandTotal = +(subtotal + cgstAmt + sgstAmt).toFixed(2);
    return { subtotal, cgstAmt, sgstAmt, grandTotal };
  }

  function getOrderTotal(orderItems) {
    return calculateBill(orderItems).grandTotal;
  }

  function staffLabel(staff) {
    return `${staff.name} (${staff.role})`;
  }

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2200);
  }

  function formatTime(isoString) {
    return new Date(isoString).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  // ==================== THEME & CLOCK ====================
  function initTheme() {
    applyTheme(localStorage.getItem(THEME_KEY) || "light");
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(THEME_KEY, theme);
    iconSun.classList.toggle("hidden", theme !== "dark");
    iconMoon.classList.toggle("hidden", theme === "dark");
  }

  function updateClock() {
    liveClock.textContent = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  // ==================== LOGIN FLOW ====================
  function renderQuickStaffGrid() {
    quickStaffGrid.innerHTML = "";
    if (!staffList.length) {
      savedStaffSection.classList.add("hidden");
      return;
    }

    savedStaffSection.classList.remove("hidden");
    staffList.forEach((staff) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "staff-login-tile";

      const roleCls =
        staff.role === "TL"
          ? "role-tl"
          : staff.role === "Manager"
          ? "role-manager"
          : "";

      btn.innerHTML = `
        <span class="staff-tile-avatar ${roleCls}">${staff.name.charAt(0).toUpperCase()}</span>
        <span class="staff-tile-meta">
          <strong></strong>
          <span>${staff.role === "TL" ? "Team Leader" : staff.role}</span>
        </span>
      `;
      btn.querySelector("strong").textContent = staff.name;
      btn.addEventListener("click", () => signInUser(staff));
      quickStaffGrid.appendChild(btn);
    });
  }

  function signInUser(staff) {
    saveSession(staff);
    loginView.classList.add("hidden");
    appShell.classList.remove("hidden");

    userAvatar.textContent = staff.name.charAt(0).toUpperCase();
    userNameDisplay.textContent = staff.name;
    userRoleDisplay.textContent = staff.role === "TL" ? "Team Leader" : staff.role;

    populateStaffDropdowns();
    orderStaffSelect.value = staffLabel(staff);
    currentStaffFilter = "all";
    staffFilterSelect.value = "all";

    // Default landing screen (Orders for Waiters/TL, Manage for Manager)
    const defaultScreen = staff.role === "Manager" ? "manager" : "orders";
    switchScreen(defaultScreen);
    renderAll();
    showToast(`Signed in as ${staff.name} (${staff.role})`);
  }

  function signOutUser() {
    saveSession(null);
    appShell.classList.add("hidden");
    loginView.classList.remove("hidden");
    renderQuickStaffGrid();
  }

  // ==================== SCREEN SWITCHER ====================
  function switchScreen(screen) {
    activeScreen = screen;
    navPills.forEach((pill) => {
      pill.classList.toggle("active", pill.dataset.screen === screen);
    });

    screenOrders.classList.toggle("hidden", screen !== "orders");
    screenMenu.classList.toggle("hidden", screen !== "menu");
    screenManager.classList.toggle("hidden", screen !== "manager");

    if (screen === "menu") renderSharedMenuScreen();
    if (screen === "manager") renderManagerScreen();
    updateFloatingCartBar();
  }

  // ==================== STAFF DROPDOWNS ====================
  function populateStaffDropdowns() {
    const prevOrderStaff = orderStaffSelect.value;
    const prevFilter = staffFilterSelect.value;

    orderStaffSelect.innerHTML = "";
    staffFilterSelect.innerHTML = `<option value="all">All Staff (Everyone)</option>`;

    const labels = staffList.map(staffLabel);
    if (currentUser && !labels.includes(staffLabel(currentUser))) {
      labels.unshift(staffLabel(currentUser));
    }

    labels.forEach((lbl) => {
      const opt1 = document.createElement("option");
      opt1.value = lbl;
      opt1.textContent = lbl;
      orderStaffSelect.appendChild(opt1);

      const opt2 = document.createElement("option");
      opt2.value = lbl;
      opt2.textContent = lbl;
      staffFilterSelect.appendChild(opt2);
    });

    if (prevOrderStaff && labels.includes(prevOrderStaff)) {
      orderStaffSelect.value = prevOrderStaff;
    } else if (currentUser) {
      orderStaffSelect.value = staffLabel(currentUser);
    }

    staffFilterSelect.value = labels.includes(prevFilter) ? prevFilter : "all";
  }

  // ==================== COMPOSER & MOBILE SHEET ====================
  function openSheet() {
    composerPanel.classList.add("open");
    sheetBackdrop.classList.remove("hidden");
    document.body.style.overflow = "hidden";
    setTimeout(() => orderRefInput.focus(), 200);
  }

  function closeSheet() {
    composerPanel.classList.remove("open");
    sheetBackdrop.classList.add("hidden");
    document.body.style.overflow = "";
  }

  function setOrderType(type) {
    selectedType = type;
    typeCards.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.type === type);
    });
  }

  function renderDraftItems() {
    draftItemsList.innerHTML = "";
    let draftTotal = 0;

    draftItems.forEach((item, index) => {
      const li = document.createElement("li");
      li.className = "draft-item";

      const left = document.createElement("div");
      left.className = "draft-item-left";

      const qtyBadge = document.createElement("span");
      qtyBadge.className = "draft-qty";
      qtyBadge.textContent = `${item.qty}×`;

      const secBadge = document.createElement("span");
      secBadge.className = `draft-sec-pill${item.section === "Beverage" ? " is-bev" : ""}`;
      secBadge.textContent = item.section === "Beverage" ? "Bar" : "Food";

      const nameSpan = document.createElement("span");
      nameSpan.textContent = item.name;

      const dThumb = document.createElement("img");
      dThumb.className = "menu-chip-thumb";
      dThumb.src = getMenuItemImage({ name: item.name, section: item.section, category: "" });
      dThumb.alt = "";
      attachImageFallback(dThumb, item.name, item.section);

      left.append(dThumb, qtyBadge, secBadge, nameSpan);

      const unitPrice = getItemUnitPrice(item);
      const lineTotal = unitPrice * (item.qty || 1);
      draftTotal += lineTotal;

      const right = document.createElement("div");
      right.className = "draft-item-right";

      if (lineTotal > 0) {
        const priceSpan = document.createElement("span");
        priceSpan.className = "draft-price";
        priceSpan.textContent = formatRupees(lineTotal);
        right.appendChild(priceSpan);
      }

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "draft-remove";
      removeBtn.textContent = "✕";
      removeBtn.addEventListener("click", () => {
        draftItems.splice(index, 1);
        renderDraftItems();
      });

      right.appendChild(removeBtn);
      li.append(left, right);
      draftItemsList.appendChild(li);
    });

    if (draftTotal > 0) {
      const bill = calculateBill(draftItems);
      const totalLi = document.createElement("li");
      totalLi.className = "draft-total-bar";
      const taxRows =
        taxSettings.cgst > 0 || taxSettings.sgst > 0
          ? `<div class="card-total-line"><span>Subtotal</span><span>${formatRupees(bill.subtotal)}</span></div>
             <div class="card-total-line"><span>CGST (${taxSettings.cgst}%) + SGST (${taxSettings.sgst}%)</span><span>${formatRupees(bill.cgstAmt + bill.sgstAmt)}</span></div>`
          : "";
      totalLi.innerHTML = `
        ${taxRows}
        <div class="draft-total-grand"><span>Grand Total</span><span>${formatRupees(bill.grandTotal)}</span></div>
      `;
      draftItemsList.appendChild(totalLi);
    }

    updateFloatingCartBar();
  }

  function updateFloatingCartBar() {
    const totalQty = draftItems.reduce((sum, it) => sum + (it.qty || 1), 0);
    const bill = calculateBill(draftItems);
    const showBar = totalQty > 0 && (activeScreen === "menu" || window.innerWidth <= 1024);

    floatingCartBar.classList.toggle("hidden", !showBar);
    if (showBar) {
      const gstTotalPct = +(taxSettings.cgst + taxSettings.sgst).toFixed(2);
      cartBarCount.textContent = `${totalQty} Item${totalQty > 1 ? "s" : ""} selected`;
      cartBarTotal.textContent =
        bill.grandTotal > 0
          ? `${formatRupees(bill.grandTotal)}${gstTotalPct > 0 ? ` (incl. ${gstTotalPct}% GST)` : ""}`
          : "Order Note Ready";
    }
  }

  function getDraftQty(name, section) {
    const found = draftItems.find(
      (it) => it.name.toLowerCase() === name.toLowerCase() && (it.section || "Food") === section
    );
    return found ? found.qty : 0;
  }

  function adjustDraftItemQty(item, delta) {
    const idx = draftItems.findIndex(
      (it) => it.name.toLowerCase() === item.name.toLowerCase() && (it.section || "Food") === item.section
    );
    if (idx === -1 && delta > 0) {
      draftItems.push({
        name: item.name,
        qty: delta,
        section: item.section,
        price: parseNumericPrice(item.price),
        checked: false,
      });
    } else if (idx !== -1) {
      draftItems[idx].qty += delta;
      if (draftItems[idx].qty <= 0) {
        draftItems.splice(idx, 1);
      }
    }
    renderDraftItems();
    if (activeScreen === "menu") renderSharedMenuScreen();
  }

  function addDraftItem(customName, customSection, customPrice) {
    const name = (typeof customName === "string" ? customName : itemNameInput.value).trim();
    const section = customSection || composerSection;
    if (!name) {
      itemNameInput.focus();
      return;
    }
    const unitPrice =
      parseNumericPrice(customPrice) || lookupItemPrice(name, section);

    const existing = draftItems.find(
      (it) => it.name.toLowerCase() === name.toLowerCase() && (it.section || "Food") === section
    );
    if (existing) {
      existing.qty += currentQty;
      if (!parseNumericPrice(existing.price) && unitPrice > 0) {
        existing.price = unitPrice;
      }
    } else {
      draftItems.push({ name, qty: currentQty, section, price: unitPrice, checked: false });
    }
    if (typeof customName !== "string") {
      itemNameInput.value = "";
    }
    currentQty = 1;
    qtyValue.textContent = "1";
    renderDraftItems();
    renderComposerMenuChips();
    itemNameInput.focus();
  }

  function renderComposerMenuChips() {
    const query = itemNameInput.value.trim().toLowerCase();
    const sectionItems = menuItems.filter(
      (m) => m.section === composerSection && m.available !== false
    );

    const matching = query
      ? sectionItems.filter(
          (m) =>
            m.name.toLowerCase().includes(query) ||
            (m.category || "").toLowerCase().includes(query)
        )
      : sectionItems;

    const exactExists =
      query &&
      menuItems.some(
        (m) => m.section === composerSection && m.name.toLowerCase() === query
      );

    if (query && !exactExists) {
      missingMenuText.textContent = `"${itemNameInput.value.trim()}" not in ${composerSection} menu`;
      missingMenuPrompt.classList.remove("hidden");
    } else {
      missingMenuPrompt.classList.add("hidden");
    }

    composerMenuChips.innerHTML = "";
    matching.slice(0, 18).forEach((item) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "menu-chip";

      const thumb = document.createElement("img");
      thumb.className = "menu-chip-thumb";
      thumb.src = getMenuItemImage(item);
      thumb.alt = "";
      attachImageFallback(thumb, item.name, item.category);

      const label = document.createElement("span");
      label.className = "menu-chip-label";
      label.textContent = item.name;

      btn.append(thumb, label);
      const formattedP = formatRupees(item.price);
      if (formattedP) {
        const pSpan = document.createElement("span");
        pSpan.className = "menu-chip-price";
        pSpan.textContent = formattedP;
        btn.appendChild(pSpan);
      }

      btn.addEventListener("click", () => {
        addDraftItem(item.name, item.section, item.price);
        if (query) {
          itemNameInput.value = "";
          renderComposerMenuChips();
        }
      });
      composerMenuChips.appendChild(btn);
    });
  }

  function renderSharedMenuScreen() {
    const foodItems = menuItems.filter((m) => m.section === "Food");
    const bevItems = menuItems.filter((m) => m.section === "Beverage");
    menuCountFood.textContent = foodItems.length;
    menuCountBev.textContent = bevItems.length;

    const sectionList = activeMenuSection === "Beverage" ? bevItems : foodItems;
    menuCountBadge.textContent = `${sectionList.length} ${activeMenuSection} Items · Auto-Dedupe`;
    addMenuCardTitle.textContent = `Add New / Missing ${activeMenuSection} Item`;

    // Show/hide Veg/Non-Veg filter only for Food
    document.getElementById("dietFilterPills").classList.toggle("hidden", activeMenuSection !== "Food");

    // Dynamic categories for active section
    const categories = ["All", ...Array.from(new Set(sectionList.map((m) => m.category)))];
    if (!categories.includes(activeMenuCat)) activeMenuCat = "All";

    menuCategorySuggestions.innerHTML = categories
      .filter((c) => c !== "All")
      .map((c) => `<option value="${escapeHtml(c)}"></option>`)
      .join("");

    menuCatTabsWrap.innerHTML = "";
    categories.forEach((cat) => {
      const count =
        cat === "All"
          ? sectionList.length
          : sectionList.filter((m) => m.category === cat).length;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `chip chip-cat${cat === activeMenuCat ? " active" : ""}`;
      btn.textContent = `${cat} (${count})`;
      btn.addEventListener("click", () => {
        activeMenuCat = cat;
        renderSharedMenuScreen();
      });
      menuCatTabsWrap.appendChild(btn);
    });

    const query = menuSearchInput.value.trim().toLowerCase();
    const filtered = sectionList.filter((item) => {
      if (activeMenuCat !== "All" && item.category !== activeMenuCat) return false;
      if (activeMenuSection === "Food" && activeMenuDiet !== "all" && item.diet !== activeMenuDiet) {
        return false;
      }
      if (
        query &&
        !item.name.toLowerCase().includes(query) &&
        !(item.category || "").toLowerCase().includes(query) &&
        !(item.desc || "").toLowerCase().includes(query)
      ) {
        return false;
      }
      return true;
    });

    sharedMenuGrid.innerHTML = "";
    if (filtered.length === 0) {
      sharedMenuGrid.innerHTML = `<div class="empty-state"><h3>No matching items</h3><p>Try a different search or tap "+ New Dish" above to add it.</p></div>`;
      return;
    }

    // Group filtered items by Category (My DigiMenu style)
    const grouped = new Map();
    filtered.forEach((item) => {
      const c = item.category || "Others";
      if (!grouped.has(c)) grouped.set(c, []);
      grouped.get(c).push(item);
    });

    grouped.forEach((itemsInCat, catName) => {
      const groupEl = document.createElement("div");
      groupEl.className = "digimenu-cat-group";

      const headerBtn = document.createElement("button");
      headerBtn.type = "button";
      headerBtn.className = "digimenu-cat-header";
      headerBtn.innerHTML = `
        <span class="digimenu-cat-title">${escapeHtml(catName)}</span>
        <span class="digimenu-cat-count">${itemsInCat.length} items</span>
      `;

      const listEl = document.createElement("div");
      listEl.className = "digimenu-list";

      headerBtn.addEventListener("click", () => {
        listEl.classList.toggle("hidden");
      });

      itemsInCat.forEach((item) => {
        const row = document.createElement("article");
        row.className = `digimenu-item${item.available === false ? " is-out" : ""}`;

        // Left Details
        const left = document.createElement("div");
        left.className = "digimenu-item-left";

        const dietMarker =
          item.diet === "Veg"
            ? `<span class="veg-box" title="Veg"><span></span></span>`
            : item.diet === "Non-Veg"
            ? `<span class="nonveg-box" title="Non-Veg"><span></span></span>`
            : "";

        const formattedPrice = formatRupees(item.price);

        left.innerHTML = `
          <div class="digimenu-item-head">
            ${dietMarker}
            <h4 class="digimenu-item-name"></h4>
          </div>
          <div class="digimenu-item-price">${formattedPrice || "Price not set"}</div>
          ${item.desc ? `<p class="digimenu-item-desc"></p>` : ""}
          <div class="digimenu-item-tools"></div>
        `;
        left.querySelector(".digimenu-item-name").textContent = item.name;
        if (item.desc) {
          left.querySelector(".digimenu-item-desc").textContent = item.desc;
        }

        const tools = left.querySelector(".digimenu-item-tools");

        // Photo Upload mini button
        const photoLabel = document.createElement("label");
        photoLabel.className = "digi-mini-btn";
        photoLabel.innerHTML = `📷 Photo`;
        const fileInput = document.createElement("input");
        fileInput.type = "file";
        fileInput.accept = "image/*";
        fileInput.className = "hidden";
        fileInput.addEventListener("change", async () => {
          const file = fileInput.files && fileInput.files[0];
          if (!file) return;
          try {
            item.image = await compressImageFile(file);
            saveMenu();
            renderComposerMenuChips();
            renderSharedMenuScreen();
            showToast(`Updated photo for ${item.name}`);
          } catch {
            showToast("Could not load image");
          }
        });
        photoLabel.appendChild(fileInput);

        const editItemBtn = document.createElement("button");
        editItemBtn.type = "button";
        editItemBtn.className = "digi-mini-btn";
        editItemBtn.textContent = "✏️ Edit";
        editItemBtn.title = "Edit all item details";
        editItemBtn.addEventListener("click", () => openEditMenuModal(item));

        const availBtn = document.createElement("button");
        availBtn.type = "button";
        availBtn.className = "digi-mini-btn";
        availBtn.textContent = item.available === false ? "Restore" : "Out";
        availBtn.addEventListener("click", () => {
          item.available = item.available === false ? true : false;
          saveMenu();
          renderComposerMenuChips();
          renderSharedMenuScreen();
        });

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "digi-mini-btn digi-mini-del";
        delBtn.textContent = "✕";
        delBtn.title = "Delete item";
        delBtn.addEventListener("click", () => {
          menuItems = menuItems.filter((m) => m.id !== item.id);
          saveMenu();
          renderComposerMenuChips();
          renderSharedMenuScreen();
          showToast(`Removed ${item.name}`);
        });

        tools.append(editItemBtn, photoLabel, availBtn, delBtn);

        // Right Thumbnail + Live +ADD / Quantity Stepper
        const right = document.createElement("div");
        right.className = "digimenu-item-right";

        const img = document.createElement("img");
        img.className = "digimenu-thumb";
        img.src = getMenuItemImage(item);
        img.alt = item.name;
        img.loading = "lazy";
        attachImageFallback(img, item.name, item.category);
        right.appendChild(img);

        const qtyInCart = getDraftQty(item.name, item.section);
        if (qtyInCart > 0) {
          const stepper = document.createElement("div");
          stepper.className = "digi-stepper";

          const minusBtn = document.createElement("button");
          minusBtn.type = "button";
          minusBtn.className = "digi-step-btn";
          minusBtn.textContent = "−";
          minusBtn.addEventListener("click", () => adjustDraftItemQty(item, -1));

          const qtySpan = document.createElement("span");
          qtySpan.className = "digi-step-qty";
          qtySpan.textContent = String(qtyInCart);

          const plusBtn = document.createElement("button");
          plusBtn.type = "button";
          plusBtn.className = "digi-step-btn";
          plusBtn.textContent = "+";
          plusBtn.addEventListener("click", () => adjustDraftItemQty(item, 1));

          stepper.append(minusBtn, qtySpan, plusBtn);
          right.appendChild(stepper);
        } else {
          const addBtn = document.createElement("button");
          addBtn.type = "button";
          addBtn.className = "digi-add-btn";
          addBtn.textContent = "+ ADD";
          addBtn.disabled = item.available === false;
          addBtn.addEventListener("click", () => adjustDraftItemQty(item, 1));
          right.appendChild(addBtn);
        }

        row.append(left, right);
        listEl.appendChild(row);
      });

      groupEl.append(headerBtn, listEl);
      sharedMenuGrid.appendChild(groupEl);
    });

    updateFloatingCartBar();
  }

  function resetComposer() {
    editingOrderId.value = "";
    composerTitle.textContent = "New Order Note";
    saveOrderLabel.textContent = "Save Order Note";
    cancelEditBtn.classList.add("hidden");
    orderRefInput.value = "";
    itemNameInput.value = "";
    orderNoteInput.value = "";
    currentQty = 1;
    qtyValue.textContent = "1";
    draftItems = [];
    setOrderType("Dine-In");
    if (currentUser) orderStaffSelect.value = staffLabel(currentUser);
    renderDraftItems();
  }

  function startEditOrder(order) {
    editingOrderId.value = order.id;
    composerTitle.textContent = `Edit Order #${order.number}`;
    saveOrderLabel.textContent = "Update Order";
    cancelEditBtn.classList.remove("hidden");
    setOrderType(order.type);
    orderRefInput.value = order.ref;
    orderNoteInput.value = order.note || "";
    if (order.takenBy) orderStaffSelect.value = order.takenBy;
    draftItems = order.items.map((it) => ({ ...it }));
    renderDraftItems();

    if (window.innerWidth <= 1024) {
      openSheet();
    } else {
      orderRefInput.focus();
    }
  }

  function copyOrderSummary(order) {
    const bill = calculateBill(order.items);
    const lines = [
      `Order #${order.number} (${order.type}) — ${order.ref}`,
      `Taken by: ${order.takenBy || "Staff"}`,
      ...order.items.map((it) => {
        const lineP = getItemUnitPrice(it) * (it.qty || 1);
        return `- ${it.qty}x ${it.name}${lineP > 0 ? ` (${formatRupees(lineP)})` : ""}`;
      }),
    ];
    if (bill.subtotal > 0) {
      lines.push(`Subtotal: ${formatRupees(bill.subtotal)}`);
      if (taxSettings.cgst > 0) lines.push(`CGST (${taxSettings.cgst}%): ${formatRupees(bill.cgstAmt)}`);
      if (taxSettings.sgst > 0) lines.push(`SGST (${taxSettings.sgst}%): ${formatRupees(bill.sgstAmt)}`);
      lines.push(`Grand Total: ${formatRupees(bill.grandTotal)}`);
    }
    if (order.note && order.note.trim()) lines.push(`Note: ${order.note.trim()}`);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(lines.join("\n")).then(
        () => showToast(`Copied Order #${order.number}`),
        () => showToast("Could not copy order")
      );
    }
  }

  function getTypeClass(type) {
    if (type === "Takeaway") return { card: "type-takeaway", badge: "badge-takeaway" };
    if (type === "Delivery") return { card: "type-delivery", badge: "badge-delivery" };
    return { card: "type-dinein", badge: "badge-dinein" };
  }

  function toggleOrderStatus(order) {
    order.status = order.status === "active" ? "done" : "active";
    saveOrders();
    renderAll();
    showToast(
      order.status === "done"
        ? `Order #${order.number} completed`
        : `Order #${order.number} reopened`
    );
  }

  function deleteOrder(order) {
    orders = orders.filter((o) => o.id !== order.id);
    if (editingOrderId.value === order.id) resetComposer();
    saveOrders();
    renderAll();
    showToast(`Order #${order.number} deleted`);
  }

  function clearDoneOrders() {
    const doneCount = orders.filter((o) => o.status === "done").length;
    if (doneCount === 0) return;
    orders = orders.filter((o) => o.status !== "done");
    saveOrders();
    renderAll();
    showToast(`Cleared ${doneCount} completed order${doneCount > 1 ? "s" : ""}`);
  }

  // ==================== RENDER: STATS & ORDERS BOARD ====================
  function updateStats() {
    const activeOrders = orders.filter((o) => o.status === "active");
    const doneOrders = orders.filter((o) => o.status === "done");
    const activeItemsCount = activeOrders.reduce(
      (sum, o) => sum + o.items.reduce((s, it) => s + (it.qty || 1), 0),
      0
    );

    statActive.textContent = activeOrders.length;
    statItems.textContent = activeItemsCount;
    statDone.textContent = doneOrders.length;

    tabCountActive.textContent = activeOrders.length;
    tabCountDone.textContent = doneOrders.length;
    tabCountAll.textContent = orders.length;
    clearDoneBtn.disabled = doneOrders.length === 0;
    mgrClearDoneBtn.disabled = doneOrders.length === 0;
  }

  function renderOrdersBoard() {
    const query = searchInput.value.trim().toLowerCase();

    const filtered = orders.filter((order) => {
      if (currentFilter !== "all" && order.status !== currentFilter) return false;
      if (currentStaffFilter !== "all" && order.takenBy !== currentStaffFilter) return false;
      if (currentDeptFilter !== "all") {
        const hasDept = order.items.some((it) => (it.section || "Food") === currentDeptFilter);
        if (!hasDept) return false;
      }
      if (!query) return true;
      return (
        order.ref.toLowerCase().includes(query) ||
        String(order.number).includes(query) ||
        (order.takenBy || "").toLowerCase().includes(query) ||
        (order.note || "").toLowerCase().includes(query) ||
        order.items.some((it) => it.name.toLowerCase().includes(query))
      );
    });

    ordersGrid.innerHTML = "";

    if (filtered.length === 0) {
      emptyState.classList.remove("hidden");
      if (query || currentStaffFilter !== "all") {
        emptyTitle.textContent = "No matching orders";
        emptyDesc.textContent = "Try clearing your search or staff filter.";
      } else if (currentFilter === "done") {
        emptyTitle.textContent = "No completed orders yet";
        emptyDesc.textContent = "Tap Done on any order card to move it here.";
      } else {
        emptyTitle.textContent = "No active order notes";
        emptyDesc.textContent = "Create a new order note and it will appear right here.";
      }
      return;
    }

    emptyState.classList.add("hidden");

    filtered.forEach((order) => {
      const typeCls = getTypeClass(order.type);
      const card = document.createElement("article");
      card.className = `order-card ${typeCls.card}${order.status === "done" ? " is-done" : ""}`;

      const top = document.createElement("div");
      top.className = "card-top";

      const titleWrap = document.createElement("div");
      titleWrap.className = "card-title-wrap";
      titleWrap.innerHTML = `
        <div class="order-num-row">
          <span class="order-num">#${order.number}</span>
          <span class="order-staff-tag"></span>
          <span class="order-time">${formatTime(order.createdAt)}</span>
        </div>
        <h3 class="order-ref"></h3>
      `;
      titleWrap.querySelector(".order-staff-tag").textContent = order.takenBy || "Staff";
      titleWrap.querySelector(".order-ref").textContent = order.ref;

      const badge = document.createElement("span");
      badge.className = `type-badge ${typeCls.badge}`;
      badge.textContent = order.type;

      top.append(titleWrap, badge);
      card.appendChild(top);

      if (order.items.length > 0) {
        const foodGroup = order.items
          .map((it, idx) => ({ it, idx }))
          .filter(({ it }) => (it.section || "Food") === "Food");
        const bevGroup = order.items
          .map((it, idx) => ({ it, idx }))
          .filter(({ it }) => it.section === "Beverage");

        const renderSectionGroup = (labelText, isBev, group) => {
          if (group.length === 0) return;
          const block = document.createElement("div");
          block.className = "card-section-block";

          const lbl = document.createElement("div");
          lbl.className = `card-section-label${isBev ? " is-bev" : ""}`;
          lbl.textContent = labelText;
          block.appendChild(lbl);

          const ul = document.createElement("ul");
          ul.className = "card-items";

          group.forEach(({ it: item, idx }) => {
            const li = document.createElement("li");
            li.className = `card-item-row${item.checked ? " checked" : ""}`;

            const cb = document.createElement("input");
            cb.type = "checkbox";
            cb.checked = !!item.checked;
            cb.addEventListener("change", () => {
              order.items[idx].checked = cb.checked;
              saveOrders();
              li.classList.toggle("checked", cb.checked);
            });

            const itemThumb = document.createElement("img");
            itemThumb.className = "card-item-thumb";
            const matchedMenu = menuItems.find(
              (m) => m.name.toLowerCase() === (item.name || "").toLowerCase()
            );
            itemThumb.src = matchedMenu
              ? getMenuItemImage(matchedMenu)
              : getAutoFoodImage(item.name, "", item.section);
            itemThumb.alt = "";
            attachImageFallback(itemThumb, item.name, item.section);

            const qty = document.createElement("span");
            qty.className = "card-item-qty";
            qty.textContent = `${item.qty}×`;

            const name = document.createElement("span");
            name.className = "card-item-name";
            name.textContent = item.name;

            const lineAmt = getItemUnitPrice(item) * (item.qty || 1);
            li.addEventListener("click", (e) => {
              if (e.target !== cb) {
                cb.checked = !cb.checked;
                cb.dispatchEvent(new Event("change"));
              }
            });

            li.append(cb, itemThumb, qty, name);
            if (lineAmt > 0) {
              const pEl = document.createElement("span");
              pEl.className = "card-item-price";
              pEl.textContent = formatRupees(lineAmt);
              li.appendChild(pEl);
            }
            ul.appendChild(li);
          });

          block.appendChild(ul);
          card.appendChild(block);
        };

        if (currentDeptFilter !== "Beverage") {
          renderSectionGroup("🍽️ Food / Kitchen", false, foodGroup);
        }
        if (currentDeptFilter !== "Food") {
          renderSectionGroup("🍹 Beverage / Bar", true, bevGroup);
        }

        const visibleItems =
          currentDeptFilter === "Food"
            ? foodGroup.map((g) => g.it)
            : currentDeptFilter === "Beverage"
            ? bevGroup.map((g) => g.it)
            : order.items;
        const bill = calculateBill(visibleItems);
        if (bill.subtotal > 0) {
          const totalRow = document.createElement("div");
          totalRow.className = "card-total-row";
          const taxHtml =
            taxSettings.cgst > 0 || taxSettings.sgst > 0
              ? `<div class="card-total-line"><span>Subtotal</span><span>${formatRupees(bill.subtotal)}</span></div>
                 <div class="card-total-line"><span>CGST (${taxSettings.cgst}%)</span><span>${formatRupees(bill.cgstAmt)}</span></div>
                 <div class="card-total-line"><span>SGST (${taxSettings.sgst}%)</span><span>${formatRupees(bill.sgstAmt)}</span></div>`
              : "";
          totalRow.innerHTML = `
            ${taxHtml}
            <div class="card-total-grand"><span>Grand Total</span><strong>${formatRupees(bill.grandTotal)}</strong></div>
          `;
          card.appendChild(totalRow);
        }
      }

      if (order.note && order.note.trim()) {
        const noteBox = document.createElement("div");
        noteBox.className = "card-note";
        noteBox.innerHTML = `<span aria-hidden="true">📝</span><span class="card-note-text"></span>`;
        noteBox.querySelector(".card-note-text").textContent = order.note;
        card.appendChild(noteBox);
      }

      const actions = document.createElement("div");
      actions.className = "card-actions";

      const toggleBtn = document.createElement("button");
      toggleBtn.type = "button";
      toggleBtn.className = `card-btn${order.status === "active" ? " card-btn-done" : ""}`;
      toggleBtn.textContent = order.status === "active" ? "✓ Done" : "↺ Reopen";
      toggleBtn.addEventListener("click", () => toggleOrderStatus(order));

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "card-btn";
      editBtn.textContent = "Edit";
      editBtn.addEventListener("click", () => startEditOrder(order));

      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className = "card-btn card-btn-icon";
      copyBtn.title = "Copy order note";
      copyBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>`;
      copyBtn.addEventListener("click", () => copyOrderSummary(order));

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "card-btn card-btn-icon card-btn-del";
      delBtn.title = "Delete order";
      delBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>`;
      delBtn.addEventListener("click", () => deleteOrder(order));

      actions.append(toggleBtn, editBtn, copyBtn, delBtn);
      card.appendChild(actions);

      ordersGrid.appendChild(card);
    });
  }

  // ==================== RENDER: TL SCREEN ====================
  function renderTLScreen() {
    // Table status grid
    tlTablesGrid.innerHTML = "";
    DEFAULT_TABLES.forEach((tbl) => {
      const matching = orders.filter(
        (o) =>
          o.status === "active" &&
          o.ref.toLowerCase().includes(tbl.toLowerCase())
      );
      const isOccupied = matching.length > 0;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `table-tile${isOccupied ? " occupied" : ""}`;
      btn.innerHTML = `
        <div class="table-tile-top">
          <span class="table-tile-name">${tbl}</span>
          <span class="table-status-dot"></span>
        </div>
        <div class="table-tile-meta">
          ${isOccupied ? `${matching.length} active order${matching.length > 1 ? "s" : ""}` : "Available"}
        </div>
      `;
      btn.addEventListener("click", () => {
        orderRefInput.value = tbl;
        if (tbl === "Parcel") setOrderType("Takeaway");
        else if (tbl === "Delivery") setOrderType("Delivery");
        else setOrderType("Dine-In");
        if (window.innerWidth <= 1024) openSheet();
        else itemNameInput.focus();
      });
      tlTablesGrid.appendChild(btn);
    });

    // Staff activity cards
    tlStaffGrid.innerHTML = "";
    staffList.forEach((staff) => {
      const lbl = staffLabel(staff);
      const activeCount = orders.filter(
        (o) => o.takenBy === lbl && o.status === "active"
      ).length;
      const doneCount = orders.filter(
        (o) => o.takenBy === lbl && o.status === "done"
      ).length;

      const roleCls =
        staff.role === "TL"
          ? "role-tl"
          : staff.role === "Manager"
          ? "role-manager"
          : "";

      const card = document.createElement("div");
      card.className = "staff-load-card";
      card.innerHTML = `
        <div class="staff-load-top">
          <span class="staff-tile-avatar ${roleCls}">${staff.name.charAt(0).toUpperCase()}</span>
          <div class="staff-tile-meta">
            <strong></strong>
            <span>${staff.role === "TL" ? "Team Leader" : staff.role}</span>
          </div>
        </div>
        <div class="staff-load-stats">
          <div class="mini-stat"><strong>${activeCount}</strong><span>Active</span></div>
          <div class="mini-stat"><strong>${doneCount}</strong><span>Done</span></div>
        </div>
      `;
      card.querySelector("strong").textContent = staff.name;
      card.addEventListener("click", () => {
        currentStaffFilter = lbl;
        staffFilterSelect.value = lbl;
        currentFilter = "all";
        filterTabs.forEach((t) => {
          const isAll = t.dataset.filter === "all";
          t.classList.toggle("active", isAll);
        });
        switchScreen("orders");
        renderOrdersBoard();
        showToast(`Filtered orders by ${staff.name}`);
      });
      tlStaffGrid.appendChild(card);
    });
  }

  // ==================== RENDER: MANAGER SCREEN ====================
  function renderManagerScreen() {
    renderWorkspacesCard();
    const total = orders.length;
    mgrTotalOrdersBadge.textContent = `${total} Total`;

    const types = [
      { key: "Dine-In", cls: "fill-dinein" },
      { key: "Takeaway", cls: "fill-takeaway" },
      { key: "Delivery", cls: "fill-delivery" },
    ];

    mgrBreakdownBars.innerHTML = "";
    types.forEach(({ key, cls }) => {
      const count = orders.filter((o) => o.type === key).length;
      const pct = total ? Math.round((count / total) * 100) : 0;
      const row = document.createElement("div");
      row.innerHTML = `
        <div class="breakdown-row-top">
          <span>${key}</span>
          <span>${count} (${pct}%)</span>
        </div>
        <div class="progress-track">
          <div class="progress-fill ${cls}" style="width: ${pct}%"></div>
        </div>
      `;
      mgrBreakdownBars.appendChild(row);
    });

    // Staff Roster
    mgrStaffRoster.innerHTML = "";
    if (!staffList.length) {
      mgrStaffRoster.innerHTML = `<li class="roster-item" style="color:var(--text-muted);justify-content:center;">No saved staff yet — add custom names above or sign in.</li>`;
    }
    staffList.forEach((staff) => {
      const li = document.createElement("li");
      li.className = "roster-item";
      li.innerHTML = `
        <div>
          <strong class="roster-name"></strong>
          <span class="roster-role-pill">${staff.role}</span>
        </div>
        <button type="button" class="draft-remove" title="Remove staff">✕</button>
      `;
      li.querySelector(".roster-name").textContent = staff.name + " ";
      li.querySelector(".draft-remove").addEventListener("click", () => {
        staffList = staffList.filter((s) => s.id !== staff.id);
        saveStaff();
        populateStaffDropdowns();
        renderManagerScreen();
        showToast(`Removed ${staff.name}`);
      });
      mgrStaffRoster.appendChild(li);
    });

    // Complete Order Log Table
    mgrLogBody.innerHTML = "";
    if (orders.length === 0) {
      mgrLogBody.innerHTML = `<tr><td colspan="7" style="text-align:center;color:var(--text-muted);padding:24px;">No orders logged yet.</td></tr>`;
      return;
    }

    orders.forEach((order) => {
      const tr = document.createElement("tr");
      const itemsSummary = order.items.map((it) => `${it.qty}× ${it.name}`).join(", ");
      const bill = calculateBill(order.items);
      const gstNote =
        taxSettings.cgst > 0 || taxSettings.sgst > 0
          ? ` <span style="font-weight:600;color:var(--text-muted);font-size:0.75rem;">(Sub ${formatRupees(bill.subtotal)} + GST ${formatRupees(bill.cgstAmt + bill.sgstAmt)})</span>`
          : "";
      const totalTag =
        bill.grandTotal > 0
          ? `<div style="font-weight:800;color:var(--primary);margin-top:3px;">Total: ${formatRupees(bill.grandTotal)}${gstNote}</div>`
          : "";
      const noteText = order.note ? `<div style="color:var(--text-muted);font-size:0.78rem;margin-top:3px;">📝 ${escapeHtml(order.note)}</div>` : "";
      const typeCls = getTypeClass(order.type);

      tr.innerHTML = `
        <td><strong>#${order.number}</strong><div style="font-size:0.74rem;color:var(--text-muted);">${formatTime(order.createdAt)}</div></td>
        <td><strong>${escapeHtml(order.ref)}</strong></td>
        <td><span class="type-badge ${typeCls.badge}">${order.type}</span></td>
        <td>${escapeHtml(itemsSummary || "—")}${totalTag}${noteText}</td>
        <td>${escapeHtml(order.takenBy || "Staff")}</td>
        <td><span class="status-pill ${order.status === "active" ? "status-active" : "status-done"}">${order.status === "active" ? "Active" : "Done"}</span></td>
        <td><div class="table-actions"></div></td>
      `;

      const actCell = tr.querySelector(".table-actions");

      const doneBtn = document.createElement("button");
      doneBtn.type = "button";
      doneBtn.className = "btn-ghost btn-sm";
      doneBtn.textContent = order.status === "active" ? "Done" : "Reopen";
      doneBtn.addEventListener("click", () => toggleOrderStatus(order));

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "btn-ghost btn-sm";
      editBtn.textContent = "Edit";
      editBtn.addEventListener("click", () => startEditOrder(order));

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn-ghost btn-sm card-btn-del";
      delBtn.textContent = "Del";
      delBtn.addEventListener("click", () => deleteOrder(order));

      actCell.append(doneBtn, editBtn, delBtn);
      mgrLogBody.appendChild(tr);
    });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderAll() {
    updateStats();
    renderOrdersBoard();
    renderComposerMenuChips();
    if (activeScreen === "menu") renderSharedMenuScreen();
    if (activeScreen === "manager") renderManagerScreen();
  }

  // ==================== EVENT LISTENERS ====================
  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = loginNameInput.value.trim();
    const role = loginRoleSelect.value;
    if (!name) return;

    let existing = staffList.find(
      (s) => s.name.toLowerCase() === name.toLowerCase() && s.role === role
    );
    if (!existing) {
      existing = { id: "s-" + Date.now(), name, role };
      staffList.push(existing);
      saveStaff();
    }
    loginNameInput.value = "";
    loginPinInput.value = "";
    signInUser(existing);
  });

  navPills.forEach((pill) => {
    pill.addEventListener("click", () => switchScreen(pill.dataset.screen));
  });

  themeToggle.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme");
    applyTheme(current === "dark" ? "light" : "dark");
  });

  logoutBtn.addEventListener("click", signOutUser);
  mobileNewBtn.addEventListener("click", openSheet);
  closeSheetBtn.addEventListener("click", closeSheet);
  sheetBackdrop.addEventListener("click", closeSheet);

  typeCards.forEach((btn) => {
    btn.addEventListener("click", () => setOrderType(btn.dataset.type));
  });

  quickChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      orderRefInput.value = chip.dataset.ref;
      if (chip.dataset.ref === "Parcel") setOrderType("Takeaway");
      itemNameInput.focus();
    });
  });

  qtyMinus.addEventListener("click", () => {
    if (currentQty > 1) {
      currentQty -= 1;
      qtyValue.textContent = String(currentQty);
    }
  });

  qtyPlus.addEventListener("click", () => {
    currentQty += 1;
    qtyValue.textContent = String(currentQty);
  });

  addItemBtn.addEventListener("click", () => addDraftItem());

  itemNameInput.addEventListener("input", renderComposerMenuChips);

  itemNameInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addDraftItem();
    }
  });

  composerSectionBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      composerSection = btn.dataset.composerSection;
      composerSectionBtns.forEach((b) => b.classList.toggle("active", b === btn));
      itemNameInput.placeholder = `Search ${composerSection} menu or type new item...`;
      renderComposerMenuChips();
    });
  });

  menuSectionTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      activeMenuSection = tab.dataset.menuSection;
      activeMenuCat = "All";
      activeMenuDiet = "all";
      dietFilterPills.forEach((p) => p.classList.toggle("active", p.dataset.diet === "all"));
      menuSectionTabs.forEach((t) => t.classList.toggle("active", t === tab));
      renderSharedMenuScreen();
    });
  });

  dietFilterPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      activeMenuDiet = pill.dataset.diet;
      dietFilterPills.forEach((p) => p.classList.toggle("active", p === pill));
      renderSharedMenuScreen();
    });
  });

  toggleAddMenuBtn.addEventListener("click", () => {
    addMenuDrawer.classList.toggle("hidden");
    if (!addMenuDrawer.classList.contains("hidden")) {
      newMenuItemName.focus();
    }
  });

  function handleOpenOrderFromCartBar(e) {
    if (e) e.stopPropagation();
    if (window.innerWidth <= 1024) {
      openSheet();
    } else {
      switchScreen("orders");
      window.scrollTo({ top: 0, behavior: "smooth" });
      composerPanel.classList.remove("highlight-pulse");
      void composerPanel.offsetWidth; // trigger reflow for replay
      composerPanel.classList.add("highlight-pulse");
      orderRefInput.focus();
      showToast("Enter Table / Customer & click Save Order Note");
    }
  }

  floatingCartBar.addEventListener("click", handleOpenOrderFromCartBar);
  cartBarOpenBtn.addEventListener("click", handleOpenOrderFromCartBar);

  deptFilterSelect.addEventListener("change", () => {
    currentDeptFilter = deptFilterSelect.value;
    renderOrdersBoard();
  });

  quickSaveToMenuBtn.addEventListener("click", () => {
    const typed = itemNameInput.value.trim();
    if (!typed) return;
    const cat = composerSection === "Beverage" ? "Beverages" : "Specials";
    const res = addItemToSharedMenu(typed, cat, composerSection);
    addDraftItem(typed, composerSection);
    itemNameInput.value = "";
    renderComposerMenuChips();
    if (activeScreen === "menu") renderSharedMenuScreen();
    showToast(
      res.duplicate
        ? `"${typed}" already exists — added to order`
        : `Saved "${typed}" to ${composerSection} menu & added`
    );
  });

  openMenuScreenLink.addEventListener("click", () => {
    if (window.innerWidth <= 1024) closeSheet();
    switchScreen("menu");
  });

  importMenuCsvInput.addEventListener("change", () => {
    const file = importMenuCsvInput.files && importMenuCsvInput.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = importCsvIntoMenu(String(reader.result || ""), activeMenuSection, file.name);
      importMenuCsvInput.value = "";
      if (res.error) {
        showToast(res.error);
        return;
      }
      if (res.section && res.section !== activeMenuSection) {
        activeMenuSection = res.section;
        activeMenuCat = "All";
        menuSectionTabs.forEach((t) =>
          t.classList.toggle("active", t.dataset.menuSection === activeMenuSection)
        );
      }
      renderComposerMenuChips();
      renderSharedMenuScreen();
      showToast(
        `Imported ${res.added} new ${res.section || activeMenuSection} items (${res.skipped} duplicates skipped)`
      );
    };
    reader.readAsText(file);
  });

  exportMenuCsvBtn.addEventListener("click", () => exportMenuToCsv(activeMenuSection));

  newMenuItemPhoto.addEventListener("change", async () => {
    const file = newMenuItemPhoto.files && newMenuItemPhoto.files[0];
    const pill = newMenuItemPhoto.closest(".file-upload-pill");
    if (!file) {
      pendingNewMenuPhoto = null;
      newMenuPhotoLabel.textContent = "Photo (Auto)";
      if (pill) pill.classList.remove("has-file");
      return;
    }
    try {
      pendingNewMenuPhoto = await compressImageFile(file);
      newMenuPhotoLabel.textContent = "Photo Ready ✓";
      if (pill) pill.classList.add("has-file");
    } catch {
      pendingNewMenuPhoto = null;
      showToast("Could not read image file");
    }
  });

  addMenuForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = newMenuItemName.value.trim();
    const cat = newMenuItemCat.value.trim() || (activeMenuSection === "Beverage" ? "Beverages" : "Mains");
    const price = newMenuItemPrice.value.trim();
    if (!name) return;
    const res = addItemToSharedMenu(name, cat, activeMenuSection, pendingNewMenuPhoto, price);
    newMenuItemName.value = "";
    newMenuItemPrice.value = "";
    newMenuItemPhoto.value = "";
    pendingNewMenuPhoto = null;
    newMenuPhotoLabel.textContent = "Photo (Auto)";
    const pill = newMenuItemPhoto.closest(".file-upload-pill");
    if (pill) pill.classList.remove("has-file");
    renderComposerMenuChips();
    renderSharedMenuScreen();
    showToast(
      res.duplicate
        ? `"${name}" already exists (duplicate prevented)`
        : `"${name}" added to ${activeMenuSection} menu`
    );
  });

  menuSearchInput.addEventListener("input", renderSharedMenuScreen);

  // Live sync across open browser tabs
  window.addEventListener("storage", (e) => {
    if (e.key === WORKSPACES_KEY) {
      workspaces = loadWorkspaces();
      populateWorkspaceSelectors();
      if (activeScreen === "manager") renderWorkspacesCard();
    }
    if (e.key === wsKey(MENU_BASE)) {
      menuItems = loadMenu();
      renderComposerMenuChips();
      if (activeScreen === "menu") renderSharedMenuScreen();
    }
    if (e.key === wsKey(STORAGE_BASE)) {
      orders = loadOrders();
      renderAll();
    }
    if (e.key === wsKey(STAFF_BASE)) {
      staffList = loadStaff();
      populateStaffDropdowns();
      renderQuickStaffGrid();
      if (activeScreen === "manager") renderManagerScreen();
    }
  });

  orderForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (itemNameInput.value.trim()) addDraftItem();

    const ref = orderRefInput.value.trim();
    const note = orderNoteInput.value.trim();
    const takenBy = orderStaffSelect.value || (currentUser ? staffLabel(currentUser) : "Staff");

    if (!ref) {
      orderRefInput.focus();
      return;
    }
    if (draftItems.length === 0 && !note) {
      showToast("Add at least one item or a note");
      itemNameInput.focus();
      return;
    }

    const editId = editingOrderId.value;
    if (editId) {
      const target = orders.find((o) => o.id === editId);
      if (target) {
        target.type = selectedType;
        target.ref = ref;
        target.takenBy = takenBy;
        target.items = draftItems.map((it) => ({ ...it }));
        target.note = note;
        saveOrders();
        renderAll();
        showToast(`Order #${target.number} updated`);
      }
    } else {
      const newOrder = {
        id: String(Date.now()) + Math.random().toString(36).slice(2, 6),
        number: nextOrderNumber(),
        type: selectedType,
        ref,
        takenBy,
        items: draftItems.map((it) => ({ ...it })),
        note,
        status: "active",
        createdAt: new Date().toISOString(),
      };
      orders.unshift(newOrder);
      saveOrders();
      renderAll();
      showToast(`Order #${newOrder.number} saved`);
    }

    resetComposer();
    if (window.innerWidth <= 1024) closeSheet();
  });

  resetFormBtn.addEventListener("click", resetComposer);
  cancelEditBtn.addEventListener("click", () => {
    resetComposer();
    if (window.innerWidth <= 1024) closeSheet();
  });

  filterTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      currentFilter = tab.dataset.filter;
      filterTabs.forEach((t) => {
        const isActive = t === tab;
        t.classList.toggle("active", isActive);
        t.setAttribute("aria-selected", String(isActive));
      });
      renderOrdersBoard();
    });
  });

  staffFilterSelect.addEventListener("change", () => {
    currentStaffFilter = staffFilterSelect.value;
    renderOrdersBoard();
  });

  searchInput.addEventListener("input", renderOrdersBoard);
  clearDoneBtn.addEventListener("click", clearDoneOrders);
  mgrClearDoneBtn.addEventListener("click", clearDoneOrders);

  addStaffForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = newStaffName.value.trim();
    const role = newStaffRole.value;
    if (!name) return;
    staffList.push({ id: "s-" + Date.now(), name, role });
    saveStaff();
    newStaffName.value = "";
    populateStaffDropdowns();
    renderManagerScreen();
    showToast(`Added ${name} (${role})`);
  });

  exportShiftBtn.addEventListener("click", () => {
    const activeCount = orders.filter((o) => o.status === "active").length;
    const doneCount = orders.filter((o) => o.status === "done").length;
    const lines = [
      `OrderNote Shift Summary (${new Date().toLocaleDateString()})`,
      `Total: ${orders.length} | Active: ${activeCount} | Done: ${doneCount}`,
      "---",
      ...orders.map(
        (o) =>
          `#${o.number} [${o.status.toUpperCase()}] ${o.ref} (${o.type}) by ${o.takenBy}: ${o.items
            .map((i) => `${i.qty}x ${i.name}`)
            .join(", ")}${o.note ? ` | Note: ${o.note}` : ""}`
      ),
    ];
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(lines.join("\n")).then(
        () => showToast("Shift summary copied!"),
        () => showToast("Could not copy summary")
      );
    }
  });

  if (pwaInstallBtn) {
    pwaInstallBtn.addEventListener("click", async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      pwaInstallBtn.classList.add("hidden");
    });
  }

  if (gstSettingsForm) {
    gstSettingsForm.addEventListener("submit", (e) => {
      e.preventDefault();
      saveTaxSettings({
        cgst: cgstRateInput.value,
        sgst: sgstRateInput.value,
      });
      renderDraftItems();
      renderAll();
      showToast(`GST updated: CGST ${taxSettings.cgst}% + SGST ${taxSettings.sgst}%`);
    });
  }

  gstPresetBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      saveTaxSettings({
        cgst: btn.dataset.cgst,
        sgst: btn.dataset.sgst,
      });
      renderDraftItems();
      renderAll();
      showToast(`GST set to CGST ${taxSettings.cgst}% + SGST ${taxSettings.sgst}%`);
    });
  });

  if (loginWorkspaceSelect) {
    loginWorkspaceSelect.addEventListener("change", () => {
      switchWorkspace(loginWorkspaceSelect.value, true);
    });
  }

  if (headerWorkspaceSelect) {
    headerWorkspaceSelect.addEventListener("change", () => {
      switchWorkspace(headerWorkspaceSelect.value);
    });
  }

  if (addWorkspaceForm) {
    addWorkspaceForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = newWorkspaceName.value.trim();
      if (!name) return;
      const blank = newWorkspaceMenuMode.value === "blank";
      const ws = createWorkspace(name, blank);
      newWorkspaceName.value = "";
      if (ws) {
        renderWorkspacesCard();
        showToast(`Added property "${ws.name}"`);
      }
    });
  }

  if (cloudSyncForm) {
    cloudSyncForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const url = cloudDbUrlInput.value.trim().replace(/\/+$/, "");
      if (!url) {
        showToast("Enter your Firebase Realtime Database URL");
        return;
      }
      saveCloudConfig({ url, room: activeWorkspaceId });
      lastCloudHash = "";
      startCloudSync(false);
    });
  }

  if (cloudDisconnectBtn) {
    cloudDisconnectBtn.addEventListener("click", () => {
      clearInterval(cloudPollTimer);
      saveCloudConfig({ url: "", room: activeWorkspaceId });
      updateSyncUI(false);
      showToast("Switched back to Local Mode");
    });
  }

  // ==================== FULL MENU ITEM EDIT MODAL ====================
  function renderAutoPhotoGallery(section) {
    if (!editAutoPhotoGallery) return;
    editAutoPhotoGallery.innerHTML = "";
    const keys =
      section === "Beverage"
        ? ["cocktail", "beer", "whisky", "vodkaGin", "redWine", "whiteWine", "coffee", "tea", "juice"]
        : ["biryani", "indianCurry", "dosa", "paratha", "chicken", "wings", "prawns", "steak", "paneer", "salad", "soup", "pizza", "pasta", "burger", "sandwich", "fries", "eggs", "dessert", "fruits"];

    keys.forEach((k) => {
      const url = PHOTO_PRESETS[k];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `auto-photo-opt${editMenuPreview.src === url ? " active" : ""}`;
      btn.title = k;
      const im = document.createElement("img");
      im.src = url;
      im.alt = k;
      im.loading = "lazy";
      btn.appendChild(im);
      btn.addEventListener("click", () => {
        pendingEditMenuPhoto = url;
        editMenuPreview.src = url;
        editAutoPhotoGallery
          .querySelectorAll(".auto-photo-opt")
          .forEach((b) => b.classList.toggle("active", b === btn));
      });
      editAutoPhotoGallery.appendChild(btn);
    });
  }

  function openEditMenuModal(item) {
    pendingEditMenuPhoto = undefined;
    editMenuId.value = item.id;
    editMenuName.value = item.name || "";
    editMenuSection.value = item.section === "Beverage" ? "Beverage" : "Food";
    editMenuCategory.value = item.category || "";
    editMenuPrice.value = parseNumericPrice(item.price) || "";
    editMenuDiet.value = item.diet || "";
    editMenuAvailable.value = item.available === false ? "false" : "true";
    editMenuDesc.value = item.desc || "";
    editMenuPreview.src = getMenuItemImage(item);
    attachImageFallback(editMenuPreview, item.name, item.category);
    editMenuPhotoInput.value = "";
    renderAutoPhotoGallery(editMenuSection.value);

    editMenuModal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
    setTimeout(() => editMenuName.focus(), 100);
  }

  editMenuSection.addEventListener("change", () => {
    renderAutoPhotoGallery(editMenuSection.value);
  });

  function closeEditMenuModalFn() {
    editMenuModal.classList.add("hidden");
    document.body.style.overflow = "";
    pendingEditMenuPhoto = undefined;
  }

  closeEditMenuModal.addEventListener("click", closeEditMenuModalFn);
  cancelEditMenuBtn.addEventListener("click", closeEditMenuModalFn);
  editMenuModal.addEventListener("click", (e) => {
    if (e.target === editMenuModal) closeEditMenuModalFn();
  });

  editMenuPhotoInput.addEventListener("change", async () => {
    const file = editMenuPhotoInput.files && editMenuPhotoInput.files[0];
    if (!file) return;
    try {
      pendingEditMenuPhoto = await compressImageFile(file);
      editMenuPreview.src = pendingEditMenuPhoto;
    } catch {
      showToast("Could not load image");
    }
  });

  editMenuResetPhotoBtn.addEventListener("click", () => {
    pendingEditMenuPhoto = null;
    editMenuPreview.src = getAutoFoodImage(
      editMenuName.value,
      editMenuCategory.value,
      editMenuSection.value
    );
    attachImageFallback(editMenuPreview, editMenuName.value, editMenuCategory.value);
  });

  editMenuForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const target = menuItems.find((m) => m.id === editMenuId.value);
    if (!target) return;

    const newName = editMenuName.value.replace(/\s+/g, " ").trim();
    const newSection = editMenuSection.value === "Beverage" ? "Beverage" : "Food";
    const newCat = editMenuCategory.value.trim() || (newSection === "Beverage" ? "Beverages" : "Mains");
    const parsedPrice = parseNumericPrice(editMenuPrice.value);

    if (!newName) return;

    // Prevent creating a duplicate when renaming
    const newKey = normalizeKey(newSection, newName);
    const conflict = menuItems.find(
      (m) => m.id !== target.id && normalizeKey(m.section, m.name) === newKey
    );
    if (conflict) {
      showToast(`"${newName}" already exists in ${newSection} menu`);
      return;
    }

    target.name = newName;
    target.section = newSection;
    target.category = newCat;
    target.price = parsedPrice > 0 ? parsedPrice.toFixed(2) : "";
    target.diet = editMenuDiet.value;
    target.available = editMenuAvailable.value !== "false";
    target.desc = editMenuDesc.value.trim();
    if (pendingEditMenuPhoto !== undefined) {
      target.image = pendingEditMenuPhoto;
    }

    saveMenu();
    closeEditMenuModalFn();
    renderAll();
    showToast(`Updated "${target.name}"`);
  });

  // ==================== INIT ====================
  initTheme();
  initPWA();
  populateWorkspaceSelectors();
  updateTaxUI();
  updateClock();
  setInterval(updateClock, 15000);
  renderQuickStaffGrid();
  initLinuxServerSync().then((ok) => {
    if (!ok) startCloudSync(true);
  });

  if (currentUser) {
    signInUser(currentUser);
  }
})();
