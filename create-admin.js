
require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const readline = require("readline");
const Admin = require("./models/Admin");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function ask(question) {
  return new Promise(resolve => {
    rl.question(question, resolve);
  });
}

async function createAdmin() {
  try {
    await mongoose.connect(
      process.env.MONGODB_URI ||
      "mongodb://127.0.0.1:27017/lead_management"
    );

    console.log("\nMongoDB Connected Successfully!\n");

    const name = (await ask("Admin Name: ")).trim();
    const email = (await ask("Admin Email: ")).trim().toLowerCase();
    const password = await ask("Admin Password: ");

    if (!name || !email || !password) {
      throw new Error("All fields are required.");
    }

    if (password.length < 6) {
      throw new Error("Password must be at least 6 characters.");
    }

    const existingAdmin = await Admin.findOne({ email });

    if (existingAdmin) {
      console.log("\nThis admin email already exists.");
      return;
    }

    const password_hash = await bcrypt.hash(password, 12);

    await Admin.create({
      name,
      email,
      password_hash
    });

    console.log("\nAdmin Created Successfully!");
    console.log("Email:", email);

  } catch (error) {
    console.error("\nADMIN CREATION ERROR:", error.message);
    process.exitCode = 1;
  } finally {
    rl.close();
    await mongoose.disconnect();
  }
}

createAdmin();
