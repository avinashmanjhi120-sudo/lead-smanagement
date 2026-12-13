
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const session = require("express-session");
const bcrypt = require("bcryptjs");
const path = require("path");

const Admin = require("./models/Admin");
const Lead = require("./models/Lead");

const app = express();
const PORT = process.env.PORT || 3000;

// ================================
// MIDDLEWARE
// ================================

app.use(cors({
  origin: true,
  credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(session({
  name: "leadflow.sid",
  secret: process.env.SESSION_SECRET || "change-this-secret",
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: false,
    sameSite: "lax",
    maxAge: 8 * 60 * 60 * 1000
  }
}));

// ================================
// MONGODB CONNECTION
// ================================

async function connectDatabase() {
  try {
    await mongoose.connect(
      process.env.MONGODB_URI ||
      "mongodb://127.0.0.1:27017/lead_management"
    );

    console.log("MongoDB Connected Successfully!");
    console.log("Database:", mongoose.connection.name);

  } catch (error) {
    console.error("MongoDB Connection Error:", error.message);
    process.exit(1);
  }
}

// ================================
// PATHS AND CONSTANTS
// ================================

const publicDir = path.join(__dirname, "public");

const statuses = [
  "New",
  "Contacted",
  "Interested",
  "Converted",
  "Lost"
];

const leadFields = [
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

// ================================
// AUTHENTICATION
// ================================

function requireAuth(req, res, next) {
  if (!req.session || !req.session.admin) {
    return res.status(401).json({
      message: "Please login first."
    });
  }

  next();
}


// ================================
// LOGIN PAGE
// ================================

app.get("/login", (req, res) => {
    if (req.session.admin) {
        return res.redirect("/");
    }

    res.sendFile(path.join(publicDir, "login.html"));
});

// ================================
// HOME / DASHBOARD PAGE
// ================================

app.get("/", (req, res) => {
    if (!req.session.admin) {
        return res.redirect("/login");
    }

    res.sendFile(path.join(publicDir, "dashboard.html"));
});


// ================================
// HOME PAGE
// ================================

app.get("/", (req, res) => {
  if (!req.session.admin) {
    return res.redirect("/login");
  }

  res.sendFile(path.join(publicDir, "index.html"));
});

// ================================
// ADMIN LOGIN API
// ================================

app.post("/api/auth/login", async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required."
      });
    }

    const admin = await Admin.findOne({
      email: String(email).trim().toLowerCase()
    });

    if (!admin) {
      return res.status(401).json({
        message: "Invalid email or password."
      });
    }

    const validPassword = await bcrypt.compare(
      String(password),
      admin.password_hash
    );

    if (!validPassword) {
      return res.status(401).json({
        message: "Invalid email or password."
      });
    }

    req.session.admin = {
      id: admin._id.toString(),
      name: admin.name,
      email: admin.email
    };

    req.session.save((error) => {
      if (error) return next(error);

      res.json({
        success: true,
        message: "Login successful!",
        admin: req.session.admin
      });
    });

  } catch (error) {
    console.error("LOGIN ERROR:", error);
    next(error);
  }
});

// ================================
// CHECK LOGIN SESSION
// ================================

app.get("/api/auth/me", requireAuth, (req, res) => {
  res.json({
    loggedIn: true,
    admin: req.session.admin
  });
});

// ================================
// ADMIN LOGOUT
// ================================

app.post("/api/auth/logout", requireAuth, (req, res, next) => {
  req.session.destroy((error) => {
    if (error) return next(error);

    res.clearCookie("leadflow.sid");

    res.json({
      success: true,
      message: "Logout successful!"
    });
  });
});

// ================================
// DASHBOARD API
// ================================

app.get("/api/dashboard", requireAuth, async (req, res, next) => {
  try {
    const counts = await Lead.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 }
        }
      }
    ]);

    const stats = {
      total: 0,
      newLeads: 0,
      new: 0,
      contacted: 0,
      interested: 0,
      converted: 0,
      lost: 0,
      followupsToday: 0,
      conversionRate: 0
    };

    counts.forEach(item => {
      stats.total += item.count;

      switch (item._id) {
        case "New":
          stats.new = item.count;
          stats.newLeads = item.count;
          break;
        case "Contacted":
          stats.contacted = item.count;
          break;
        case "Interested":
          stats.interested = item.count;
          break;
        case "Converted":
          stats.converted = item.count;
          break;
        case "Lost":
          stats.lost = item.count;
          break;
      }
    });

    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    const todayString = `${year}-${month}-${day}`;

    stats.followupsToday = await Lead.countDocuments({
      follow_up_date: todayString
    });

    stats.conversionRate = stats.total
      ? Number(((stats.converted / stats.total) * 100).toFixed(1))
      : 0;

    res.json(stats);

  } catch (error) {
    console.error("DASHBOARD ERROR:", error);
    next(error);
  }
});

// ================================
// GET LEADS / SEARCH / FILTER
// ================================

app.get("/api/leads", requireAuth, async (req, res, next) => {
  try {
    const search = String(req.query.search || "").trim();
    const status = String(req.query.status || "").trim();

    const filter = {};

    if (search) {
      const safeSearch = search.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      const regex = new RegExp(safeSearch, "i");

      filter.$or = [
        { customer_name: regex },
        { mobile: regex },
        { email: regex },
        { company: regex },
        { city: regex }
      ];
    }

    if (status && statuses.includes(status)) {
      filter.status = status;
    }

    const leads = await Lead.find(filter)
      .sort({ created_at: -1 })
      .lean();

    const formattedLeads = leads.map(lead => ({
      ...lead,
      id: lead._id.toString()
    }));

    res.json(formattedLeads);

  } catch (error) {
    console.error("GET LEADS ERROR:", error);
    next(error);
  }
});

// ================================
// VALIDATE LEAD DATA
// ================================

function prepareLead(body) {
  const payload = {};

  for (const field of leadFields) {
    const value = body[field];

    payload[field] =
      value === undefined || value === null
        ? ""
        : String(value).trim();
  }

  if (!payload.customer_name || !payload.mobile) {
    throw new Error("Customer name and mobile are required.");
  }

  if (!payload.status) {
    payload.status = "New";
  }

  if (!statuses.includes(payload.status)) {
    throw new Error("Invalid lead status.");
  }

  if (payload.follow_up_date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(payload.follow_up_date)) {
      throw new Error("Invalid follow-up date.");
    }
  } else {
    payload.follow_up_date = null;
  }

  return payload;
}

// ================================
// ADD NEW LEAD
// ================================

app.post("/api/leads", requireAuth, async (req, res, next) => {
  try {
    const payload = prepareLead(req.body);

    const lead = await Lead.create(payload);

    res.status(201).json({
      success: true,
      message: "Lead added successfully!",
      id: lead._id.toString()
    });

  } catch (error) {
    if (
      error.message === "Customer name and mobile are required." ||
      error.message === "Invalid lead status." ||
      error.message === "Invalid follow-up date."
    ) {
      return res.status(400).json({
        message: error.message
      });
    }

    console.error("ADD LEAD ERROR:", error);
    next(error);
  }
});

// ================================
// UPDATE LEAD
// ================================

app.put("/api/leads/:id", requireAuth, async (req, res, next) => {
  try {
    const id = req.params.id;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid lead ID."
      });
    }

    const payload = prepareLead(req.body);

    const lead = await Lead.findByIdAndUpdate(
      id,
      {
        $set: {
          ...payload,
          updated_at: new Date()
        }
      },
      {
        new: true,
        runValidators: true
      }
    );

    if (!lead) {
      return res.status(404).json({
        message: "Lead not found."
      });
    }

    res.json({
      success: true,
      message: "Lead updated successfully!"
    });

  } catch (error) {
    if (
      error.message === "Customer name and mobile are required." ||
      error.message === "Invalid lead status." ||
      error.message === "Invalid follow-up date."
    ) {
      return res.status(400).json({
        message: error.message
      });
    }

    console.error("UPDATE LEAD ERROR:", error);
    next(error);
  }
});

// ================================
// DELETE LEAD
// ================================

app.delete("/api/leads/:id", requireAuth, async (req, res, next) => {
  try {
    const id = req.params.id;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid lead ID."
      });
    }

    const lead = await Lead.findByIdAndDelete(id);

    if (!lead) {
      return res.status(404).json({
        message: "Lead not found."
      });
    }

    res.json({
      success: true,
      message: "Lead deleted successfully!"
    });

  } catch (error) {
    console.error("DELETE LEAD ERROR:", error);
    next(error);
  }
});

// ================================
// STATIC FILES
// ================================

app.use(express.static(publicDir));

// ================================
// 404 API HANDLER
// ================================

app.use("/api", (req, res) => {
  res.status(404).json({
    message: "API endpoint not found."
  });
});

// ================================
// GLOBAL ERROR HANDLER
// ================================

app.use((error, req, res, next) => {
  console.error("SERVER ERROR:", error);

  if (res.headersSent) {
    return next(error);
  }

  res.status(500).json({
    success: false,
    message: error.message || "Internal server error."
  });
});

// ================================
// START SERVER
// ================================

async function startServer() {
  await connectDatabase();

  app.listen(PORT, () => {
    console.log("-----------------------------------");
    console.log("Lead Management System Started");
    console.log(`Website: http://localhost:${PORT}`);
    console.log(`Login:   http://localhost:${PORT}/login`);
    console.log("-----------------------------------");
  });
}

startServer();
