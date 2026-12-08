require("dotenv").config();
const mongoose = require("mongoose");
const Hub = require("./models/Hub");

const hubs = [
  { name: "Anand Central Hub", city: "Anand", pincode: "388001", isOperational: true },
  { name: "Ahmedabad West Hub", city: "Ahmedabad", pincode: "380015", isOperational: true },
  { name: "Vadodara Hub", city: "Vadodara", pincode: "390001", isOperational: false },
];

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB");

    const existing = await Hub.countDocuments();
    if (existing > 0) {
      console.log(`Hubs already exist (${existing}). Skipping seed.`);
      process.exit(0);
    }

    const created = await Hub.insertMany(hubs);
    console.log(`Seeded ${created.length} hubs:`);
    created.forEach((h) => console.log(` - ${h.name} (${h.city}) operational=${h.isOperational}`));
    process.exit(0);
  } catch (error) {
    console.error("Seed error:", error.message);
    process.exit(1);
  }
};

seed();
