
const mongoose = require("mongoose");

const leadSchema = new mongoose.Schema(
  {
    customer_name: {
      type: String,
      required: true,
      trim: true
    },
    mobile: {
      type: String,
      required: true,
      trim: true
    },
    email: {
      type: String,
      default: "",
      trim: true
    },
    company: {
      type: String,
      default: "",
      trim: true
    },
    city: {
      type: String,
      default: "",
      trim: true
    },
    source: {
      type: String,
      default: "Website",
      trim: true
    },
    interested_product: {
      type: String,
      default: "",
      trim: true
    },
    status: {
      type: String,
      enum: ["New", "Contacted", "Interested", "Converted", "Lost"],
      default: "New"
    },
    assigned_to: {
      type: String,
      default: "",
      trim: true
    },
    follow_up_date: {
      type: String,
      default: null
    },
    remarks: {
      type: String,
      default: "",
      trim: true
    },
    created_at: {
      type: Date,
      default: Date.now
    },
    updated_at: {
      type: Date,
      default: Date.now
    }
  },
  {
    collection: "leads",
    versionKey: false
  }
);

module.exports = mongoose.model("Lead", leadSchema);
