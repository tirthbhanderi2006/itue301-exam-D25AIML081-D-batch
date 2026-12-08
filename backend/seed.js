require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const Hub = require("./models/Hub");
const Customer = require("./models/Customer");

const hubs = [
  { name: "Anand Central Hub", city: "Anand", pincode: "388001", isOperational: true },
  { name: "Ahmedabad West Hub", city: "Ahmedabad", pincode: "380015", isOperational: true },
  { name: "Vadodara Hub", city: "Vadodara", pincode: "390001", isOperational: false },
];

const users = [
  { name: "Demo Customer", email: "customer@swiftparcel.com", password: "Password@123", phone: "9000000001", role: "customer" },
  { name: "Demo Agent", email: "agent@swiftparcel.com", password: "Password@123", phone: "9000000002", role: "agent" },
  { name: "Demo Admin", email: "admin@swiftparcel.com", password: "Password@123", phone: "9000000003", role: "admin" },
];

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB");

    const existingHubs = await Hub.countDocuments();
    if (existingHubs === 0) {
      const createdHubs = await Hub.insertMany(hubs);
      console.log(`Seeded ${createdHubs.length} hubs:`);
      createdHubs.forEach((h) => console.log(` - ${h.name} (${h.city}) operational=${h.isOperational}`));
    } else {
      console.log(`Hubs already exist (${existingHubs}). Skipping hub seed.`);
    }

    console.log("\nSeeding users:");
    for (const user of users) {
      const existing = await Customer.findOne({ email: user.email });
      if (existing) {
        console.log(` - ${user.role} already exists: ${user.email} (skipped)`);
        continue;
      }
      const hashedPassword = await bcrypt.hash(user.password, 10);
      await Customer.create({ ...user, password: hashedPassword });
      console.log(` - ${user.role} created: ${user.email} / ${user.password}`);
    }

    console.log("\nSeed complete.");
    process.exit(0);
  } catch (error) {
    console.error("Seed error:", error.message);
    process.exit(1);
  }
};

seed();
