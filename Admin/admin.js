
/* ================= VARIABLES ================= */

const loginPage = document.getElementById("loginPage");
const dashboard = document.getElementById("dashboard");
const ordersTable = document.getElementById("ordersTable");

const API_URL = "https://mahakali-food-store.onrender.com";

let currentFilter = "all";
let orders = [];

let appliedFromDate = "";
let appliedToDate = "";

let analysisAppliedFromDate = "";
let analysisAppliedToDate = "";

let salesTrendChart = null;
let orderStatusChart = null;
let topProductsChart = null;
let productRevenueChart = null;

let activeMainSection = "dashboard";
let lastOrdersSignature = "";

// Product selling prices
const productPrices = {
    "Burger": 100,
    "Pizza": 150,
    "Cold Drink": 60,
    "French Fries": 80,
    "Pasta": 120,
    "Sandwich": 90
};


/* ================= THEME MANAGEMENT ================= */

function getCurrentTheme() {

    return document.body.classList.contains("light-mode")
        ? "light"
        : "dark";

}


function updateThemeIcon() {

    const themeIcon = document.getElementById("adminThemeIcon");
    const themeToggle = document.getElementById("adminThemeToggle");

    if (!themeIcon) return;

    const isLight = getCurrentTheme() === "light";

    themeIcon.className = isLight
        ? "fa-solid fa-moon"
        : "fa-solid fa-sun";

    if (themeToggle) {

        themeToggle.setAttribute(
            "aria-label",
            isLight ? "Switch to night mode" : "Switch to day mode"
        );

        themeToggle.setAttribute(
            "title",
            isLight ? "Switch to Night Mode" : "Switch to Day Mode"
        );

    }

}


function applyTheme(theme) {

    const isLight = theme === "light";

    document.body.classList.toggle("light-mode", isLight);

    localStorage.setItem(
        "mahakali-theme",
        isLight ? "light" : "dark"
    );

    updateThemeIcon();

    updateAllChartThemes();

}


function toggleTheme() {

    const nextTheme = getCurrentTheme() === "dark"
        ? "light"
        : "dark";

    applyTheme(nextTheme);

}


function initializeTheme() {

    const savedTheme = localStorage.getItem("mahakali-theme");

    applyTheme(
        savedTheme === "light" ? "light" : "dark"
    );

}


/* ================= CHART THEME COLORS ================= */

function getChartThemeColors() {

    const isLight = getCurrentTheme() === "light";

    return {

        text: isLight ? "#786b5b" : "#c8bdac",

        grid: isLight ? "#e9d8bd" : "#393126",

        accent: isLight ? "#bd792b" : "#e3ad58",

        accentFill: isLight
            ? "rgba(189,121,43,0.15)"
            : "rgba(227,173,88,0.15)",

        green: "#4caf50",

        pending: "#e3ad58"

    };

}


function updateAllChartThemes() {

    const charts = [
        salesTrendChart,
        orderStatusChart,
        topProductsChart,
        productRevenueChart
    ];

    const colors = getChartThemeColors();

    charts.forEach(chart => {

        if (!chart) return;

        if (chart.options.plugins?.legend?.labels) {

            chart.options.plugins.legend.labels.color = colors.text;

        }

        if (chart.options.scales) {

            Object.values(chart.options.scales).forEach(scale => {

                if (scale.ticks) {
                    scale.ticks.color = colors.text;
                }

                if (scale.grid && scale.grid.display !== false) {
                    scale.grid.color = colors.grid;
                }

            });

        }

        chart.update("none");

    });

}


/* ================= CUSTOM POPUP ================= */

function showPopup(title, message, callback = null) {

    const popupOverlay = document.getElementById("popupOverlay");
    const popupTitle = document.getElementById("popupTitle");
    const popupMessage = document.getElementById("popupMessage");

    const popupOk = document.getElementById("popupOk");
    const popupCancel = document.getElementById("popupCancel");

    popupTitle.innerText = title;
    popupMessage.innerText = message;

    popupOverlay.style.display = "flex";

    popupOk.onclick = null;
    popupCancel.onclick = null;

    popupOk.onclick = () => {

        popupOverlay.style.display = "none";

        if (callback) {
            callback();
        }

    };

    popupCancel.onclick = () => {

        popupOverlay.style.display = "none";

    };

}


/* ================= LOADING ================= */

function showLoading() {

    document.getElementById("loadingOverlay").style.display = "flex";

}


function hideLoading() {

    document.getElementById("loadingOverlay").style.display = "none";

}


/* ================= LOGIN ================= */

function loginAdmin() {

    const username =
        document.getElementById("username").value.trim();

    const password =
        document.getElementById("password").value.trim();

    if (username === "" || password === "") {

        showPopup(
            "Missing Fields",
            "Please enter username and password"
        );

        return;

    }

    if (
        username === "Vinay Tiwari" &&
        password === "1234"
    ) {

        showPopup(
            "Login Success 🎉",
            "Welcome Back Admin",
            async () => {

                loginPage.style.display = "none";
                dashboard.style.display = "block";

                await fetchOrders();

            }
        );

    } else {

        showPopup(
            "Login Failed",
            "Invalid Username or Password"
        );

    }

}


/* ================= LOGOUT ================= */

function logoutAdmin() {

    showPopup(
        "Logout",
        "Are you sure you want to logout?",
        () => {

            dashboard.style.display = "none";
            loginPage.style.display = "flex";

            document.getElementById("username").value = "";
            document.getElementById("password").value = "";

        }
    );

}


/* ================= MAIN SECTION TABS ================= */

function showMainSection(section) {

    activeMainSection = section;

    const dashboardSection =
        document.getElementById("dashboardSection");

    const analysisSection =
        document.getElementById("analysisSection");

    const dashboardTab =
        document.getElementById("dashboardTab");

    const analysisTab =
        document.getElementById("analysisTab");

    if (section === "dashboard") {

        dashboardSection.classList.remove("section-hidden");
        analysisSection.classList.add("section-hidden");

        dashboardTab.classList.add("active");
        analysisTab.classList.remove("active");

        loadOrders();

    } else {

        dashboardSection.classList.add("section-hidden");
        analysisSection.classList.remove("section-hidden");

        dashboardTab.classList.remove("active");
        analysisTab.classList.add("active");

        updateAnalysis();

    }

}


/* ================= FETCH ORDERS ================= */

async function fetchOrders(silent = false) {

    try {

        const response = await fetch(`${API_URL}/api/orders`);

        if (!response.ok) {
            throw new Error("Unable to fetch orders");
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
            throw new Error("Invalid orders response");
        }

        orders = data;

        const newSignature = JSON.stringify(orders);

        if (newSignature !== lastOrdersSignature) {

            lastOrdersSignature = newSignature;

            loadOrders();

            if (activeMainSection === "analysis") {
                updateAnalysis();
            }

        }

    } catch (error) {

        console.log(error);

        if (!silent) {

            showPopup(
                "Server Error",
                "Unable to fetch orders"
            );

        }

    }

}


/* ================= AUTO REFRESH ================= */

setInterval(() => {

    if (dashboard.style.display === "block") {

        fetchOrders(true);

    }

}, 5000);


/* ================= DATE HELPER ================= */

function parseOrderDate(dateValue) {

    if (!dateValue) {
        return null;
    }

    const value = String(dateValue).trim();

    let date;

    if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(value)) {

        date = new Date(value.replace(" ", "T"));

    } else {

        date = new Date(value);

    }

    if (isNaN(date.getTime())) {
        return null;
    }

    return date;

}


function isDateInRange(order, fromDate, toDate) {

    const orderDate = parseOrderDate(order.created_at);

    if (!orderDate) {
        return false;
    }

    if (fromDate) {

        const from = new Date(fromDate + "T00:00:00");

        if (orderDate < from) {
            return false;
        }

    }

    if (toDate) {

        const to = new Date(toDate + "T23:59:59.999");

        if (orderDate > to) {
            return false;
        }

    }

    return true;

}


/* ================= DASHBOARD DATE FILTER ================= */

function getDashboardOrders() {

    return orders.filter(order => {

        return isDateInRange(
            order,
            appliedFromDate,
            appliedToDate
        );

    });

}


/* ================= LOAD ORDERS ================= */

function loadOrders() {

    if (!ordersTable) {
        return;
    }

    ordersTable.innerHTML = "";

    const dateFilteredOrders = getDashboardOrders();

    let filteredOrders = dateFilteredOrders;

    if (currentFilter !== "all") {

        filteredOrders = dateFilteredOrders.filter(order => {

            return order.status === currentFilter;

        });

    }

    filteredOrders.forEach(order => {

        const status = String(order.status || "pending").toLowerCase();

        const row = document.createElement("tr");

        row.innerHTML = `

            <td>
                #${escapeHTML(order.id)}
            </td>

            <td class="address-cell">
                ${escapeHTML(order.customer_name)}
            </td>

            <td>
                ${escapeHTML(order.items)}
            </td>

            <td>
                ₹${escapeHTML(order.amount)}
            </td>

            <td class="address-cell">
                ${escapeHTML(order.address)}
            </td>

            <td>

                <span class="status ${status === "delivered" ? "delivered" : "pending"}">
                    ${escapeHTML(status)}
                </span>

            </td>

            <td>
                ${formatDate(order.created_at)}
            </td>

            <td>

                <button
                    class="action-btn ${status === "pending" ? "deliver-btn" : "undeliver-btn"}"
                    onclick="toggleOrderStatus(${Number(order.id)})"
                >
                    ${status === "pending" ? "Delivered" : "Undelivered"}
                </button>

                <button
                    class="action-btn delete-btn"
                    onclick="deleteOrder(${Number(order.id)})"
                >
                    Delete
                </button>

            </td>

        `;

        ordersTable.appendChild(row);

    });

    updateStats(dateFilteredOrders);

}


/* ================= HTML ESCAPE ================= */

function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, character => {

        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[character];

    });

}


/* ================= FORMAT DATE ================= */

function formatDate(dateValue) {

    const date = parseOrderDate(dateValue);

    if (!date) {
        return "-";
    }

    const weekday = date.toLocaleString("en-IN", {
        weekday: "short",
        timeZone: "Asia/Kolkata"
    });

    const formattedDate = date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        timeZone: "Asia/Kolkata"
    });

    const time = date.toLocaleString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
        timeZone: "Asia/Kolkata"
    }).toUpperCase();

    return `${weekday}, ${formattedDate} ${time}`;

}


/* ================= UPDATE DASHBOARD STATS ================= */

function updateStats(filteredOrders = orders) {

    document.getElementById("totalOrders").innerText =
        filteredOrders.length;

    document.getElementById("pendingOrders").innerText =
        filteredOrders.filter(order => order.status === "pending").length;

    document.getElementById("deliveredOrders").innerText =
        filteredOrders.filter(order => order.status === "delivered").length;

    let revenue = 0;

    filteredOrders.forEach(order => {

        revenue += Number(order.amount) || 0;

    });

    document.getElementById("totalRevenue").innerText =
        revenue.toFixed(2);

}


/* ================= ORDER STATUS FILTER ================= */

function showOrders(type, button) {

    currentFilter = type;

    document
        .querySelectorAll(".order-tabs button")
        .forEach(btn => {

            btn.classList.remove("active");

        });

    if (button) {
        button.classList.add("active");
    }

    loadOrders();

}


/* ================= TOGGLE ORDER STATUS ================= */

async function toggleOrderStatus(id) {

    const order = orders.find(order => Number(order.id) === Number(id));

    if (!order) {
        return;
    }

    const newStatus =
        order.status === "pending" ? "delivered" : "pending";

    showPopup(
        "Change Status",
        `Are you sure you want to mark this order as ${newStatus}?`,
        async () => {

            try {

                showLoading();

                const response = await fetch(
                    `${API_URL}/api/update-status/${id}`,
                    {
                        method: "PUT",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                            status: newStatus
                        })
                    }
                );

                if (!response.ok) {
                    throw new Error("Status update failed");
                }

                const result = await response.json();

                if (!result.success) {
                    throw new Error("Status update failed");
                }

                await fetchOrders();

            } catch (error) {

                console.log(error);

                showPopup(
                    "Error",
                    "Unable to update order status"
                );

            } finally {

                hideLoading();

            }

        }
    );

}


/* ================= DELETE ORDER ================= */

async function deleteOrder(id) {

    showPopup(
        "Delete Order",
        "Are you sure you want to delete this order?",
        async () => {

            try {

                showLoading();

                const response = await fetch(
                    `${API_URL}/api/delete-order/${id}`,
                    {
                        method: "DELETE"
                    }
                );

                if (!response.ok) {
                    throw new Error("Delete failed");
                }

                const result = await response.json();

                if (!result.success) {
                    throw new Error("Delete failed");
                }

                await fetchOrders();

            } catch (error) {

                console.log(error);

                showPopup(
                    "Error",
                    "Unable to delete order"
                );

            } finally {

                hideLoading();

            }

        }
    );

}


/* ================= APPLY DASHBOARD FILTER ================= */

function applyDateFilter() {

    const fromDate =
        document.getElementById("fromDate").value;

    const toDate =
        document.getElementById("toDate").value;

    if (fromDate === "" || toDate === "") {

        showPopup(
            "Missing Dates",
            "Please select both dates"
        );

        return;

    }

    if (fromDate > toDate) {

        showPopup(
            "Invalid Dates",
            "From Date cannot be greater than To Date"
        );

        return;

    }

    appliedFromDate = fromDate;
    appliedToDate = toDate;

    loadOrders();

}


/* ================= CLEAR DASHBOARD FILTER ================= */

function clearFilter() {

    document.getElementById("fromDate").value = "";
    document.getElementById("toDate").value = "";

    appliedFromDate = "";
    appliedToDate = "";

    loadOrders();

}


/* ================= PARSE ORDER ITEMS ================= */

function parseOrderItems(items) {

    if (!items) {
        return [];
    }

    if (typeof items === "string") {

        try {

            const parsed = JSON.parse(items);

            if (Array.isArray(parsed)) {
                items = parsed;
            }

        } catch (error) {

            // Continue with legacy text format.

        }

    }

    const result = [];

    if (Array.isArray(items)) {

        items.forEach(item => {

            let name = "";
            let quantity = 0;

            if (typeof item === "string") {

                const match = item.match(/^(.+?)\s*x\s*(\d+)$/i);

                if (match) {
                    name = match[1].trim();
                    quantity = Number(match[2]);
                } else {
                    name = item.trim();
                    quantity = 1;
                }

            } else if (item && typeof item === "object") {

                name = item.name || item.product || item.title || "";

                quantity = Number(
                    item.quantity ?? item.qty ?? 1
                );

            }

            if (name && quantity > 0) {

                result.push({
                    name,
                    quantity
                });

            }

        });

        return result;

    }

    if (typeof items === "string") {

        items.split(",").forEach(part => {

            const match = part.trim().match(/^(.+?)\s*x\s*(\d+)$/i);

            if (match) {

                result.push({
                    name: match[1].trim(),
                    quantity: Number(match[2])
                });

            } else if (part.trim()) {

                result.push({
                    name: part.trim(),
                    quantity: 1
                });

            }

        });

    }

    return result;

}


/* ================= GET ANALYSIS ORDERS ================= */

function getAnalysisOrders() {

    return orders.filter(order => {

        return isDateInRange(
            order,
            analysisAppliedFromDate,
            analysisAppliedToDate
        );

    });

}


/* ================= ANALYSIS FILTER ================= */

function applyAnalysisFilter() {

    const fromDate =
        document.getElementById("analysisFromDate").value;

    const toDate =
        document.getElementById("analysisToDate").value;

    if (fromDate === "" || toDate === "") {

        showPopup(
            "Missing Dates",
            "Please select both dates"
        );

        return;

    }

    if (fromDate > toDate) {

        showPopup(
            "Invalid Dates",
            "From Date cannot be greater than To Date"
        );

        return;

    }

    analysisAppliedFromDate = fromDate;
    analysisAppliedToDate = toDate;

    updateAnalysis();

}


/* ================= CLEAR ANALYSIS FILTER ================= */

function clearAnalysisFilter() {

    document.getElementById("analysisFromDate").value = "";
    document.getElementById("analysisToDate").value = "";

    analysisAppliedFromDate = "";
    analysisAppliedToDate = "";

    updateAnalysis();

}


/* ================= ANALYSIS MAIN FUNCTION ================= */

function updateAnalysis() {

    const filteredOrders = getAnalysisOrders();

    updateAnalysisStats(filteredOrders);

    updateProductAnalysis(filteredOrders);

    updateCustomerAnalysis(filteredOrders);

    updateSalesInsights(filteredOrders);

    updateAnalysisCharts(filteredOrders);

}


/* ================= ANALYSIS STATS ================= */

function updateAnalysisStats(filteredOrders) {

    let revenue = 0;
    let totalItems = 0;

    filteredOrders.forEach(order => {

        revenue += Number(order.amount) || 0;

        const items = parseOrderItems(order.items);

        items.forEach(item => {

            totalItems += item.quantity;

        });

    });

    const grossProfit = revenue * 0.5;

    const averageOrderValue =
        filteredOrders.length > 0
            ? revenue / filteredOrders.length
            : 0;

    document.getElementById("analysisRevenue").innerText =
        revenue.toFixed(2);

    document.getElementById("analysisProfit").innerText =
        grossProfit.toFixed(2);

    document.getElementById("analysisOrders").innerText =
        filteredOrders.length;

    document.getElementById("analysisItems").innerText =
        totalItems;

    document.getElementById("analysisAov").innerText =
        averageOrderValue.toFixed(2);

}


/* ================= PRODUCT ANALYSIS ================= */

function getProductData(filteredOrders) {

    const products = {};

    filteredOrders.forEach(order => {

        const items = parseOrderItems(order.items);

        items.forEach(item => {

            const name = item.name;

            const price = productPrices[name];

            if (price === undefined) {
                return;
            }

            if (!products[name]) {

                products[name] = {
                    quantity: 0,
                    revenue: 0
                };

            }

            products[name].quantity += item.quantity;

            products[name].revenue += price * item.quantity;

        });

    });

    return products;

}


function updateProductAnalysis(filteredOrders) {

    const products = getProductData(filteredOrders);

    const productTable =
        document.getElementById("productAnalysisTable");

    productTable.innerHTML = "";

    const sortedProducts = Object.entries(products)
        .sort((a, b) => b[1].quantity - a[1].quantity);

    if (sortedProducts.length === 0) {

        productTable.innerHTML = `
            <tr>
                <td colspan="4">No product data available</td>
            </tr>
        `;

        return;

    }

    sortedProducts.forEach(([name, data]) => {

        const profit = data.revenue * 0.5;

        productTable.innerHTML += `

            <tr>

                <td>${escapeHTML(name)}</td>

                <td>${data.quantity}</td>

                <td>₹${data.revenue.toFixed(2)}</td>

                <td>₹${profit.toFixed(2)}</td>

            </tr>

        `;

    });

}


/* ================= CUSTOMER ANALYSIS ================= */

function updateCustomerAnalysis(filteredOrders) {

    const customers = {};

    filteredOrders.forEach(order => {

        const phone = String(order.phone || "").trim();
        const customerName = String(order.customer_name || "Unknown").trim();

        const customerKey = phone || customerName.toLowerCase();

        if (!customers[customerKey]) {

            customers[customerKey] = {
                count: 0,
                spending: 0,
                names: {}
            };

        }

        customers[customerKey].count++;

        customers[customerKey].spending +=
            Number(order.amount) || 0;

        if (customerName !== "Unknown") {

            customers[customerKey].names[customerName] =
                (customers[customerKey].names[customerName] || 0) + 1;

        }

    });

    const customerList = Object.values(customers);

    const uniqueCustomers = customerList.length;

    const repeatCustomers = customerList.filter(
        customer => customer.count > 1
    ).length;

    const topCustomer = [...customerList].sort(
        (a, b) => b.spending - a.spending
    )[0];

    let topCustomerName = "-";

    if (topCustomer) {

        const names = Object.entries(topCustomer.names);

        names.sort((a, b) => b[1] - a[1]);

        topCustomerName = names.length > 0
            ? names[0][0]
            : "Unknown";

    }

    document.getElementById("uniqueCustomers").innerText =
        uniqueCustomers;

    document.getElementById("repeatCustomers").innerText =
        repeatCustomers;

    document.getElementById("topCustomer").innerText =
        topCustomerName;

    document.getElementById("topCustomerSpend").innerText =
        topCustomer ? topCustomer.spending.toFixed(2) : "0";

}


/* ================= SALES INSIGHTS ================= */

function updateSalesInsights(filteredOrders) {

    const dayCounts = {};
    const dailySales = {};
    const hourCounts = {};

    filteredOrders.forEach(order => {

        const date = parseOrderDate(order.created_at);

        if (!date) {
            return;
        }

        const day = date.toLocaleDateString("en-IN", {
            weekday: "long",
            timeZone: "Asia/Kolkata"
        });

        const dateKey = date.toLocaleDateString("en-CA", {
            timeZone: "Asia/Kolkata"
        });

        const hour = date.toLocaleString("en-IN", {
            hour: "numeric",
            hour12: true,
            timeZone: "Asia/Kolkata"
        });

        dayCounts[day] = (dayCounts[day] || 0) + 1;

        dailySales[dateKey] =
            (dailySales[dateKey] || 0) + (Number(order.amount) || 0);

        hourCounts[hour] = (hourCounts[hour] || 0) + 1;

    });

    const busiestDay = Object.entries(dayCounts)
        .sort((a, b) => b[1] - a[1])[0];

    const busiestHour = Object.entries(hourCounts)
        .sort((a, b) => b[1] - a[1])[0];

    const salesDays = Object.entries(dailySales);

    const highestSalesDay = [...salesDays]
        .sort((a, b) => b[1] - a[1])[0];

    const lowestSalesDay = [...salesDays]
        .sort((a, b) => a[1] - b[1])[0];

    document.getElementById("busiestDay").innerText =
        busiestDay ? busiestDay[0] : "-";

    document.getElementById("busiestHour").innerText =
        busiestHour ? busiestHour[0] : "-";

    document.getElementById("highestSalesDay").innerText =
        highestSalesDay
            ? `${highestSalesDay[0]} (₹${highestSalesDay[1].toFixed(0)})`
            : "-";

    document.getElementById("lowestSalesDay").innerText =
        lowestSalesDay
            ? `${lowestSalesDay[0]} (₹${lowestSalesDay[1].toFixed(0)})`
            : "-";

}


/* ================= CHART HELPER ================= */

function createOrUpdateChart(existingChart, canvasId, config) {

    const canvas = document.getElementById(canvasId);

    if (!canvas) {
        return existingChart;
    }

    if (existingChart) {

        existingChart.data = config.data;
        existingChart.options = config.options;

        existingChart.update("none");

        return existingChart;

    }

    return new Chart(canvas, config);

}


/* ================= ANALYSIS CHARTS ================= */

function updateAnalysisCharts(filteredOrders) {

    if (typeof Chart === "undefined") {
        console.log("Chart.js not loaded");
        return;
    }

    const products = getProductData(filteredOrders);

    updateSalesTrendChart(filteredOrders);

    updateOrderStatusChart(filteredOrders);

    updateTopProductsChart(products);

    updateProductRevenueChart(products);

}


/* ================= SALES TREND CHART ================= */

function updateSalesTrendChart(filteredOrders) {

    const salesByDate = {};

    filteredOrders.forEach(order => {

        const date = parseOrderDate(order.created_at);

        if (!date) {
            return;
        }

        const dateKey = date.toLocaleDateString("en-CA", {
            timeZone: "Asia/Kolkata"
        });

        salesByDate[dateKey] =
            (salesByDate[dateKey] || 0) + (Number(order.amount) || 0);

    });

    const labels = Object.keys(salesByDate).sort();

    const values = labels.map(date => salesByDate[date]);

    const colors = getChartThemeColors();

    salesTrendChart = createOrUpdateChart(
        salesTrendChart,
        "salesTrendChart",
        {
            type: "line",

            data: {
                labels: labels,

                datasets: [{
                    label: "Sales (₹)",
                    data: values,
                    borderColor: colors.accent,
                    backgroundColor: colors.accentFill,
                    fill: true,
                    tension: 0.4
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: {
                        labels: {
                            color: colors.text
                        }
                    }
                },

                scales: {
                    x: {
                        ticks: {
                            color: colors.text
                        },
                        grid: {
                            color: colors.grid
                        }
                    },

                    y: {
                        beginAtZero: true,
                        ticks: {
                            color: colors.text
                        },
                        grid: {
                            color: colors.grid
                        }
                    }
                }
            }
        }
    );

}


/* ================= ORDER STATUS CHART ================= */

function updateOrderStatusChart(filteredOrders) {

    const pending = filteredOrders.filter(
        order => order.status === "pending"
    ).length;

    const delivered = filteredOrders.filter(
        order => order.status === "delivered"
    ).length;

    const colors = getChartThemeColors();

    orderStatusChart = createOrUpdateChart(
        orderStatusChart,
        "orderStatusChart",
        {
            type: "doughnut",

            data: {
                labels: ["Pending", "Delivered"],

                datasets: [{
                    data: [pending, delivered],
                    backgroundColor: [colors.pending, colors.green],
                    borderWidth: 0
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: {
                        position: "bottom",

                        labels: {
                            color: colors.text
                        }
                    }
                }
            }
        }
    );

}


/* ================= TOP PRODUCTS CHART ================= */

function updateTopProductsChart(products) {

    const sortedProducts = Object.entries(products)
        .sort((a, b) => b[1].quantity - a[1].quantity)
        .slice(0, 5);

    const colors = getChartThemeColors();

    topProductsChart = createOrUpdateChart(
        topProductsChart,
        "topProductsChart",
        {
            type: "bar",

            data: {
                labels: sortedProducts.map(item => item[0]),

                datasets: [{
                    label: "Quantity Sold",
                    data: sortedProducts.map(item => item[1].quantity),
                    backgroundColor: colors.accent,
                    borderRadius: 8
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: {
                        labels: {
                            color: colors.text
                        }
                    }
                },

                scales: {
                    x: {
                        ticks: {
                            color: colors.text
                        },
                        grid: {
                            display: false
                        }
                    },

                    y: {
                        beginAtZero: true,
                        ticks: {
                            color: colors.text
                        },
                        grid: {
                            color: colors.grid
                        }
                    }
                }
            }
        }
    );

}


/* ================= PRODUCT REVENUE CHART ================= */

function updateProductRevenueChart(products) {

    const sortedProducts = Object.entries(products)
        .sort((a, b) => b[1].revenue - a[1].revenue);

    const colors = getChartThemeColors();

    productRevenueChart = createOrUpdateChart(
        productRevenueChart,
        "productRevenueChart",
        {
            type: "bar",

            data: {
                labels: sortedProducts.map(item => item[0]),

                datasets: [{
                    label: "Revenue (₹)",
                    data: sortedProducts.map(item => item[1].revenue),
                    backgroundColor: colors.green,
                    borderRadius: 8
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: {
                        labels: {
                            color: colors.text
                        }
                    }
                },

                scales: {
                    x: {
                        ticks: {
                            color: colors.text
                        },
                        grid: {
                            display: false
                        }
                    },

                    y: {
                        beginAtZero: true,
                        ticks: {
                            color: colors.text
                        },
                        grid: {
                            color: colors.grid
                        }
                    }
                }
            }
        }
    );

}


/* ================= INITIAL STATE ================= */

document.getElementById("analysisSection").classList.add("section-hidden");

// Initialize theme using the saved preference.
initializeTheme();

// Connect the theme button from admin.html.
const adminThemeToggle = document.getElementById("adminThemeToggle");

if (adminThemeToggle) {

    adminThemeToggle.addEventListener("click", toggleTheme);

}
