const express = require("express");
const {
  createParcel,
  getMyParcels,
  getAllParcels,
  cancelParcel,
  assignParcelAgent,
  updateParcelStatus,
} = require("../controllers/parcelController");
const authGuard = require("../middleware/authGuard");
const authorize = require("../middleware/authorize");
const validateParcel = require("../middleware/validateParcel");

const router = express.Router();

router.get("/", authGuard, authorize("agent", "admin"), getAllParcels);
router.post("/", authGuard, authorize("customer", "admin"), validateParcel, createParcel);
router.get("/my", authGuard, authorize("customer", "admin"), getMyParcels);
router.patch("/:id/cancel", authGuard, authorize("customer", "admin"), cancelParcel);
router.patch("/:id/assign", authGuard, authorize("admin"), assignParcelAgent);
router.patch("/:id/status", authGuard, authorize("agent", "admin"), updateParcelStatus);

module.exports = router;
