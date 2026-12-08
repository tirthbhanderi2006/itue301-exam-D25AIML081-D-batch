const parcelEvents = require("../events/parcelEvents");

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

parcelEvents.on("parcel-booked", async (payload) => {
  const { trackingId, destinationCity, customerEmail } = payload || {};
  const startTime = new Date().toISOString();
  console.log(`[NOTIFY] start | trackingId=${trackingId} | to=${customerEmail} | destination=${destinationCity} | time=${startTime}`);

  try {
    await delay(2000);
    const endTime = new Date().toISOString();
    console.log(`[NOTIFY] done  | trackingId=${trackingId} | SMS notification sent to ${customerEmail} for parcel to ${destinationCity} | time=${endTime}`);
  } catch (error) {
    console.error("[NOTIFY] error | Failed to send notification:", error.message);
  }
});
