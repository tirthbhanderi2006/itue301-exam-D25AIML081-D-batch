const NodeCache = require("node-cache");
const Hub = require("../models/Hub");

const hubCache = new NodeCache({ stdTTL: 60, checkperiod: 120 });
const HUBS_CACHE_KEY = "hubs:all";

const getHubs = async (req, res, next) => {
  try {
    const cached = hubCache.get(HUBS_CACHE_KEY);
    if (cached) {
      res.set("X-Cache", "HIT");
      return res.status(200).json({
        success: true,
        count: cached.length,
        data: cached,
      });
    }

    const hubs = await Hub.find().sort({ name: 1 }).lean();
    hubCache.set(HUBS_CACHE_KEY, hubs);
    res.set("X-Cache", "MISS");
    return res.status(200).json({
      success: true,
      count: hubs.length,
      data: hubs,
    });
  } catch (error) {
    next(error);
  }
};

const updateHub = async (req, res, next) => {
  try {
    const hub = await Hub.findById(req.params.id);
    if (!hub) {
      return res.status(404).json({ success: false, message: "Hub not found." });
    }

    hub.isOperational = !hub.isOperational;
    await hub.save();

    hubCache.del(HUBS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      message: "Hub operational status updated.",
      data: hub,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getHubs, updateHub, hubCache, HUBS_CACHE_KEY };
