const Parcel = require("../models/Parcel");
const Hub = require("../models/Hub");
const Customer = require("../models/Customer");
const parcelEvents = require("../events/parcelEvents");

const populateOpsQuery = (query) =>
  query
    .populate("originHubId", "name city")
    .populate("customerId", "name email")
    .populate("assignedAgentId", "name email");

const computeCharge = (weightKg, serviceType) => {
  const base = 50 + 20 * Number(weightKg);
  const multiplier = serviceType === "express" ? 1.5 : 1;
  return Math.round(base * multiplier);
};

const generateTrackingId = () => {
  const ts = Date.now().toString().slice(-8);
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `SP${ts}${rand}`;
};

const createParcel = async (req, res, next) => {
  try {
    const { originHubId, destinationCity, weightKg, serviceType } = req.body || {};

    if (!originHubId || typeof originHubId !== "string" || originHubId.trim() === "") {
      return res.status(400).json({ success: false, message: "Origin hub is required." });
    }

    const hub = await Hub.findById(originHubId);
    if (!hub) {
      return res.status(400).json({ success: false, message: "Origin hub does not exist." });
    }
    if (!hub.isOperational) {
      return res.status(400).json({ success: false, message: "Origin hub is not operational." });
    }

    const charge = computeCharge(weightKg, serviceType);
    const trackingId = generateTrackingId();

    const parcel = await Parcel.create({
      trackingId,
      customerId: req.user.id,
      originHubId,
      destinationCity: destinationCity.trim(),
      weightKg: Number(weightKg),
      serviceType,
      charge,
      status: "booked",
    });

    const populated = await Parcel.findById(parcel._id).populate("originHubId", "name city");

    parcelEvents.emit("parcel-booked", {
      trackingId: populated.trackingId,
      destinationCity: populated.destinationCity,
      customerEmail: req.user.email || "unknown",
    });

    return res.status(201).json({
      success: true,
      message: "Parcel booked successfully.",
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

const getMyParcels = async (req, res, next) => {
  try {
    const parcels = await Parcel.find({ customerId: req.user.id })
      .populate("originHubId", "name city")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: parcels.length,
      data: parcels,
    });
  } catch (error) {
    next(error);
  }
};

const getAllParcels = async (req, res, next) => {
  try {
    const filter = req.user.role === "agent" ? { assignedAgentId: req.user.id } : {};
    const parcels = await populateOpsQuery(Parcel.find(filter)).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: parcels.length,
      data: parcels,
    });
  } catch (error) {
    next(error);
  }
};

const assignParcelAgent = async (req, res, next) => {
  try {
    const { agentId } = req.body || {};
    const parcel = await Parcel.findById(req.params.id);

    if (!parcel) {
      return res.status(404).json({ success: false, message: "Parcel not found." });
    }

    if (parcel.status === "cancelled") {
      return res.status(400).json({ success: false, message: "Cancelled parcels cannot be assigned." });
    }

    if (agentId === null || agentId === "") {
      parcel.assignedAgentId = null;
    } else {
      if (typeof agentId !== "string") {
        return res.status(400).json({ success: false, message: "Valid agentId is required." });
      }
      const agent = await Customer.findById(agentId);
      if (!agent || agent.role !== "agent") {
        return res.status(400).json({ success: false, message: "Selected user is not a valid delivery agent." });
      }
      parcel.assignedAgentId = agent._id;
    }

    await parcel.save();
    const populated = await populateOpsQuery(Parcel.findById(parcel._id));

    return res.status(200).json({
      success: true,
      message: parcel.assignedAgentId ? "Parcel assigned to delivery agent." : "Parcel unassigned.",
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

const cancelParcel = async (req, res, next) => {
  try {
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({ success: false, message: "Parcel not found." });
    }

    if (parcel.customerId.toString() !== req.user.id && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "You can only cancel your own parcel.",
      });
    }

    if (parcel.status !== "booked") {
      return res.status(400).json({
        success: false,
        message: "Only booked parcels can be cancelled.",
      });
    }

    parcel.status = "cancelled";
    await parcel.save();
    const populated = await Parcel.findById(parcel._id).populate("originHubId", "name city");

    return res.status(200).json({
      success: true,
      message: "Parcel cancelled successfully.",
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

const STATUS_FLOW = ["booked", "in-transit", "out-for-delivery", "delivered"];

const updateParcelStatus = async (req, res, next) => {
  try {
    const { status: nextStatus } = req.body || {};
    if (typeof nextStatus !== "string") {
      return res.status(400).json({ success: false, message: "Invalid status value." });
    }
    const parcel = await Parcel.findById(req.params.id);

    if (!parcel) {
      return res.status(404).json({ success: false, message: "Parcel not found." });
    }

    if (
      req.user.role === "agent" &&
      parcel.assignedAgentId &&
      parcel.assignedAgentId.toString() !== req.user.id
    ) {
      return res.status(403).json({
        success: false,
        message: "This parcel is assigned to another agent.",
      });
    }

    if (parcel.status === "cancelled") {
      return res.status(400).json({ success: false, message: "Cancelled parcels cannot be updated." });
    }

    const currentIndex = STATUS_FLOW.indexOf(parcel.status);
    const nextIndex = STATUS_FLOW.indexOf(nextStatus);

    if (nextIndex === -1) {
      return res.status(400).json({ success: false, message: "Invalid status value." });
    }

    if (nextIndex !== currentIndex + 1) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition. Parcel can only move forward from '${parcel.status}' to '${STATUS_FLOW[currentIndex + 1] || "none"}'.`,
      });
    }

    parcel.status = nextStatus;
    await parcel.save();
    const populated = await populateOpsQuery(Parcel.findById(parcel._id));

    return res.status(200).json({
      success: true,
      message: "Parcel status updated.",
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createParcel,
  getMyParcels,
  getAllParcels,
  cancelParcel,
  assignParcelAgent,
  updateParcelStatus,
  computeCharge,
};
