
/* =========================================
   LEAD MANAGEMENT SYSTEM
   Complete Frontend JavaScript
   MongoDB + Express.js
   Portfolio Project
========================================= */

"use strict";

/* =========================================
   DOM HELPER
========================================= */

const $ = (id) => document.getElementById(id);

const fields = [
    "customer_name",
    "mobile",
    "email",
    "company",
    "city",
    "source",
    "interested_product",
    "status",
    "assigned_to",
    "follow_up_date",
    "remarks"
];

const statuses = [
    "New",
    "Contacted",
    "Interested",
    "Converted",
    "Lost"
];

const colors = {
    New: "#5c83ed",
    Contacted: "#9477e8",
    Interested: "#e9b44c",
    Converted: "#36a875",
    Lost: "#e47c82"
};

let leads = [];


/* =========================================
   INITIAL SETUP
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    // Check required dashboard elements
    const requiredElements = [
        "today",
        "addLead",
        "addLeadTop",
        "leadDialog",
        "leadForm",
        "leadRows",
        "search",
        "statusFilter",
        "logoutBtn"
    ];

    const missing = requiredElements.filter(id => !$(id));

    if (missing.length) {
        console.error("Missing HTML elements:", missing);
        return;
    }

    // Today's Date
    $("today").textContent = new Date().toLocaleDateString(
        "en-IN",
        {
            day: "numeric",
            month: "short",
            year: "numeric"
        }
    );

    // Add Lead Buttons
    $("addLead").onclick = () => openDialog();
    $("addLeadTop").onclick = () => openDialog();

    // Close Dialog
    $("closeDialog").onclick = () => {
        $("leadDialog").close();
    };

    $("cancelDialog").onclick = () => {
        $("leadDialog").close();
    };

    // View All Leads
    $("viewLeads").onclick = () => {
        $("leads").scrollIntoView({
            behavior: "smooth"
        });
    };

    // Search
    $("search").addEventListener("input", loadLeads);

    // Status Filter
    $("statusFilter").addEventListener("change", loadLeads);

    // Lead Form
    $("leadForm").addEventListener("submit", saveLead);

    // CSV Buttons
    $("exportBtn").onclick = exportCSV;
    $("importBtn").onclick = () => $("importFile").click();

    $("importFile").addEventListener("change", importCSV);

    // Logout
    setupLogout();

    // Load Dashboard
    refresh();

});


/* =========================================
   API HELPER
========================================= */

async function api(url, options = {}) {

    const response = await fetch(url, {

        ...options,

        credentials: "include",

        headers: {
            ...(options.body ? {
                "Content-Type": "application/json"
            } : {}),

            ...(options.headers || {})
        }

    });

    const text = await response.text();

    let data = {};

    if (text.trim()) {

        try {

            data = JSON.parse(text);

        } catch (error) {

            console.error("Invalid API Response:", text);

            throw new Error(
                "Server returned an invalid response."
            );

        }

    }

    // Session expired
    if (response.status === 401) {

        window.location.replace("/login");

        throw new Error("Please login again.");

    }

    if (!response.ok) {

        throw new Error(
            data.message || `Request failed: ${response.status}`
        );

    }

    return data;

}


/* =========================================
   SAFE TEXT
========================================= */

function safe(value = "") {

    return String(value ?? "").replace(
        /[&<>"']/g,
        character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        }[character])
    );

}


/* =========================================
   DATE FORMAT
========================================= */

function dateLabel(value) {

    if (!value) return "—";

    const date = new Date(value);

    return Number.isNaN(date.getTime())
        ? safe(value)
        : date.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });

}


/* =========================================
   DASHBOARD STATISTICS
========================================= */

async function loadDashboard() {

    try {

        const stats = await api("/api/dashboard");

        const statisticIds = [
            "total",
            "newLeads",
            "converted",
            "followupsToday",
            "contacted",
            "interested",
            "lost"
        ];

        statisticIds.forEach(id => {

            if ($(id)) {

                $(id).textContent = Number(
                    stats[id] || 0
                ).toLocaleString("en-IN");

            }

        });

        // Conversion Rate
        const conversionRate = Number(
            stats.conversionRate || 0
        );

        if ($("conversionRate")) {

            $("conversionRate").textContent =
                `${conversionRate}%`;

        }

        if ($("conversionBar")) {

            $("conversionBar").style.width =
                `${Math.min(100, Math.max(0, conversionRate))}%`;

        }

        // Lead Pipeline
        if ($("pipeline")) {

            $("pipeline").innerHTML = statuses.map(status => {

                const count = Number(
                    stats[status.toLowerCase()] || 0
                );

                const width = stats.total
                    ? (count / stats.total) * 100
                    : 0;

                return `
                    <div class="pipe-row">

                        <span>${safe(status)}</span>

                        <div class="track">
                            <span
                                style="
                                    width:${width}%;
                                    background:${colors[status]}
                                ">
                            </span>
                        </div>

                        <b>${count}</b>

                    </div>
                `;

            }).join("");

        }

    } catch (error) {

        console.error("Dashboard Error:", error);

    }

}


/* =========================================
   LOAD LEADS
========================================= */

async function loadLeads() {

    try {

        const params = new URLSearchParams({

            search: $("search").value.trim(),

            status: $("statusFilter").value

        });

        const result = await api(
            `/api/leads?${params.toString()}`
        );

        if (!Array.isArray(result)) {

            throw new Error("Invalid leads data received.");

        }

        leads = result;

        renderLeads();

    } catch (error) {

        console.error("Load Leads Error:", error);

        $("leadRows").innerHTML = `
            <tr>
                <td colspan="7" class="empty">
                    ${safe(error.message)}
                </td>
            </tr>
        `;

    }

}


/* =========================================
   DISPLAY LEADS
========================================= */

function renderLeads() {

    $("tableNote").textContent =
        `${leads.length} lead(s) found`;

    if (!leads.length) {

        $("leadRows").innerHTML = `
            <tr>
                <td colspan="7" class="empty">
                    No leads found.
                </td>
            </tr>
        `;

        return;

    }

    $("leadRows").innerHTML = leads.map(lead => {

        const id = safe(lead.id);

        const status = statuses.includes(lead.status)
            ? lead.status
            : "New";

        return `
            <tr>

                <td>
                    <strong>${safe(lead.customer_name)}</strong>
                    <small>
                        ${safe(lead.company || lead.city || "Individual")}
                    </small>
                </td>

                <td>
                    ${safe(lead.mobile)}
                    <small>${safe(lead.email || "No email")}</small>
                </td>

                <td>${safe(lead.source || "—")}</td>

                <td>${safe(lead.interested_product || "—")}</td>

                <td>
                    <span class="status s-${status}">
                        ${safe(status)}
                    </span>
                </td>

                <td>${dateLabel(lead.follow_up_date)}</td>

                <td>
                    <div class="actions">

                        <button
                            class="action"
                            data-edit="${id}">
                            Edit
                        </button>

                        <button
                            class="action delete"
                            data-delete="${id}">
                            Delete
                        </button>

                    </div>
                </td>

            </tr>
        `;

    }).join("");


    // Edit Buttons
    document.querySelectorAll("[data-edit]").forEach(button => {

        button.onclick = () => {

            editLead(button.dataset.edit);

        };

    });


    // Delete Buttons
    document.querySelectorAll("[data-delete]").forEach(button => {

        button.onclick = () => {

            deleteLead(button.dataset.delete);

        };

    });

}


/* =========================================
   ADD / EDIT DIALOG
========================================= */

function openDialog(lead = null) {

    $("leadForm").reset();

    $("formError").textContent = "";

    $("leadId").value = lead?.id || "";

    $("dialogTitle").textContent = lead
        ? "Update Lead"
        : "Add New Lead";


    fields.forEach(key => {

        let value = lead?.[key] ??
            (key === "status" ? "New" : "");

        if (key === "follow_up_date" && value) {

            value = String(value).slice(0, 10);

        }

        $(key).value = value;

    });

    $("leadDialog").showModal();

}


/* =========================================
   EDIT LEAD
========================================= */

function editLead(id) {

    const lead = leads.find(item =>
        String(item.id) === String(id)
    );

    if (lead) {

        openDialog(lead);

    } else {

        alert("Lead not found.");

    }

}


/* =========================================
   DELETE LEAD
========================================= */

async function deleteLead(id) {

    const lead = leads.find(item =>
        String(item.id) === String(id)
    );

    if (!lead) {

        alert("Lead not found.");

        return;

    }

    const confirmed = confirm(
        `Delete lead for ${lead.customer_name}?`
    );

    if (!confirmed) return;

    try {

        await api(`/api/leads/${encodeURIComponent(id)}`, {

            method: "DELETE"

        });

        alert("Lead deleted successfully!");

        await refresh();

    } catch (error) {

        alert("Delete Error: " + error.message);

    }

}


/* =========================================
   ADD / UPDATE LEAD
========================================= */

async function saveLead(event) {

    event.preventDefault();

    $("formError").textContent = "";

    const payload = Object.fromEntries(

        fields.map(key => [

            key,

            $(key).value.trim()

        ])

    );

    const id = $("leadId").value;

    try {

        const url = id
            ? `/api/leads/${encodeURIComponent(id)}`
            : "/api/leads";

        await api(url, {

            method: id ? "PUT" : "POST",

            body: JSON.stringify(payload)

        });

        $("leadDialog").close();

        alert(
            id
                ? "Lead updated successfully!"
                : "Lead added successfully!"
        );

        await refresh();

    } catch (error) {

        $("formError").textContent = error.message;

    }

}


/* =========================================
   CSV EXPORT
========================================= */

function exportCSV() {

    if (!leads.length) {

        alert("No leads available to export.");

        return;

    }

    const headers = ["id", ...fields];

    function csvCell(value) {

        let text = String(value ?? "");

        // Prevent spreadsheet formula execution
        if (/^[\s]*[=+\-@]/.test(text)) {

            text = "'" + text;

        }

        return `"${text.replace(/"/g, '""')}"`;

    }

    const rows = [

        headers.map(csvCell).join(","),

        ...leads.map(lead =>

            headers.map(key => csvCell(lead[key])).join(",")

        )

    ];

    const blob = new Blob(

        ["\uFEFF" + rows.join("\r\n")],

        {
            type: "text/csv;charset=utf-8;"
        }

    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download =
        `Lead-Management-${new Date().toISOString().slice(0, 10)}.csv`;

    document.body.appendChild(link);

    link.click();

    link.remove();

    URL.revokeObjectURL(url);

}


/* =========================================
   CSV PARSER
========================================= */

function parseCSV(text) {

    const rows = [];

    let row = [];

    let cell = "";

    let quoted = false;

    text = text.replace(/^\uFEFF/, "");

    for (let i = 0; i < text.length; i++) {

        const character = text[i];

        const next = text[i + 1];

        if (character === '"' && quoted && next === '"') {

            cell += '"';

            i++;

        } else if (character === '"') {

            quoted = !quoted;

        } else if (character === "," && !quoted) {

            row.push(cell);

            cell = "";

        } else if (
            (character === "\n" || character === "\r") &&
            !quoted
        ) {

            if (character === "\r" && next === "\n") {

                i++;

            }

            row.push(cell);

            if (row.some(value => value.trim() !== "")) {

                rows.push(row);

            }

            row = [];

            cell = "";

        } else {

            cell += character;

        }

    }

    if (quoted) {

        throw new Error(
            "CSV contains an unclosed quotation mark."
        );

    }

    row.push(cell);

    if (row.some(value => value.trim() !== "")) {

        rows.push(row);

    }

    if (!rows.length) {

        throw new Error("CSV file is empty.");

    }

    const headers = rows[0].map(

        header => header.trim().toLowerCase()

    );

    if (
        !headers.includes("customer_name") ||
        !headers.includes("mobile")
    ) {

        throw new Error(
            "CSV must contain customer_name and mobile columns."
        );

    }

    if (new Set(headers).size !== headers.length) {

        throw new Error("CSV contains duplicate column names.");

    }

    const extraColumns = headers.filter(

        key => !fields.includes(key) && key !== "id"

    );

    if (extraColumns.length) {

        throw new Error(
            "Unsupported columns: " + extraColumns.join(", ")
        );

    }

    return rows.slice(1).map(values => {

        const object = {};

        headers.forEach((header, index) => {

            object[header] = (values[index] || "").trim();

        });

        return object;

    });

}


/* =========================================
   CSV IMPORT
========================================= */

async function importCSV(event) {

    const file = event.target.files[0];

    if (!file) return;

    try {

        const text = await file.text();

        const records = parseCSV(text);

        const validRecords = records.filter(record =>

            record.customer_name && record.mobile

        );

        if (!validRecords.length) {

            throw new Error("No valid leads found in CSV.");

        }

        const confirmed = confirm(

            `${validRecords.length} leads will be imported. Continue?`

        );

        if (!confirmed) return;

        let success = 0;

        let failed = 0;

        for (const record of validRecords) {

            const payload = {};

            fields.forEach(key => {

                payload[key] = record[key] || "";

            });

            if (!payload.status) {

                payload.status = "New";

            }

            if (!statuses.includes(payload.status)) {

                failed++;

                continue;

            }

            try {

                await api("/api/leads", {

                    method: "POST",

                    body: JSON.stringify(payload)

                });

                success++;

            } catch (error) {

                failed++;

                console.error("Import row failed:", error.message);

            }

        }

        await refresh();

        alert(
            `Import completed!\nSuccessful: ${success}\nFailed: ${failed}`
        );

    } catch (error) {

        alert("Import Error: " + error.message);

    } finally {

        event.target.value = "";

    }

}


/* =========================================
   REFRESH DASHBOARD
========================================= */

async function refresh() {

    await Promise.all([

        loadDashboard(),

        loadLeads()

    ]);

}


/* =========================================
   ADMIN LOGOUT
========================================= */

function setupLogout() {

    const logoutBtn = $("logoutBtn");

    if (!logoutBtn) {

        console.warn("Logout button not found in dashboard.html");

        return;

    }

    logoutBtn.addEventListener("click", async () => {

        const confirmed = confirm(
            "Are you sure you want to logout?"
        );

        if (!confirmed) return;

        logoutBtn.disabled = true;

        logoutBtn.textContent = "Logging out...";

        try {

            await api("/api/auth/logout", {

                method: "POST"

            });

            window.location.replace("/login");

        } catch (error) {

            alert("Logout Error: " + error.message);

            logoutBtn.disabled = false;

            logoutBtn.textContent = "Logout";

        }

    });

}
