const validateParcel = (req, res, next) => {
  const { destinationCity, weightKg, serviceType } = req.body || {};
  const errors = [];

  if (!destinationCity || typeof destinationCity !== "string" || destinationCity.trim() === "") {
    errors.push("Destination city is required.");
  }

  const weight = Number(weightKg);
  if (
    weightKg === undefined ||
    weightKg === null ||
    typeof weightKg === "boolean" ||
    Array.isArray(weightKg) ||
    String(weightKg).trim() === "" ||
    !Number.isFinite(weight)
  ) {
    errors.push("Weight must be a valid number.");
  } else if (weight < 0.1 || weight > 30) {
    errors.push("Weight must be between 0.1 and 30 kg.");
  }

  const allowedServiceTypes = ["standard", "express"];
  if (!serviceType || typeof serviceType !== "string" || !allowedServiceTypes.includes(serviceType)) {
    errors.push("Service type must be standard or express.");
  }

  if (errors.length > 0) {
    return res.status(400).json({ success: false, message: "Validation failed.", errors });
  }

  next();
};

module.exports = validateParcel;
