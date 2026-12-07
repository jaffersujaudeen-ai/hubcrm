
/* =========================================================
   UN DIGITAL HUB CRM
   Version 1.0
   Local-first CRM with cloud-ready data architecture
   ========================================================= */

"use strict";

/* =========================================================
   1. DATABASE AND DEFAULT DATA
   ========================================================= */

const DB_KEY = "un_digital_hub_crm_v1";

const $ = (selector, root = document) =>
  root.querySelector(selector);

const $$ = (selector, root = document) =>
  [...root.querySelectorAll(selector)];

const uid = () =>
  "id_" + Date.now().toString(36) +
  Math.random().toString(36).slice(2, 8);

const today = () => {
  const d = new Date();
  const offset = d.getTimezoneOffset();
  return new Date(d.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 10);
};

const money = value =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2
  }).format(Number(value) || 0);

const dateFmt = value => {
  if (!value) return "—";
  const d = new Date(value + "T00:00:00");
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
};

const esc = value =>
  String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);

const initials = name =>
  String(name || "UN")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(x => x[0]?.toUpperCase() || "")
    .join("");

function defaultDB() {
  return {
    version: 1,

    profile: {
      businessName: "UN Digital Hub",
      tagline: "Your Digital Growth Partner",
      phone: "",
      email: "",
      address: "Cumbum, Theni, Tamil Nadu",
      website: "",
      currency: "INR",
      taxRate: 0,
      upiId: "jaffersujaudeen-3@okhdfcbank",
      udyamNumber: "UDYAM-TN-23-0077465",
      authorisedBy: "M. Jaffer Sujaudeen",
      ownerName: "Jaffer Sujaudeen M",
      accountName: "Jaffer Sujaudeen M",
      bankName: "State Bank of India",
      accountNumber: "43331641814",
      ifsc: "SBIN0005379",
      invoiceNote: "Thank you for choosing UN Digital Hub."
    },

    customers: [],
    services: [],
    orders: [],
    payments: [],
    invoices: [],
    companyDetails: [{ id: "thekkady-villas-initial", projectType: "Hospitality Website Development", client: "Prathap", mobileNumber: "7602247555", brandName: "Thekkady Villas", industry: "Homestay & Hospitality", location: "Kumily, Thekkady, Kerala, India", domain: "thekkadyvillas.in", developmentCompany: "UN Digital Hub", projectStatus: "Development Completed", orderId: "ORD-4838409", invoiceNumber: "UN-HUB-002", billAmount: "7750", paymentStatus: "", paymentType: "", paymentDetails: "", paymentDate: "", documentDate: "2026-12-03", customerName: "Prathap", customerSignature: "" }],
    expenses: []
  };
}

function loadDB() {
  try {
    const stored = localStorage.getItem(DB_KEY);

    if (!stored) return defaultDB();

    const parsed = JSON.parse(stored);
    const defaults = defaultDB();

    return {
      ...defaults,
      ...parsed,
      profile: {
        ...defaults.profile,
        ...(parsed.profile || {})
      },
      customers: Array.isArray(parsed.customers) ? parsed.customers : [],
      services: Array.isArray(parsed.services) ? parsed.services : [],
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      payments: Array.isArray(parsed.payments) ? parsed.payments : [],
      invoices: Array.isArray(parsed.invoices) ? parsed.invoices : [],
      companyDetails: Array.isArray(parsed.companyDetails) ? parsed.companyDetails : defaults.companyDetails,
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : []
    };
  } catch (error) {
    console.error("Database loading error:", error);
    return defaultDB();
  }
}

let db = loadDB();
db.profile.upiId = db.profile.upiId || "jaffersujaudeen-3@okhdfcbank";
db.profile.udyamNumber = db.profile.udyamNumber || "UDYAM-TN-23-0077465";
db.profile.authorisedBy = db.profile.authorisedBy || "M. Jaffer Sujaudeen";
db.profile.ownerName = db.profile.ownerName || "Jaffer Sujaudeen M";

function saveDB() {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
    return true;
  } catch (error) {
    console.error("Database saving error:", error);
    toast("Unable to save. Export a backup and check browser storage.", "error");
    return false;
  }
}

/* =========================================================
   2. APPLICATION STATE
   ========================================================= */

let currentPage = "dashboard";
let searchQuery = "";
let activeModal = null;

const customerById = id =>
  db.customers.find(x => x.id === id);

const serviceById = id =>
  db.services.find(x => x.id === id);

const orderById = id =>
  db.orders.find(x => x.id === id);

const invoiceById = id =>
  db.invoices.find(x => x.id === id);

function paidForOrder(order) {
  if (!order) return 0;

  return db.payments
    .filter(p => p.orderId === order.id && p.status === "Verified")
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);
}

function orderBalance(order) {
  return Number(order?.amount || 0) - paidForOrder(order);
}

function orderStatus(order) {
  if (!order) return "Unknown";

  const balance = orderBalance(order);

  if (balance <= 0) return "Paid";
  if (paidForOrder(order) > 0) return "Partially Paid";

  return order.status || "Pending";
}

function statusBadge(status) {
  const value = String(status || "Pending");
  const lower = value.toLowerCase();

  let type = "neutral";

  if (
    lower.includes("paid") ||
    lower.includes("completed") ||
    lower.includes("verified") ||
    lower.includes("active")
  ) type = "success";

  if (
    lower.includes("pending") ||
    lower.includes("progress") ||
    lower.includes("partial")
  ) type = "warning";

  if (
    lower.includes("cancel") ||
    lower.includes("overdue") ||
    lower.includes("failed")
  ) type = "danger";

  if (
    lower.includes("sent") ||
    lower.includes("draft")
  ) type = "info";

  return `<span class="badge ${type}">${esc(value)}</span>`;
}

/* =========================================================
   3. COMMON UI COMPONENTS
   ========================================================= */

function toast(message, type = "success") {
  const root = $("#toastRoot");
  if (!root) return;

  const item = document.createElement("div");
  item.className = `toast ${type === "error" ? "error" : type === "warning" ? "warning" : ""}`;
  item.textContent = message;

  root.appendChild(item);

  setTimeout(() => item.remove(), 3500);
}

function table(headers, rows, emptyMessage = "No records found.") {
  if (!rows.length) {
    return `
      <div class="empty-state">
        <div class="empty-state-icon">▤</div>
        <h3>No records found</h3>
        <p>${esc(emptyMessage)}</p>
      </div>
    `;
  }

  return `
    <div class="table-container">
      <table class="data-table">
        <thead>
          <tr>${headers.map(h => `<th>${esc(h)}</th>`).join("")}</tr>
        </thead>
        <tbody>${rows.join("")}</tbody>
      </table>
    </div>
  `;
}

function pageHeader(title, description, action = "") {
  return `
    <div class="page-header">
      <div class="page-heading">
        <h1>${esc(title)}</h1>
        <p>${esc(description)}</p>
      </div>
      <div class="page-actions">${action}</div>
    </div>
  `;
}

function button(label, action, primary = false) {
  return `
    <button
      type="button"
      class="btn ${primary ? "primary" : ""}"
      data-action="${esc(action)}"
    >
      ${label}
    </button>
  `;
}

function searchToolbar(placeholder = "Search records...") {
  return `
    <div class="table-toolbar">
      <div class="table-toolbar-left">
        <div class="search-box">
          <input
            type="search"
            id="tableSearch"
            placeholder="${esc(placeholder)}"
            value="${esc(searchQuery)}"
          >
        </div>
      </div>
    </div>
  `;
}

function openModal(title, subtitle, content, footer = "") {
  const root = $("#modalRoot");
  if (!root) return;

  activeModal = title;

  root.innerHTML = `
    <div class="modal-overlay" id="modalOverlay">
      <section class="modal" role="dialog" aria-modal="true">
        <div class="modal-header">
          <div>
            <h2>${esc(title)}</h2>
            ${subtitle ? `<p>${esc(subtitle)}</p>` : ""}
          </div>
          <button type="button" class="modal-close" data-action="close-modal">×</button>
        </div>

        <div class="modal-body">${content}</div>

        ${footer ? `<div class="modal-footer">${footer}</div>` : ""}
      </section>
    </div>
  `;

  const overlay = $("#modalOverlay");
  overlay?.addEventListener("click", event => {
    if (event.target === overlay) closeModal();
  });
}

function closeModal() {
  $("#modalRoot").innerHTML = "";
  activeModal = null;
}

function setActivePage(page) {
  currentPage = page;
  searchQuery = "";

  $$(".nav-item[data-page]").forEach(item => {
    item.classList.toggle("active", item.dataset.page === page);
  });

  const label = page.charAt(0).toUpperCase() + page.slice(1);

  $("#pageCrumb").textContent = label;
}

/* =========================================================
   4. DASHBOARD
   ========================================================= */

function renderDashboard() {
  const customerCount = db.customers.length;
  const orderCount = db.orders.length;

  const revenue = db.payments
    .filter(p => p.status === "Verified")
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);

  const outstanding = db.orders.reduce(
    (sum, order) => sum + Math.max(0, orderBalance(order)),
    0
  );

  const expenses = db.expenses.reduce(
    (sum, expense) => sum + Number(expense.amount || 0),
    0
  );

  const profitEstimate = revenue - expenses;

  const recentOrders = [...db.orders]
    .sort((a, b) => String(b.date).localeCompare(String(a.date)))
    .slice(0, 5);

  const recentPayments = [...db.payments]
    .sort((a, b) => String(b.date).localeCompare(String(a.date)))
    .slice(0, 5);

  const orderRows = recentOrders.map(o => `
    <tr>
      <td><strong>${esc(o.code)}</strong></td>
      <td>${esc(customerById(o.customerId)?.name || "Unknown")}</td>
      <td>${money(o.amount)}</td>
      <td>${statusBadge(orderStatus(o))}</td>
      <td>${dateFmt(o.date)}</td>
    </tr>
  `);

  const paymentRows = recentPayments.map(p => `
    <tr>
      <td><strong>${esc(p.code)}</strong></td>
      <td>${esc(customerById(p.customerId)?.name || "Unknown")}</td>
      <td>${money(p.amount)}</td>
      <td>${dateFmt(p.date)}</td>
      <td>${statusBadge(p.status)}</td>
    </tr>
  `);

  return `
    ${pageHeader(
      "Dashboard",
      "Welcome to your UN Digital Hub business overview.",
      button("＋ New Order", "add-order", true)
    )}

    <div class="stats-grid">

      <div class="stat-card">
        <div class="stat-top">
          <span class="stat-label">Total Customers</span>
          <span class="stat-icon">♙</span>
        </div>
        <div class="stat-value">${customerCount}</div>
        <div class="stat-description">Registered customers</div>
      </div>

      <div class="stat-card">
        <div class="stat-top">
          <span class="stat-label">Total Orders</span>
          <span class="stat-icon">▣</span>
        </div>
        <div class="stat-value">${orderCount}</div>
        <div class="stat-description">All recorded orders</div>
      </div>

      <div class="stat-card">
        <div class="stat-top">
          <span class="stat-label">Payments Received</span>
          <span class="stat-icon">₹</span>
        </div>
        <div class="stat-value">${money(revenue)}</div>
        <div class="stat-description">Verified payments only</div>
      </div>

      <div class="stat-card">
        <div class="stat-top">
          <span class="stat-label">Outstanding</span>
          <span class="stat-icon">◷</span>
        </div>
        <div class="stat-value">${money(outstanding)}</div>
        <div class="stat-description">Unpaid order balances</div>
      </div>

    </div>

    <div class="dashboard-grid">

      <section class="card">
        <div class="card-header">
          <div>
            <h3>Recent Orders</h3>
            <p>Your latest business orders</p>
          </div>
          <button class="btn small" data-page="orders">View all</button>
        </div>

        ${table(
          ["Order ID", "Customer", "Amount", "Status", "Date"],
          orderRows,
          "Create your first order to see it here."
        )}
      </section>

      <section class="card">
        <div class="card-header">
          <div>
            <h3>Financial Summary</h3>
            <p>Recorded business figures</p>
          </div>
        </div>

        <div class="progress-row">
          <div class="progress-info">
            <strong>Payments received</strong>
            <span>${money(revenue)}</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width:100%"></div>
          </div>
        </div>

        <div class="progress-row">
          <div class="progress-info">
            <strong>Expenses recorded</strong>
            <span>${money(expenses)}</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${revenue > 0 ? Math.min(100, expenses / revenue * 100) : 0}%"></div>
          </div>
        </div>

        <div class="progress-row">
          <div class="progress-info">
            <strong>Outstanding amount</strong>
            <span>${money(outstanding)}</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width:0%"></div>
          </div>
        </div>

        <div class="report-card" style="margin-top:22px">
          <h3>Estimated cash position</h3>
          <strong>${money(profitEstimate)}</strong>
          <p class="form-help">Verified payments minus recorded expenses. This is not an accounting profit calculation.</p>
        </div>
      </section>

    </div>

    <section class="card">
      <div class="card-header">
        <div>
          <h3>Recent Payments</h3>
          <p>Latest payment records</p>
        </div>
        <button class="btn small" data-page="payments">View all</button>
      </div>

      ${table(
        ["Payment ID", "Customer", "Amount", "Date", "Status"],
        paymentRows,
        "Payment records will appear here."
      )}
    </section>
  `;
}

/* =========================================================
   5. CUSTOMERS
   ========================================================= */

function renderCustomers() {
  const records = db.customers.filter(c => {
    const text = `${c.name} ${c.company} ${c.phone} ${c.email}`.toLowerCase();
    return text.includes(searchQuery.toLowerCase());
  });

  const rows = records.map(c => `
    <tr>
      <td>
        <div class="person-cell">
          <div class="person-avatar">${esc(initials(c.name))}</div>
          <div class="person-cell-info">
            <strong>${esc(c.name)}</strong>
            <span>${esc(c.company || c.type || "Customer")}</span>
          </div>
        </div>
      </td>
      <td>${esc(c.phone || "—")}</td>
      <td>${esc(c.email || "—")}</td>
      <td>${esc(c.city || "—")}</td>
      <td>${dateFmt(c.createdAt)}</td>
      <td>
        <div class="table-actions">
          <button data-action="view-customer:${c.id}">View</button>
          <button data-action="edit-customer:${c.id}">Edit</button>
          <button data-action="delete-customer:${c.id}">Delete</button>
        </div>
      </td>
    </tr>
  `);

  return `
    ${pageHeader(
      "Customers",
      "Manage customer information and business relationships.",
      button("＋ Add Customer", "add-customer", true)
    )}

    <section class="card">
      ${searchToolbar("Search name, company, phone or email...")}

      ${table(
        ["Customer", "Phone", "Email", "City", "Added", "Actions"],
        rows,
        "Add your first customer to start managing relationships."
      )}
    </section>
  `;
}

function customerForm(id = "") {
  const c = customerById(id) || {
    name: "",
    company: "",
    phone: "",
    email: "",
    type: "Individual",
    address: "",
    city: "",
    notes: ""
  };

  openModal(
    id ? "Edit Customer" : "Add Customer",
    "Enter the customer's details.",
    `
      <form id="customerForm" data-id="${esc(id)}">
        <div class="form-grid">

          <div class="form-group full">
            <label>Customer name *</label>
            <input name="name" required value="${esc(c.name)}" placeholder="Full name">
          </div>

          <div class="form-group">
            <label>Company</label>
            <input name="company" value="${esc(c.company)}" placeholder="Company name">
          </div>

          <div class="form-group">
            <label>Customer type</label>
            <select name="type">
              <option ${c.type === "Individual" ? "selected" : ""}>Individual</option>
              <option ${c.type === "Business" ? "selected" : ""}>Business</option>
              <option ${c.type === "Student" ? "selected" : ""}>Student</option>
              <option ${c.type === "Other" ? "selected" : ""}>Other</option>
            </select>
          </div>

          <div class="form-group">
            <label>Mobile number *</label>
            <input name="phone" required value="${esc(c.phone)}" placeholder="Mobile number">
          </div>

          <div class="form-group">
            <label>Email address</label>
            <input name="email" type="email" value="${esc(c.email)}" placeholder="Email address">
          </div>

          <div class="form-group">
            <label>City</label>
            <input name="city" value="${esc(c.city)}" placeholder="City">
          </div>

          <div class="form-group">
            <label>Address</label>
            <input name="address" value="${esc(c.address)}" placeholder="Address">
          </div>

          <div class="form-group full">
            <label>Notes</label>
            <textarea name="notes" placeholder="Additional information">${esc(c.notes)}</textarea>
          </div>

        </div>

        <div class="modal-footer" style="padding:15px 0 0;margin-top:18px">
          <button type="button" class="btn" data-action="close-modal">Cancel</button>
          <button type="submit" class="btn primary">${id ? "Save Changes" : "Create Customer"}</button>
        </div>
      </form>
    `
  );
}

/* =========================================================
   6. SERVICES
   ========================================================= */

function renderServices() {
  const records = db.services.filter(s =>
    `${s.name} ${s.category} ${s.description}`
      .toLowerCase()
      .includes(searchQuery.toLowerCase())
  );

  const rows = records.map(s => `
    <tr>
      <td><strong>${esc(s.name)}</strong></td>
      <td>${esc(s.category || "General")}</td>
      <td>${money(s.price)}</td>
      <td>${esc(s.duration || "—")}</td>
      <td>${statusBadge(s.status || "Active")}</td>
      <td>
        <div class="table-actions">
          <button data-action="edit-service:${s.id}">Edit</button>
          <button data-action="delete-service:${s.id}">Delete</button>
        </div>
      </td>
    </tr>
  `);

  return `
    ${pageHeader(
      "Services",
      "Manage the services and products offered by your business.",
      button("＋ Add Service", "add-service", true)
    )}

    <section class="card">
      ${searchToolbar("Search services...")}

      ${table(
        ["Service", "Category", "Price", "Duration", "Status", "Actions"],
        rows,
        "Add services to use them when creating orders."
      )}
    </section>
  `;
}

function serviceForm(id = "") {
  const s = serviceById(id) || {
    name: "",
    category: "Digital Services",
    price: 0,
    duration: "",
    description: "",
    status: "Active"
  };

  openModal(
    id ? "Edit Service" : "Add Service",
    "Set up your service catalogue.",
    `
      <form id="serviceForm" data-id="${esc(id)}">
        <div class="form-grid">

          <div class="form-group full">
            <label>Service name *</label>
            <input name="name" required value="${esc(s.name)}" placeholder="Website development">
          </div>

          <div class="form-group">
            <label>Category</label>
            <select name="category">
              ${["Website Development","Digital Services","Portfolio Design","Data Analytics","Business Services","Other"].map(x =>
                `<option ${s.category === x ? "selected" : ""}>${x}</option>`
              ).join("")}
            </select>
          </div>

          <div class="form-group">
            <label>Price (₹) *</label>
            <input name="price" type="number" min="0" step="0.01" required value="${Number(s.price)}">
          </div>

          <div class="form-group">
            <label>Estimated duration</label>
            <input name="duration" value="${esc(s.duration)}" placeholder="1–3 days">
          </div>

          <div class="form-group">
            <label>Status</label>
            <select name="status">
              <option ${s.status === "Active" ? "selected" : ""}>Active</option>
              <option ${s.status === "Inactive" ? "selected" : ""}>Inactive</option>
            </select>
          </div>

          <div class="form-group full">
            <label>Description</label>
            <textarea name="description">${esc(s.description)}</textarea>
          </div>

        </div>

        <div class="modal-footer" style="padding:15px 0 0;margin-top:18px">
          <button type="button" class="btn" data-action="close-modal">Cancel</button>
          <button type="submit" class="btn primary">Save Service</button>
        </div>
      </form>
    `
  );
}

/* =========================================================
   7. ORDERS
   ========================================================= */

function renderOrders() {
  const records = db.orders.filter(o => {
    const c = customerById(o.customerId);
    const text = `${o.code} ${c?.name || ""} ${o.title || ""} ${o.status || ""}`;
    return text.toLowerCase().includes(searchQuery.toLowerCase());
  });

  const rows = records.map(o => `
    <tr>
      <td><strong>${esc(o.code)}</strong></td>
      <td>${esc(customerById(o.customerId)?.name || "Unknown")}</td>
      <td>${esc(o.title)}</td>
      <td>${money(o.amount)}</td>
      <td>${money(Math.max(0, orderBalance(o)))}</td>
      <td>${statusBadge(orderStatus(o))}</td>
      <td>${dateFmt(o.date)}</td>
      <td>
        <div class="table-actions">
          <button data-action="view-order:${o.id}">View</button>
          <button data-action="edit-order:${o.id}">Edit</button>
          <button data-action="delete-order:${o.id}">Delete</button>
        </div>
      </td>
    </tr>
  `);

  return `
    ${pageHeader(
      "Orders",
      "Track customer orders, service delivery and outstanding balances.",
      button("＋ Create Order", "add-order", true)
    )}

    <section class="card">
      ${searchToolbar("Search order ID, customer or service...")}

      ${table(
        ["Order ID", "Customer", "Description", "Amount", "Balance", "Status", "Date", "Actions"],
        rows,
        "Create your first customer order."
      )}
    </section>
  `;
}

function orderForm(id = "") {
  const o = orderById(id) || {
    customerId: "",
    title: "",
    amount: 0,
    date: today(),
    dueDate: "",
    status: "Pending",
    requirements: "",
    notes: ""
  };

  const customerOptions = db.customers.map(c => `
    <option value="${c.id}" ${o.customerId === c.id ? "selected" : ""}>
      ${esc(c.name)} (${esc(c.phone || "No phone")})
    </option>
  `).join("");

  openModal(
    id ? "Edit Order" : "Create Order",
    "Record a customer order or project.",
    `
      <form id="orderForm" data-id="${esc(id)}">
        <div class="form-grid">

          <div class="form-group full">
            <label>Customer *</label>
            <select name="customerId" required>
              <option value="">Select customer</option>
              ${customerOptions}
            </select>
          </div>

          <div class="form-group full">
            <label>Order / Service description *</label>
            <input name="title" required value="${esc(o.title)}" placeholder="Business website development">
          </div>

          <div class="form-group">
            <label>Order amount (₹) *</label>
            <input name="amount" type="number" min="0" step="0.01" required value="${Number(o.amount)}">
          </div>

          <div class="form-group">
            <label>Order date *</label>
            <input name="date" type="date" required value="${esc(o.date || today())}">
          </div>

          <div class="form-group">
            <label>Expected delivery</label>
            <input name="dueDate" type="date" value="${esc(o.dueDate)}">
          </div>

          <div class="form-group">
            <label>Order status</label>
            <select name="status">
              ${["Pending","In Progress","Completed","Cancelled"].map(x =>
                `<option ${o.status === x ? "selected" : ""}>${x}</option>`
              ).join("")}
            </select>
          </div>

          <div class="form-group full">
            <label>Requirements</label>
            <textarea name="requirements">${esc(o.requirements)}</textarea>
          </div>

          <div class="form-group full">
            <label>Internal notes</label>
            <textarea name="notes">${esc(o.notes)}</textarea>
          </div>

        </div>

        <div class="modal-footer" style="padding:15px 0 0;margin-top:18px">
          <button type="button" class="btn" data-action="close-modal">Cancel</button>
          <button type="submit" class="btn primary">Save Order</button>
        </div>
      </form>
    `
  );
}

/* =========================================================
   8. PAYMENTS
   ========================================================= */

function renderPayments() {
  const records = db.payments.filter(p => {
    const c = customerById(p.customerId);
    return `${p.code} ${c?.name || ""} ${p.method} ${p.status}`
      .toLowerCase()
      .includes(searchQuery.toLowerCase());
  });

  const rows = records.map(p => `
    <tr>
      <td><strong>${esc(p.code)}</strong></td>
      <td>${esc(customerById(p.customerId)?.name || "Unknown")}</td>
      <td>${esc(orderById(p.orderId)?.code || "—")}</td>
      <td>${dateFmt(p.date)}</td>
      <td><strong>${money(p.amount)}</strong></td>
      <td>${esc(p.method)}</td>
      <td>${statusBadge(p.status)}</td>
      <td>
        <div class="table-actions">
          <button data-action="edit-payment:${p.id}">Edit</button>
          <button data-action="delete-payment:${p.id}">Delete</button>
        </div>
      </td>
    </tr>
  `);

  return `
    ${pageHeader(
      "Payments",
      "Record, verify and manage customer payments.",
      button("＋ Record Payment", "add-payment", true)
    )}

    <section class="card">
      ${searchToolbar("Search payment or customer...")}

      ${table(
        ["Payment ID", "Customer", "Order", "Date", "Amount", "Method", "Status", "Actions"],
        rows,
        "Payment records will appear here."
      )}
    </section>
  `;
}

function paymentForm(id = "") {
  const p = db.payments.find(x => x.id === id) || {
    orderId: "",
    date: today(),
    amount: 0,
    method: "UPI",
    status: "Verified",
    reference: "",
    notes: ""
  };

  const options = db.orders.map(o => `
    <option value="${o.id}" ${p.orderId === o.id ? "selected" : ""}>
      ${esc(o.code)} · ${esc(customerById(o.customerId)?.name || "")} · ${money(o.amount)}
    </option>
  `).join("");

  openModal(
    id ? "Edit Payment" : "Record Payment",
    "Record a payment against an order.",
    `
      <form id="paymentForm" data-id="${esc(id)}">
        <div class="form-grid">

          <div class="form-group full">
            <label>Order *</label>
            <select name="orderId" required>
              <option value="">Select order</option>
              ${options}
            </select>
          </div>

          <div class="form-group">
            <label>Payment date *</label>
            <input name="date" type="date" required value="${esc(p.date)}">
          </div>

          <div class="form-group">
            <label>Amount (₹) *</label>
            <input name="amount" type="number" min="0.01" step="0.01" required value="${Number(p.amount)}">
          </div>

          <div class="form-group">
            <label>Payment method</label>
            <select name="method">
              ${["UPI","Bank Transfer","Cash","Card","Other"].map(x =>
                `<option ${p.method === x ? "selected" : ""}>${x}</option>`
              ).join("")}
            </select>
          </div>

          <div class="form-group">
            <label>Payment status</label>
            <select name="status">
              ${["Verified","Pending","Failed"].map(x =>
                `<option ${p.status === x ? "selected" : ""}>${x}</option>`
              ).join("")}
            </select>
          </div>

          <div class="form-group full">
            <label>Transaction reference</label>
            <input name="reference" value="${esc(p.reference)}" placeholder="UPI transaction ID or reference">
          </div>

          <div class="form-group full">
            <label>Notes</label>
            <textarea name="notes">${esc(p.notes)}</textarea>
          </div>

        </div>

        <div class="modal-footer" style="padding:15px 0 0;margin-top:18px">
          <button type="button" class="btn" data-action="close-modal">Cancel</button>
          <button type="submit" class="btn primary">Save Payment</button>
        </div>
      </form>
    `
  );
}

/* =========================================================
   COMPANY DETAILS DOCUMENTS
   ========================================================= */
const companyFields = [
  ["projectType", "Project Type"], ["client", "Client"],
  ["mobileNumber", "Mobile Number"], ["brandName", "Brand Name"],
  ["industry", "Industry"], ["location", "Location"],
  ["domain", "Domain"], ["developmentCompany", "Development Company"],
  ["projectStatus", "Project Status"], ["orderId", "Order Id"],
  ["invoiceNumber", "Invoice Number"], ["billAmount", "Bill Amount"],
  ["paymentStatus", "Payment Status"], ["paymentType", "Payment Type"],
  ["paymentDetails", "Payment Details"], ["paymentDate", "Payment Date"],
  ["documentDate", "Document Date"]
];
function renderCompanyDetails() {
  const rows = (db.companyDetails || []).map(r => `<tr>
    <td><strong>${esc(r.brandName || r.client || "Project")}</strong><small>${esc(r.client || "")}</small></td>
    <td>${esc(r.projectType || "—")}</td><td>${esc(r.invoiceNumber || "—")}</td>
    <td>${esc(r.projectStatus || "—")}</td><td>${money(r.billAmount)}</td>
    <td><div class="table-actions"><button data-action="view-company:${r.id}">View / Print</button><button data-action="edit-company:${r.id}">Edit</button><button data-action="delete-company:${r.id}">Delete</button></div></td>
  </tr>`).join("");
  return `${pageHeader("Company Details", "Create A4 project and billing documents for your clients.", button("＋ Add Company Details", "add-company", true))}
    <section class="card"><div class="card-header"><div><h3>Saved project documents</h3><p>Print or save each record as an A4 PDF.</p></div></div>
    ${table(["Brand / Client", "Project Type", "Invoice No.", "Project Status", "Bill Amount", "Actions"], rows, "Add your first company detail record.")}</section>`;
}
function companyDetailsForm(id="") {
  const r = (db.companyDetails || []).find(x => x.id === id) || {
    projectType:"",client:"",mobileNumber:"",brandName:"",industry:"",location:"",domain:"",developmentCompany:"UN Digital Hub",projectStatus:"",orderId:"",invoiceNumber:"",billAmount:"",paymentStatus:"",paymentType:"",paymentDetails:"",paymentDate:"",documentDate:today(),customerName:"",customerSignature:""
  };
  openModal(id ? "Edit Company Details" : "Add Company Details", "Enter project and payment information manually. The owner signature is added automatically.", `
    <form id="companyDetailsForm" data-id="${esc(id)}"><div class="form-grid">
      ${companyFields.map(([key,label])=>`<div class="form-group"><label>${label}</label><input name="${key}" value="${esc(r[key] || "")}" ${["paymentDate", "documentDate"].includes(key) ? 'type="date"' : ""}></div>`).join("")}
      <div class="form-group"><label>Customer Name</label><input name="customerName" value="${esc(r.customerName || r.client || "")}" placeholder="Customer name"></div>
      <div class="form-group full"><label>Customer Signature Image (optional)</label><input name="customerSignatureFile" id="companyCustomerSignature" type="file" accept="image/*"><small>Upload a scanned signature. It will appear on the left side of the printed document.</small></div>
    </div><div class="modal-footer"><button type="button" class="btn" data-action="close-modal">Cancel</button><button type="submit" class="btn primary">Save Details</button></div></form>`);
}
function showCompanyDetails(id) {
  const r=(db.companyDetails||[]).find(x=>x.id===id); if(!r) return;
  const rows=companyFields.map(([key,label])=>`<tr><th>${esc(label)}</th><td>${esc(r[key] || "")}</td></tr>`).join("");
  openModal("Company Details Document", r.brandName || r.client || "Project", `<div class="invoice-preview-actions"><button class="btn" data-action="close-modal">Close</button><button class="btn primary" data-action="print-company:${id}">Print / Download PDF</button></div>
    <div class="company-document" id="companyDocument"><h2>UN DIGITAL HUB</h2><h3>${esc((r.brandName || "PROJECT").toUpperCase())}</h3><p class="company-doc-subtitle">PROJECT & BILLING DOCUMENT</p>
    <table class="company-details-table">${rows}</table><div class="company-signature-row"><div class="company-signature customer-sign"><div class="company-sign-img">${r.customerSignature ? `<img src="${r.customerSignature}" alt="Customer signature">` : ""}</div><strong>${esc(r.customerName || r.client || "Customer")}</strong><span>Customer Signature</span></div>
    <div class="company-signature owner-sign"><div class="company-sign-img"><img src="assets/owner-signature.png" alt="UN Digital Hub owner signature"></div><strong>Jaffer Sujaudeen M</strong><span>UN Digital Hub Signature</span></div></div><div class="company-doc-footer">UN Digital Hub · ${esc(db.profile.address || "")}</div></div>`);
}
function printCompanyDetails(id) { showCompanyDetails(id); setTimeout(()=>window.print(),250); }
function readImageFile(file) { return new Promise((resolve,reject)=>{ if(!file) return resolve(""); const reader=new FileReader(); reader.onload=()=>resolve(reader.result); reader.onerror=reject; reader.readAsDataURL(file); }); }

/* =========================================================
   9. MANUAL INVOICE BUILDER
   ========================================================= */

function invoiceLineHTML(item = {}) {
  return `
    <div class="invoice-line">

      <div class="form-group">
        <label>Description *</label>
        <input class="line-description" placeholder="Enter product or service" value="${esc(item.description || "")}">
      </div>

      <div class="form-group">
        <label>Quantity</label>
        <input class="line-qty" type="number" min="0.01" step="0.01" value="${Number(item.qty ?? 1)}">
      </div>

      <div class="form-group">
        <label>Unit price (₹)</label>
        <input class="line-price" type="number" min="0" step="0.01" value="${Number(item.price || 0)}">
      </div>

      <div class="form-group">
        <label>Discount (₹)</label>
        <input class="line-discount" type="number" min="0" step="0.01" value="${Number(item.discount || 0)}">
      </div>

      <button type="button" class="invoice-remove" data-action="remove-invoice-line" aria-label="Remove line">×</button>

    </div>
  `;
}

function addInvoiceLine(item = {}) {
  const container = $("#invoiceLines");
  if (!container) return;

  container.insertAdjacentHTML("beforeend", invoiceLineHTML(item));
  calculateInvoice();
}

function getInvoiceLines() {
  return $$(".invoice-line", $("#invoiceLines")).map(line => ({
    description: $(".line-description", line).value.trim(),
    qty: Number($(".line-qty", line).value || 0),
    price: Number($(".line-price", line).value || 0),
    discount: Number($(".line-discount", line).value || 0)
  }));
}

function calculateInvoice() {
  const lines = getInvoiceLines();

  let subtotal = 0;
  let itemDiscount = 0;

  lines.forEach(line => {
    subtotal += line.qty * line.price;
    itemDiscount += line.discount;
  });

  const discount = Math.max(0, Number($("#invoiceDiscount")?.value || 0));
  const taxRate = Math.max(0, Number($("#invoiceTaxRate")?.value || 0));
  const paid = Math.max(0, Number($("#invoicePaid")?.value || 0));

  const taxable = Math.max(0, subtotal - itemDiscount - discount);
  const tax = taxable * taxRate / 100;
  const total = taxable + tax;
  const balance = total - paid;

  if ($("#invoiceSubtotal")) $("#invoiceSubtotal").textContent = money(subtotal);
  if ($("#invoiceItemDiscount")) $("#invoiceItemDiscount").textContent = money(itemDiscount);
  if ($("#invoiceTaxable")) $("#invoiceTaxable").textContent = money(taxable);
  if ($("#invoiceTax")) $("#invoiceTax").textContent = money(tax);
  if ($("#invoiceGrandTotal")) $("#invoiceGrandTotal").textContent = money(total);
  if ($("#invoiceBalance")) $("#invoiceBalance").textContent = money(balance);

  return { lines, subtotal, itemDiscount, discount, taxable, taxRate, tax, total, paid, balance };
}

function renderInvoices() {
  const records = db.invoices.filter(i => {
    const c = customerById(i.customerId);
    return `${i.number} ${c?.name || ""} ${i.status}`
      .toLowerCase()
      .includes(searchQuery.toLowerCase());
  });

  const rows = records.map(i => `
    <tr>
      <td><strong>${esc(i.number)}</strong></td>
      <td>${esc(customerById(i.customerId)?.name || "Unknown")}</td>
      <td>${dateFmt(i.date)}</td>
      <td>${money(i.total)}</td>
      <td>${money(Math.max(0, i.total - i.paidAmount))}</td>
      <td>${statusBadge(i.status)}</td>
      <td>
        <div class="table-actions">
          <button data-action="view-invoice:${i.id}">View</button>
          <button data-action="edit-invoice:${i.id}">Edit</button>
          <button data-action="delete-invoice:${i.id}">Delete</button>
        </div>
      </td>
    </tr>
  `);

  return `
    ${pageHeader(
      "Invoices",
      "Create manual invoices and manage customer billing.",
      button("＋ Create Invoice", "add-invoice", true)
    )}

    <section class="card">
      ${searchToolbar("Search invoice number or customer...")}

      ${table(
        ["Invoice", "Customer", "Date", "Total", "Balance", "Status", "Actions"],
        rows,
        "Create your first invoice."
      )}
    </section>
  `;
}

function invoiceForm(id = "") {
  const i = invoiceById(id) || {
    customerId: "",
    number: `UN-${Date.now().toString().slice(-7)}`,
    date: today(),
    dueDate: "",
    items: [{ description: "", qty: 1, price: 0, discount: 0 }],
    discount: 0,
    taxRate: Number(db.profile.taxRate || 0),
    paidAmount: 0,
    notes: "",
    reference: ""
  };

  const customerOptions = db.customers.map(c => `
    <option value="${c.id}" ${i.customerId === c.id ? "selected" : ""}>
      ${esc(c.name)} · ${esc(c.phone || "")}
    </option>
  `).join("");

  openModal(
    id ? "Edit Invoice" : "Create Invoice",
    "Enter the customer, products and prices manually.",
    `
      <form id="invoiceForm" data-id="${esc(id)}">

        <div class="form-grid">

          <div class="form-group">
            <label>Invoice number</label>
            <input name="number" required value="${esc(i.number)}">
          </div>

          <div class="form-group">
            <label>Customer *</label>
            <select name="customerId" id="invoiceCustomer" required>
              <option value="">Select customer</option>
              ${customerOptions}
            </select>
          </div>

          <div class="form-group">
            <label>Invoice date *</label>
            <input name="date" type="date" required value="${esc(i.date)}">
          </div>

          <div class="form-group">
            <label>Due date</label>
            <input name="dueDate" type="date" value="${esc(i.dueDate)}">
          </div>

          <div class="form-group full">
            <label>Reference / Purchase order number</label>
            <input name="reference" value="${esc(i.reference || "")}">
          </div>

        </div>

        <div style="display:flex;align-items:center;justify-content:space-between;margin:22px 0 12px;gap:10px">
          <strong style="font-size:13px;color:var(--secondary)">Invoice items</strong>
          <button type="button" class="btn small" data-action="add-invoice-line">＋ Add item</button>
        </div>

        <div id="invoiceLines">
          ${(i.items?.length ? i.items : [{ description: "", qty: 1, price: 0, discount: 0 }])
            .map(invoiceLineHTML).join("")}
        </div>

        <div class="form-grid" style="margin-top:18px">

          <div class="form-group">
            <label>Invoice discount (₹)</label>
            <input id="invoiceDiscount" name="discount" type="number" min="0" step="0.01" value="${Number(i.discount || 0)}">
          </div>

          <div class="form-group">
            <label>Tax rate (%)</label>
            <input id="invoiceTaxRate" name="taxRate" type="number" min="0" max="100" step="0.01" value="${Number(i.taxRate || 0)}">
          </div>

          <div class="form-group full">
            <label>Amount received (₹)</label>
            <input id="invoicePaid" name="paidAmount" type="number" min="0" step="0.01" value="${Number(i.paidAmount || 0)}">
          </div>

          <div class="form-group full">
            <label>Customer Signature Image (optional)</label>
            <input name="customerSignatureFile" id="invoiceCustomerSignature" type="file" accept="image/*">
            <small>The customer signature prints on the left. UN Digital Hub owner signature prints automatically on the right.</small>
          </div>

          <div class="form-group full">
            <label>Product Link & Details</label>
            <textarea name="notes">${esc(i.notes || "")}</textarea>
          </div>

        </div>

        <div class="invoice-totals">

          <div><span>Subtotal</span><strong id="invoiceSubtotal">₹0.00</strong></div>
          <div><span>Item discounts</span><strong id="invoiceItemDiscount">₹0.00</strong></div>
          <div><span>Invoice discount</span><strong id="invoiceDiscountDisplay">Applied above</strong></div>
          <div><span>Taxable amount</span><strong id="invoiceTaxable">₹0.00</strong></div>
          <div><span>Tax</span><strong id="invoiceTax">₹0.00</strong></div>
          <div class="grand-total"><span>Grand total</span><strong id="invoiceGrandTotal">₹0.00</strong></div>
          <div><span>Balance due</span><strong id="invoiceBalance">₹0.00</strong></div>

        </div>

        <div class="form-help" style="margin-top:12px">
          Tax is calculated using the rate entered above. Confirm the applicable tax treatment before issuing an invoice.
        </div>

        <div class="modal-footer" style="padding:15px 0 0;margin-top:18px">
          <button type="button" class="btn" data-action="close-modal">Cancel</button>
          <button type="submit" class="btn primary">Save Invoice</button>
        </div>

      </form>
    `
  );

  calculateInvoice();
}


function numberToIndianWords(value) {
  const n = Math.round((Number(value) || 0) * 100) / 100;
  const whole = Math.floor(n);
  const paise = Math.round((n - whole) * 100);
  const ones = ["","One","Two","Three","Four","Five","Six","Seven","Eight","Nine","Ten","Eleven","Twelve","Thirteen","Fourteen","Fifteen","Sixteen","Seventeen","Eighteen","Nineteen"];
  const tens = ["","","Twenty","Thirty","Forty","Fifty","Sixty","Seventy","Eighty","Ninety"];
  function underThousand(x) {
    let out = "";
    if (x >= 100) { out += ones[Math.floor(x / 100)] + " Hundred "; x %= 100; }
    if (x >= 20) { out += tens[Math.floor(x / 10)] + " "; x %= 10; }
    if (x > 0) out += ones[x] + " ";
    return out.trim();
  }
  function indian(x) {
    if (!x) return "Zero";
    const parts = [];
    const crore = Math.floor(x / 10000000); x %= 10000000;
    const lakh = Math.floor(x / 100000); x %= 100000;
    const thousand = Math.floor(x / 1000); x %= 1000;
    if (crore) parts.push(underThousand(crore) + " Crore");
    if (lakh) parts.push(underThousand(lakh) + " Lakh");
    if (thousand) parts.push(underThousand(thousand) + " Thousand");
    if (x) parts.push(underThousand(x));
    return parts.join(" ");
  }
  return `Rupees ${indian(whole)}${paise ? " and " + underThousand(paise) + " Paise" : ""} Only`;
}

function upiPaymentLink(amount, invoiceNumber) {
  const p = db.profile;
  const params = new URLSearchParams({
    pa: p.upiId || "jaffersujaudeen-3@okhdfcbank",
    pn: p.businessName || "UN Digital Hub",
    am: Math.max(0, Number(amount) || 0).toFixed(2),
    cu: "INR",
    tn: `Invoice ${invoiceNumber || ""}`.trim()
  });
  return `upi://pay?${params.toString()}`;
}

/* =========================================================
   10. INVOICE PREVIEW AND PRINT
   ========================================================= */

function showInvoice(id) {
  const i = invoiceById(id);
  if (!i) return;
  const c = customerById(i.customerId);
  const balance = Math.max(0, Number(i.total || 0) - Number(i.paidAmount || 0));
  const payLink = upiPaymentLink(balance, i.number);
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=8&data=${encodeURIComponent(payLink)}`;
  const itemRows = (i.items || []).map(item => `
    <tr>
      <td>${esc(item.description)}</td>
      <td>${Number(item.qty)}</td>
      <td>${money(item.price)}</td>
      <td>${money(item.qty * item.price - item.discount)}</td>
    </tr>`).join("");

  openModal(
    "Invoice preview",
    i.number,
    `
    <div class="invoice-preview-actions">
  <button class="btn" data-action="close-modal">Close</button>
  <button class="btn primary" data-action="print-invoice:${id}">
    Print / Save PDF
  </button>
  <button class="btn" data-action="whatsapp-invoice:${id}">
    WhatsApp
  </button>
</div>

      <div class="invoice-paper" id="invoicePaper">
        <div class="invoice-top">
          <div class="invoice-company">
            <img class="invoice-logo" src="assets/un-logo.png" alt="UN Digital Hub logo"
                 onerror="this.style.display='none'">
            <div>
              <div class="invoice-brand">${esc(db.profile.businessName || "UN DIGITAL HUB")}</div>
              <small>${esc(db.profile.tagline || "Your Digital Growth Partner")}</small>
              <div class="invoice-company-details">
                ${esc(db.profile.address || "")}<br>
                ${esc(db.profile.phone || "")}${db.profile.email ? `<br>${esc(db.profile.email)}` : ""}
              </div>
              <div class="invoice-udyam">UDYAM : ${esc(db.profile.udyamNumber || "TN-23-0077465")}</div>
            </div>
          </div>
          <div>
            <div class="invoice-title">INVOICE</div>
            <p class="invoice-number-details">
              ${esc(i.number)}<br>Date: ${dateFmt(i.date)}<br>Due: ${dateFmt(i.dueDate)}
            </p>
          </div>
        </div>

        <div class="invoice-meta">
          <div>
            <small>BILL TO</small>
            <h3>${esc(c?.name || "Customer")}</h3>
            <p>${esc(c?.company || "")}</p><p>${esc(c?.phone || "")}</p>
            <p>${esc(c?.email || "")}</p><p>${esc(c?.address || "")}</p>
          </div>
        </div>

        <div class="table-container">
          <table class="data-table invoice-items-table">
            <thead><tr><th>Description</th><th>Qty</th><th>Unit price</th><th>Line total</th></tr></thead>
            <tbody>${itemRows || '<tr><td colspan="4">No invoice items.</td></tr>'}</tbody>
          </table>
        </div>

        <div class="invoice-total">
          <div><span>Subtotal</span><strong>${money(i.subtotal)}</strong></div>
          <div><span>Item discounts</span><strong>${money(i.itemDiscount)}</strong></div>
          <div><span>Invoice discount</span><strong>${money(i.discount)}</strong></div>
          <div><span>Taxable amount</span><strong>${money(i.taxable)}</strong></div>
          <div><span>Tax (${Number(i.taxRate)}%)</span><strong>${money(i.tax)}</strong></div>
          <div class="grand"><span>Total</span><strong>${money(i.total)}</strong></div>
          <div><span>Amount received</span><strong>${money(i.paidAmount)}</strong></div>
          <div><span>Balance due</span><strong>${money(balance)}</strong></div>
        </div>

        <div class="invoice-words"><strong>Amount in words:</strong> ${esc(numberToIndianWords(i.total))}</div>

        <div class="invoice-payment-area">
          <div>
            <strong>UPI Payment</strong>
            <p>UPI ID: ${esc(db.profile.upiId || "jaffersujaudeen-3@okhdfcbank")}</p>
            <small>Mobile Number : 9487838963.</small>
            <p>Scan to pay the balance amount of <strong>${money(balance)}</strong>.</p>
            <small>Open your UPI app, scan the code and confirm payment.</small>
          </div>
          ${balance > 0 ? `<img class="invoice-qr" src="${qrUrl}" alt="UPI QR code for ${money(balance)}">` : `<div class="invoice-paid-stamp">PAID</div>`}
        </div>

      <div class="invoice-signature">
  <div class="signature-space"></div>
  <small>Signature</small>
  <strong>${esc(db.profile.ownerName || "Jaffer Sujaudeen M")}</strong>
  <span>UN Digital Hub</span>
</div>
        </div>
        <div class="invoice-thankyou">Thank you for your business.</div>
      </div>
    `,
    
  );
}
function printInvoice(id) {
  const invoice = db.invoices.find(x => x.id === id);

  if (!invoice) {
    toast("Invoice not found.", "error");
    return;
  }

  window.print();
}
function whatsappInvoice(id) {
  const i = invoiceById(id);
  if (!i) return;

  const c = customerById(i.customerId);

  if (!c?.phone) {
    toast("Add a customer mobile number first.", "error");
    return;
  }

  const phone = c.phone.replace(/\D/g, "");

  const message = [
    `Hello ${c.name},`,
    "",
    `Your invoice from ${db.profile.businessName} is ready.`,
    `Invoice: ${i.number}`,
    `Date: ${dateFmt(i.date)}`,
    `Total: ${money(i.total)}`,
    `Paid: ${money(i.paidAmount)}`,
    `Balance: ${money(Math.max(0, i.total - i.paidAmount))}`,
    `Amount in words: ${numberToIndianWords(i.total)}`,
    `UPI ID: ${db.profile.upiId || "jaffersujaudeen-3@okhdfcbank"}`,
    `Payment link: ${upiPaymentLink(Math.max(0, i.total - i.paidAmount), i.number)}`,
    "",
    "Thank you."
  ].join("\n");

  window.open(
    `https://wa.me/${phone}?text=${encodeURIComponent(message)}`,
    "_blank",
    "noopener"
  );
}

/* =========================================================
   11. EXPENSES
   ========================================================= */

function renderExpenses() {
  const records = db.expenses.filter(e =>
    `${e.description} ${e.category} ${e.method}`
      .toLowerCase()
      .includes(searchQuery.toLowerCase())
  );

  const total = db.expenses.reduce(
    (sum, e) => sum + Number(e.amount || 0),
    0
  );

  const rows = records.map(e => `
    <tr>
      <td>${dateFmt(e.date)}</td>
      <td>${esc(e.category)}</td>
      <td><strong>${esc(e.description)}</strong></td>
      <td>${money(e.amount)}</td>
      <td>${esc(e.method)}</td>
      <td>
        <div class="table-actions">
          <button data-action="edit-expense:${e.id}">Edit</button>
          <button data-action="delete-expense:${e.id}">Delete</button>
        </div>
      </td>
    </tr>
  `);

  return `
    ${pageHeader(
      "Expenses",
      "Track operating costs and business expenses.",
      button("＋ Add Expense", "add-expense", true)
    )}

    <div class="report-card" style="margin-bottom:18px">
      <h3>Total recorded expenses</h3>
      <strong>${money(total)}</strong>
    </div>

    <section class="card">
      ${searchToolbar("Search expenses...")}

      ${table(
        ["Date", "Category", "Description", "Amount", "Method", "Actions"],
        rows,
        "No expenses recorded."
      )}
    </section>
  `;
}

function expenseForm(id = "") {
  const e = db.expenses.find(x => x.id === id) || {
    date: today(),
    category: "General",
    description: "",
    amount: 0,
    method: "UPI",
    notes: ""
  };

  openModal(
    id ? "Edit Expense" : "Add Expense",
    "Record a business expense.",
    `
      <form id="expenseForm" data-id="${esc(id)}">
        <div class="form-grid">

          <div class="form-group">
            <label>Date *</label>
            <input name="date" type="date" required value="${esc(e.date)}">
          </div>

          <div class="form-group">
            <label>Category</label>
            <select name="category">
              ${["Domain","General","Software","Internet","Marketing","Travel","Office","Salary","Equipment","Other"].map(x =>
                `<option ${e.category === x ? "selected" : ""}>${x}</option>`
              ).join("")}
            </select>
          </div>

          <div class="form-group full">
            <label>Description *</label>
            <input name="description" required value="${esc(e.description)}">
          </div>

          <div class="form-group">
            <label>Amount (₹) *</label>
            <input name="amount" type="number" min="0.01" step="0.01" required value="${Number(e.amount)}">
          </div>

          <div class="form-group">
            <label>Payment method</label>
            <select name="method">
              ${["UPI","Cash","Bank Transfer","Card","Other"].map(x =>
                `<option ${e.method === x ? "selected" : ""}>${x}</option>`
              ).join("")}
            </select>
          </div>

          <div class="form-group full">
            <label>Notes</label>
            <textarea name="notes">${esc(e.notes)}</textarea>
          </div>

        </div>

        <div class="modal-footer" style="padding:15px 0 0;margin-top:18px">
          <button type="button" class="btn" data-action="close-modal">Cancel</button>
          <button type="submit" class="btn primary">Save Expense</button>
        </div>
      </form>
    `
  );
}

/* =========================================================
   12. REPORTS
   ========================================================= */

function renderReports() {
  const revenue = db.payments
    .filter(p => p.status === "Verified")
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);

  const expenses = db.expenses.reduce(
    (sum, e) => sum + Number(e.amount || 0),
    0
  );

  const outstanding = db.orders.reduce(
    (sum, o) => sum + Math.max(0, orderBalance(o)),
    0
  );

  const monthly = {};

  db.payments
    .filter(p => p.status === "Verified")
    .forEach(p => {
      const month = String(p.date || "").slice(0, 7);
      if (!month) return;
      monthly[month] = (monthly[month] || 0) + Number(p.amount || 0);
    });

  const monthlyRows = Object.entries(monthly)
    .sort((a, b) => b[0].localeCompare(a[0]))
    .slice(0, 12)
    .map(([month, amount]) => `
      <tr>
        <td>${esc(month)}</td>
        <td>${money(amount)}</td>
      </tr>
    `);

  return `
    ${pageHeader(
      "Reports",
      "Review your recorded business performance."
    )}

    <div class="stats-grid">

      <div class="report-card">
        <h3>Verified Payments</h3>
        <strong>${money(revenue)}</strong>
      </div>

      <div class="report-card">
        <h3>Total Expenses</h3>
        <strong>${money(expenses)}</strong>
      </div>

      <div class="report-card">
        <h3>Outstanding</h3>
        <strong>${money(outstanding)}</strong>
      </div>

      <div class="report-card">
        <h3>Net Cash Difference</h3>
        <strong>${money(revenue - expenses)}</strong>
      </div>

    </div>

    <div class="dashboard-grid">

      <section class="card">
        <div class="card-header">
          <h3>Monthly Payment Summary</h3>
          <button class="btn small" data-action="export:payments">Export CSV</button>
        </div>

        ${table(
          ["Month", "Verified Payments"],
          monthlyRows,
          "No verified payments yet."
        )}
      </section>

      <section class="card">
        <div class="card-header">
          <h3>Business Records</h3>
        </div>

        <div class="progress-row">
          <div class="progress-info"><strong>Customers</strong><span>${db.customers.length}</span></div>
        </div>

        <div class="progress-row">
          <div class="progress-info"><strong>Services</strong><span>${db.services.length}</span></div>
        </div>

        <div class="progress-row">
          <div class="progress-info"><strong>Orders</strong><span>${db.orders.length}</span></div>
        </div>

        <div class="progress-row">
          <div class="progress-info"><strong>Invoices</strong><span>${db.invoices.length}</span></div>
        </div>

        <div class="progress-row">
          <div class="progress-info"><strong>Expenses</strong><span>${db.expenses.length}</span></div>
        </div>
      </section>

    </div>

    <p class="form-help" style="margin-top:15px">
      Reports use the records entered in this CRM. They are management summaries, not audited financial statements.
    </p>
  `;
}

/* =========================================================
   13. SETTINGS
   ========================================================= */

function renderSettings() {
  const p = db.profile;

  return `
    ${pageHeader(
      "Settings",
      "Manage your business profile, invoice details and data backups."
    )}

    <div class="settings-layout">

      <div class="card settings-nav">
        <button class="active" type="button">Business Profile</button>
        <button type="button" data-action="settings-backup">Backup & Restore</button>
        <button type="button" data-action="settings-data">Data Management</button>
      </div>

      <div class="card">

        <div class="card-header">
          <div>
            <h3>Business Profile</h3>
            <p>These details appear on your invoices.</p>
          </div>
        </div>

        <form id="settingsForm">

          <div class="form-grid">

            <div class="form-group full">
              <label>Business name *</label>
              <input name="businessName" required value="${esc(p.businessName)}">
            </div>

            <div class="form-group full">
              <label>Tagline</label>
              <input name="tagline" value="${esc(p.tagline)}">
            </div>

            <div class="form-group">
              <label>Business phone</label>
              <input name="phone" value="${esc(p.phone)}">
            </div>

            <div class="form-group">
              <label>Business email</label>
              <input name="email" type="email" value="${esc(p.email)}">
            </div>

            <div class="form-group full">
              <label>Business address</label>
              <textarea name="address">${esc(p.address)}</textarea>
            </div>

            <div class="form-group">
              <label>Website</label>
              <input name="website" value="${esc(p.website)}">
            </div>

            <div class="form-group">
              <label>Default tax rate (%)</label>
              <input name="taxRate" type="number" min="0" max="100" step="0.01" value="${Number(p.taxRate)}">
            </div>

            <div class="form-section-title">Invoice authorisation</div>
            <div class="form-group">
              <label>Udyam Registration Number</label>
              <input name="udyamNumber" value="${esc(p.udyamNumber || "UDYAM-TN-23-0077465")}">
            </div>
            <div class="form-group">
              <label>Authorised by</label>
              <input name="authorisedBy" value="${esc(p.authorisedBy || "M. Jaffer Sujaudeen")}">
            </div>
            <div class="form-group">
              <label>Owner name</label>
              <input name="ownerName" value="${esc(p.ownerName || "Jaffer Sujaudeen M")}">
            </div>

            <div class="form-section-title">Payment details</div>

            <div class="form-group">
              <label>UPI ID</label>
              <input name="upiId" value="${esc(p.upiId)}">
            </div>

            <div class="form-group">
              <label>Account holder</label>
              <input name="accountName" value="${esc(p.accountName)}">
            </div>

            <div class="form-group">
              <label>Bank name</label>
              <input name="bankName" value="${esc(p.bankName)}">
            </div>

            <div class="form-group">
              <label>Account number</label>
              <input name="accountNumber" value="${esc(p.accountNumber)}">
            </div>

            <div class="form-group">
              <label>IFSC code</label>
              <input name="ifsc" value="${esc(p.ifsc)}">
            </div>

            <div class="form-group full">
              <label>Invoice footer note</label>
              <textarea name="invoiceNote">${esc(p.invoiceNote)}</textarea>
            </div>

          </div>

          <div style="display:flex;justify-content:flex-end;margin-top:20px">
            <button type="submit" class="btn primary">Save Business Profile</button>
          </div>

        </form>

        <hr style="border:0;border-top:1px solid var(--border);margin:25px 0">

        <h3 style="font-size:13px;margin-bottom:12px">Backup & Restore</h3>

        <p class="form-help" style="margin-bottom:14px">
          Download your CRM records as a JSON backup. Store the backup in a safe location.
        </p>

        <div class="page-actions">
          <button class="btn primary" data-action="backup">Download Backup</button>
          <button class="btn" data-action="import-backup">Restore Backup</button>
          <button class="btn" data-action="export:customers">Export Customers CSV</button>
        </div>

        <hr style="border:0;border-top:1px solid var(--border);margin:25px 0">

        <h3 style="font-size:13px;margin-bottom:10px">Data storage</h3>

        <p class="form-help">
          Your current CRM records are stored in this browser's local storage. Clearing browser data or changing devices does not transfer your records. Export backups regularly.
        </p>

        <button class="btn danger" style="margin-top:16px" data-action="reset-data">
          Reset All CRM Data
        </button>

      </div>
    </div>
  `;
}

/* =========================================================
   14. MAIN RENDER FUNCTION
   ========================================================= */

function render() {
  setActivePage(currentPage);

  const app = $("#app");
  if (!app) return;

  const pages = {
    dashboard: renderDashboard,
    customers: renderCustomers,
    services: renderServices,
    orders: renderOrders,
    payments: renderPayments,
    invoices: renderInvoices,
    company: renderCompanyDetails,
    expenses: renderExpenses,
    reports: renderReports,
    settings: renderSettings
  };

  const pageRenderer = pages[currentPage] || renderDashboard;

  app.innerHTML = pageRenderer();

  const businessName = $("#sidebarBusinessName");
  if (businessName) {
    businessName.textContent = db.profile.businessName || "UN Digital Hub";
  }

  const search = $("#tableSearch");
  if (search) {
    search.addEventListener("input", event => {
      searchQuery = event.target.value;
      const position = event.target.selectionStart;
      const value = event.target.value;
      render();
      const newSearch = $("#tableSearch");
      if (newSearch) {
        newSearch.focus();
        newSearch.setSelectionRange(position, position);
      }
    });
  }
}

/* =========================================================
   15. FORM SUBMISSION
   ========================================================= */

function formDataObject(form) {
  return Object.fromEntries(new FormData(form).entries());
}

document.addEventListener("submit", async event => {
  const form = event.target;

  if (form.id === "customerForm") {
    event.preventDefault();

    const data = formDataObject(form);
    const id = form.dataset.id;

    if (id) {
      const existing = customerById(id);
      if (existing) Object.assign(existing, data);
    } else {
      db.customers.push({
        id: uid(),
        ...data,
        createdAt: today()
      });
    }

    saveDB();
    closeModal();
    render();
    toast(id ? "Customer updated." : "Customer added.");
  }

  if (form.id === "serviceForm") {
    event.preventDefault();

    const data = formDataObject(form);
    const id = form.dataset.id;

    data.price = Number(data.price);

    if (id) {
      const existing = serviceById(id);
      if (existing) Object.assign(existing, data);
    } else {
      db.services.push({
        id: uid(),
        ...data,
        createdAt: today()
      });
    }

    saveDB();
    closeModal();
    render();
    toast("Service saved.");
  }

  if (form.id === "orderForm") {
    event.preventDefault();

    const data = formDataObject(form);
    const id = form.dataset.id;

    data.amount = Number(data.amount);

    if (id) {
      const existing = orderById(id);
      if (existing) Object.assign(existing, data);
    } else {
      db.orders.push({
        id: uid(),
        code: "ORD-" + Date.now().toString().slice(-7),
        ...data,
        createdAt: new Date().toISOString()
      });
    }

    saveDB();
    closeModal();
    render();
    toast("Order saved.");
  }

  if (form.id === "paymentForm") {
    event.preventDefault();

    const data = formDataObject(form);
    const order = orderById(data.orderId);

    if (!order) {
      toast("Select a valid order.", "error");
      return;
    }

    data.amount = Number(data.amount);
    data.customerId = order.customerId;

    const id = form.dataset.id;

    if (id) {
      const existing = db.payments.find(x => x.id === id);
      if (existing) Object.assign(existing, data);
    } else {
      db.payments.push({
        id: uid(),
        code: "PAY-" + Date.now().toString().slice(-7),
        ...data,
        createdAt: new Date().toISOString()
      });
    }

    saveDB();
    closeModal();
    render();
    toast("Payment saved.");
  }

  if (form.id === "companyDetailsForm") {
    event.preventDefault();
    const data = formDataObject(form);
    const signatureFile = $("#companyCustomerSignature")?.files?.[0];
    data.customerSignature = signatureFile ? await readImageFile(signatureFile) : ((db.companyDetails || []).find(x=>x.id===form.dataset.id)?.customerSignature || "");
    delete data.customerSignatureFile;
    const id=form.dataset.id;
    if(id) { const existing=(db.companyDetails||[]).find(x=>x.id===id); if(existing) Object.assign(existing,data); }
    else { db.companyDetails=db.companyDetails||[]; db.companyDetails.push({id:uid(),...data,createdAt:new Date().toISOString()}); }
    saveDB(); closeModal(); currentPage="company"; render(); toast("Company details saved.");
  }

  if (form.id === "invoiceForm") {
    event.preventDefault();

    const data = formDataObject(form);
    const totals = calculateInvoice();

    if (!data.customerId) {
      toast("Select a customer.", "error");
      return;
    }

    if (!totals.lines.length || totals.lines.some(x =>
      !x.description || x.qty <= 0 || x.price < 0 || x.discount < 0
    )) {
      toast("Check all invoice items and quantities.", "error");
      return;
    }

    if (totals.lines.some(x => x.discount > x.qty * x.price)) {
      toast("An item discount exceeds its line amount.", "error");
      return;
    }

    if (totals.discount > totals.subtotal - totals.itemDiscount) {
      toast("Invoice discount exceeds the remaining subtotal.", "error");
      return;
    }

    if (totals.paid > totals.total) {
      toast("Amount received cannot exceed the invoice total.", "error");
      return;
    }

    const signatureFile = $("#invoiceCustomerSignature")?.files?.[0];
    if (signatureFile) data.customerSignature = await readImageFile(signatureFile);
    else if (form.dataset.id) data.customerSignature = invoiceById(form.dataset.id)?.customerSignature || "";
    data.customerName = customerById(data.customerId)?.name || "";
    delete data.customerSignatureFile;
    data.items = totals.lines;
    data.subtotal = totals.subtotal;
    data.itemDiscount = totals.itemDiscount;
    data.discount = totals.discount;
    data.taxable = totals.taxable;
    data.taxRate = totals.taxRate;
    data.tax = totals.tax;
    data.total = totals.total;
    data.paidAmount = totals.paid;

    data.status = totals.balance <= 0 ? "Paid" :
      totals.paid > 0 ? "Partially Paid" : "Pending";

    const id = form.dataset.id;

    if (id) {
      const existing = invoiceById(id);
      if (existing) Object.assign(existing, data);
    } else {
      db.invoices.push({
        id: uid(),
        ...data,
        createdAt: new Date().toISOString()
      });
    }

    saveDB();
    closeModal();
    render();
    toast("Invoice saved successfully.");
  }

  if (form.id === "expenseForm") {
    event.preventDefault();

    const data = formDataObject(form);
    data.amount = Number(data.amount);

    const id = form.dataset.id;

    if (id) {
      const existing = db.expenses.find(x => x.id === id);
      if (existing) Object.assign(existing, data);
    } else {
      db.expenses.push({
        id: uid(),
        ...data,
        createdAt: new Date().toISOString()
      });
    }

    saveDB();
    closeModal();
    render();
    toast("Expense saved.");
  }

  if (form.id === "settingsForm") {
    event.preventDefault();

    const data = formDataObject(form);
    data.taxRate = Number(data.taxRate || 0);

    db.profile = {
      ...db.profile,
      ...data
    };

    saveDB();
    render();
    toast("Business profile updated.");
  }
});

/* =========================================================
   16. INVOICE ITEM EVENTS
   ========================================================= */

document.addEventListener("input", event => {
  if (
    event.target.closest("#invoiceLines") ||
    ["invoiceDiscount", "invoiceTaxRate", "invoicePaid"].includes(event.target.id)
  ) {
    calculateInvoice();
  }
});

/* =========================================================
   17. BUTTON ACTIONS
   ========================================================= */

document.addEventListener("click", event => {
  const actionButton = event.target.closest("[data-action]");
  const pageButton = event.target.closest("[data-page]");

  if (actionButton) {
    const action = actionButton.dataset.action;

    if (action === "close-modal") {
      closeModal();
      return;
    }

    if (action === "add-customer") customerForm();
    if (action === "add-service") serviceForm();
    if (action === "add-order") orderForm();
    if (action === "add-payment") paymentForm();
    if (action === "add-invoice") invoiceForm();
    if (action === "add-company") companyDetailsForm();
    if (action === "add-expense") expenseForm();

    if (action === "add-invoice-line") addInvoiceLine();

    if (action === "remove-invoice-line") {
      const line = actionButton.closest(".invoice-line");
      const container = $("#invoiceLines");

      if (container.children.length > 1) {
        line.remove();
        calculateInvoice();
      } else {
        toast("An invoice must contain at least one line.", "warning");
      }
    }

    if (action.startsWith("view-customer:")) {
      showCustomer(action.split(":")[1]);
    }

    if (action.startsWith("edit-customer:")) {
      customerForm(action.split(":")[1]);
    }

    if (action.startsWith("delete-customer:")) {
      deleteRecord("customers", action.split(":")[1], "customer");
    }

    if (action.startsWith("edit-service:")) {
      serviceForm(action.split(":")[1]);
    }

    if (action.startsWith("delete-service:")) {
      deleteRecord("services", action.split(":")[1], "service");
    }

    if (action.startsWith("view-order:")) {
      showOrder(action.split(":")[1]);
    }

    if (action.startsWith("edit-order:")) {
      orderForm(action.split(":")[1]);
    }

    if (action.startsWith("delete-order:")) {
      deleteRecord("orders", action.split(":")[1], "order");
    }

    if (action.startsWith("edit-payment:")) {
      paymentForm(action.split(":")[1]);
    }

    if (action.startsWith("delete-payment:")) {
      deleteRecord("payments", action.split(":")[1], "payment");
    }

    if (action.startsWith("view-company:")) showCompanyDetails(action.split(":")[1]);
    if (action.startsWith("edit-company:")) companyDetailsForm(action.split(":")[1]);
    if (action.startsWith("delete-company:")) { const id=action.split(":")[1]; if(confirm("Delete this company details record?")){ db.companyDetails=(db.companyDetails||[]).filter(x=>x.id!==id); saveDB(); render(); toast("Company details deleted."); } }
    if (action.startsWith("print-company:")) { const id=action.split(":")[1]; const r=(db.companyDetails||[]).find(x=>x.id===id); if(r){ showCompanyDetails(id); setTimeout(()=>window.print(),300); } }

    if (action.startsWith("view-invoice:")) {
      showInvoice(action.split(":")[1]);
    }

    if (action.startsWith("edit-invoice:")) {
      invoiceForm(action.split(":")[1]);
    }

    if (action.startsWith("delete-invoice:")) {
      deleteRecord("invoices", action.split(":")[1], "invoice");
    }

    if (action.startsWith("print-invoice:")) {
      printInvoice(action.split(":")[1]);
    }

    if (action.startsWith("whatsapp-invoice:")) {
      whatsappInvoice(action.split(":")[1]);
    }

    if (action.startsWith("edit-expense:")) {
      expenseForm(action.split(":")[1]);
    }

    if (action.startsWith("delete-expense:")) {
      deleteRecord("expenses", action.split(":")[1], "expense");
    }

    if (action.startsWith("export:")) {
      exportCSV(action.split(":")[1]);
    }

    if (action === "backup") downloadBackup();
    if (action === "import-backup") $("#backupFile")?.click();

    if (action === "reset-data") {
      if (confirm("Permanently delete all CRM records from this browser? Download a backup first if needed.")) {
        db = defaultDB();
        saveDB();
        closeModal();
        render();
        toast("CRM data reset.");
      }
    }

    if (action === "settings-backup") {
      $("#backupFile")?.click();
    }

    if (action === "settings-data") {
      toast("Your CRM data is stored in this browser.");
    }

    return;
  }

  if (pageButton) {
    const page = pageButton.dataset.page;

    if (page) {
      closeModal();
      setActivePage(page);
      render();
    }
  }
});

/* =========================================================
   18. CUSTOMER DETAIL
   ========================================================= */

function showCustomer(id) {
  const c = customerById(id);
  if (!c) return;

  const orders = db.orders.filter(o => o.customerId === id);
  const paid = orders.reduce((sum, o) => sum + paidForOrder(o), 0);
  const due = orders.reduce((sum, o) => sum + Math.max(0, orderBalance(o)), 0);

  openModal(
    "Customer details",
    c.name,
    `
      <div class="detail-header">
        <div style="display:flex;align-items:center;gap:12px">
          <div class="person-avatar">${esc(initials(c.name))}</div>
          <div>
            <h2>${esc(c.name)}</h2>
            <p>${esc(c.company || c.type || "Customer")}</p>
          </div>
        </div>
      </div>

      <div class="detail-grid">
        <div class="detail-stat">
          <span>Total orders</span>
          <strong>${orders.length}</strong>
        </div>
        <div class="detail-stat">
          <span>Payments received</span>
          <strong>${money(paid)}</strong>
        </div>
        <div class="detail-stat">
          <span>Outstanding</span>
          <strong>${money(due)}</strong>
        </div>
      </div>

      <div class="form-grid">
        <div><span class="text-muted">Phone</span><p>${esc(c.phone)}</p></div>
        <div><span class="text-muted">Email</span><p>${esc(c.email || "—")}</p></div>
        <div><span class="text-muted">City</span><p>${esc(c.city || "—")}</p></div>
        <div><span class="text-muted">Type</span><p>${esc(c.type || "—")}</p></div>
        <div class="form-group full"><label>Address</label><p>${esc(c.address || "—")}</p></div>
        <div class="form-group full"><label>Notes</label><p>${esc(c.notes || "—")}</p></div>
      </div>
    `,
    `
      <button class="btn" data-action="close-modal">Close</button>
      <button class="btn primary" data-action="edit-customer:${id}">Edit Customer</button>
    `
  );
}

/* =========================================================
   19. ORDER DETAIL
   ========================================================= */

function showOrder(id) {
  const o = orderById(id);
  if (!o) return;

  const c = customerById(o.customerId);

  openModal(
    "Order details",
    o.code,
    `
      <div class="detail-grid">
        <div class="detail-stat"><span>Order amount</span><strong>${money(o.amount)}</strong></div>
        <div class="detail-stat"><span>Paid</span><strong>${money(paidForOrder(o))}</strong></div>
        <div class="detail-stat"><span>Balance</span><strong>${money(Math.max(0, orderBalance(o)))}</strong></div>
      </div>

      <div class="form-grid">
        <div><span class="text-muted">Customer</span><p>${esc(c?.name || "Unknown")}</p></div>
        <div><span class="text-muted">Order status</span><p>${statusBadge(orderStatus(o))}</p></div>
        <div><span class="text-muted">Order date</span><p>${dateFmt(o.date)}</p></div>
        <div><span class="text-muted">Expected delivery</span><p>${dateFmt(o.dueDate)}</p></div>
        <div class="form-group full"><label>Description</label><p>${esc(o.title)}</p></div>
        <div class="form-group full"><label>Requirements</label><p>${esc(o.requirements || "—")}</p></div>
        <div class="form-group full"><label>Notes</label><p>${esc(o.notes || "—")}</p></div>
      </div>
    `,
    `
      <button class="btn" data-action="close-modal">Close</button>
      <button class="btn primary" data-action="edit-order:${id}">Edit Order</button>
    `
  );
}

/* =========================================================
   20. DELETE RECORDS
   ========================================================= */

function deleteRecord(collection, id, label) {
  if (!confirm(`Delete this ${label}? This action cannot be undone.`)) return;

  db[collection] = db[collection].filter(x => x.id !== id);

  saveDB();
  closeModal();
  render();

  toast(`${label.charAt(0).toUpperCase() + label.slice(1)} deleted.`);
}

/* =========================================================
   21. CSV EXPORT
   ========================================================= */

function exportCSV(type) {
  const columns = {
    customers: {
      name: "customers",
      headers: ["Name", "Company", "Phone", "Email", "Type", "City", "Address"],
      rows: db.customers.map(c => [c.name, c.company, c.phone, c.email, c.type, c.city, c.address])
    },

    services: {
      name: "services",
      headers: ["Service", "Category", "Price", "Duration", "Status"],
      rows: db.services.map(s => [s.name, s.category, s.price, s.duration, s.status])
    },

    orders: {
      name: "orders",
      headers: ["Order", "Customer", "Description", "Date", "Amount", "Paid", "Balance", "Status"],
      rows: db.orders.map(o => [
        o.code,
        customerById(o.customerId)?.name,
        o.title,
        o.date,
        o.amount,
        paidForOrder(o),
        Math.max(0, orderBalance(o)),
        orderStatus(o)
      ])
    },

    payments: {
      name: "payments",
      headers: ["Payment", "Customer", "Order", "Date", "Amount", "Method", "Status"],
      rows: db.payments.map(p => [
        p.code,
        customerById(p.customerId)?.name,
        orderById(p.orderId)?.code,
        p.date,
        p.amount,
        p.method,
        p.status
      ])
    },

    invoices: {
      name: "invoices",
      headers: ["Invoice", "Customer", "Date", "Total", "Paid", "Balance", "Status"],
      rows: db.invoices.map(i => [
        i.number,
        customerById(i.customerId)?.name,
        i.date,
        i.total,
        i.paidAmount,
        Math.max(0, i.total - i.paidAmount),
        i.status
      ])
    },

    expenses: {
      name: "expenses",
      headers: ["Date", "Category", "Description", "Amount", "Method"],
      rows: db.expenses.map(e => [e.date, e.category, e.description, e.amount, e.method])
    }
  };

  const selected = columns[type];

  if (!selected) {
    toast("Unknown export category.", "error");
    return;
  }

  const csvCell = value =>
    `"${String(value ?? "").replace(/"/g, '""')}"`;

  const content = [
    selected.headers,
    ...selected.rows
  ].map(row => row.map(csvCell).join(",")).join("\r\n");

  const blob = new Blob(["\uFEFF" + content], {
    type: "text/csv;charset=utf-8;"
  });

  downloadBlob(blob, `un-digital-hub-${selected.name}-${today()}.csv`);

  toast("CSV file downloaded.");
}

/* =========================================================
   22. BACKUP AND RESTORE
   ========================================================= */

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");

  a.href = url;
  a.download = filename;

  document.body.appendChild(a);
  a.click();
  a.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function downloadBackup() {
  const backup = {
    application: "UN Digital Hub CRM",
    version: 1,
    exportedAt: new Date().toISOString(),
    data: db
  };

  const blob = new Blob(
    [JSON.stringify(backup, null, 2)],
    { type: "application/json" }
  );

  downloadBlob(blob, `un-digital-hub-backup-${today()}.json`);

  toast("Backup downloaded.");
}

function importBackup(file) {
  if (!file) return;

  const reader = new FileReader();

  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      const incoming = parsed.data || parsed;

      const required = [
        "customers",
        "services",
        "orders",
        "payments",
        "invoices",
        "expenses"
      ];

      if (!required.every(key => Array.isArray(incoming[key]))) {
        toast("This backup file is not valid.", "error");
        return;
      }

      if (!confirm("Restore this backup? Your current CRM data will be replaced.")) {
        return;
      }

      const defaults = defaultDB();

      db = {
        ...defaults,
        ...incoming,
        profile: {
          ...defaults.profile,
          ...(incoming.profile || {})
        }
      };

      if (!saveDB()) return;

      closeModal();
      render();
      toast("Backup restored successfully.");

    } catch (error) {
      console.error(error);
      toast("Unable to read this backup file.", "error");
    }
  };

  reader.readAsText(file);
}

document.addEventListener("change", event => {
  if (event.target.id === "backupFile") {
    importBackup(event.target.files?.[0]);
    event.target.value = "";
  }
});

/* =========================================================
   23. STORAGE SYNCHRONISATION
   ========================================================= */

window.addEventListener("storage", event => {
  if (event.key === DB_KEY) {
    db = loadDB();
    render();
    toast("CRM data refreshed from another browser tab.");
  }
});

/* =========================================================
   24. INITIALISE APPLICATION
   ========================================================= */

function initialiseCRM() {
  const year = $("#footerYear");
  if (year) year.textContent = new Date().getFullYear();

  const date = $("#topbarDate");
  if (date) {
    date.textContent = new Date().toLocaleDateString("en-IN", {
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  }

  render();

  console.log("UN Digital Hub CRM initialised.");
}

initialiseCRM();
