const express = require("express");
const { register, login, getAgents } = require("../controllers/authController");
const authGuard = require("../middleware/authGuard");
const authorize = require("../middleware/authorize");

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.get("/agents", authGuard, authorize("admin"), getAgents);

module.exports = router;
