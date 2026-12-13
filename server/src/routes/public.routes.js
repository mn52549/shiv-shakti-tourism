
const express = require("express");
const router = express.Router();
const pool = require("../db");

// =====================================
// PUBLIC WEBSITE BRANDING
// =====================================


router.get("/branding", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
        settings->>'company_name' AS company_name,
        settings->>'logo_url' AS logo_url,
        settings->>'whatsapp' AS whatsapp,
        settings->>'phone' AS phone,
        settings->>'email' AS email,
        settings->>'address' AS address,
        settings->>'website_url' AS website_url,
        settings->>'description' AS description
       FROM site_settings
       WHERE id = 1`
    );

    if (result.rows.length === 0) {
      return res.json({
        success: true,
        branding: {
          company_name: "Shiv Shakti Tourism",
          logo_url: "",
          whatsapp: "",
          phone: "",
          email: "",
          address: "",
          website_url: "",
          description: "",
        },
      });
    }

    res.json({
      success: true,
      branding: result.rows[0],
    });
  } catch (error) {
    console.error("Public branding error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to load website branding.",
    });
  }
});


// =====================================
// PUBLIC WEBSITE VEHICLES
// =====================================

router.get("/vehicles", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
        id,
        name,
        category,
        seats,
        luggage_capacity,
        description,
        image_url,
        is_featured
       FROM vehicles
       WHERE is_active = TRUE
       ORDER BY is_featured DESC, id DESC`
    );

    res.json({
      success: true,
      vehicles: result.rows,
    });
  } catch (error) {
    console.error("Public vehicles error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch vehicles.",
    });
  }
});


// =====================================
// GET PUBLIC RIVER TRIPS
// =====================================

router.get("/trips", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        id,
        name,
        slug,
        description,
        starting_location,
        destination,
        duration,
        base_price
      FROM trips
      WHERE is_active = true
      ORDER BY id DESC
    `);

    res.json({
      success: true,
      trips: result.rows,
    });
  } catch (error) {
    console.error("Public trips error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch public trips.",
    });
  }
});


// =====================================
// PUBLIC CUSTOMER TRIP ENQUIRY
// =====================================



router.post("/enquiries", async (req, res) => {
  const {
    full_name,
    email,
    phone,
    trip_type,
    trip_id,
    pickup_location,
    destination,
    return_date,
    travel_date,
    passengers,
    customer_note,
  } = req.body;

  const isCustom = trip_type === "custom";

  // BASIC VALIDATION
  if (
    !full_name?.trim() ||
    !phone?.trim() ||
    !travel_date ||
    !passengers
  ) {
    return res.status(400).json({
      success: false,
      message: "Please fill all required fields.",
    });
  }

  // TRIP TYPE VALIDATION
  if (!["package", "custom"].includes(trip_type)) {
    return res.status(400).json({
      success: false,
      message: "Please select a valid trip type.",
    });
  }

  const passengerCount = Number(passengers);

  if (
    !Number.isInteger(passengerCount) ||
    passengerCount < 1 ||
    passengerCount > 50
  ) {
    return res.status(400).json({
      success: false,
      message: "Please enter a valid passenger count.",
    });
  }

  let selectedTripId = null;
  let pickupLocation = "";
  let dropLocation = "";
  let tripDays = null;
  let estimatedQuote = null;
  let returnDate = null;

  // VALIDATE START DATE
  const startDate = new Date(`${travel_date}T00:00:00.000Z`);

  if (
    Number.isNaN(startDate.getTime()) ||
    startDate.toISOString().slice(0, 10) !== travel_date ||
    travel_date < new Date().toISOString().slice(0, 10)
  ) {
    return res.status(400).json({
      success: false,
      message: "Please select a valid future travel date.",
    });
  }

  if (isCustom) {
    // CUSTOM TRIP VALIDATION
    if (
      !pickup_location?.trim() ||
      !destination?.trim() ||
      !return_date
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter pickup, destination, start date and return date.",
      });
    }

    if (
      pickup_location.trim().length > 200 ||
      destination.trim().length > 200
    ) {
      return res.status(400).json({
        success: false,
        message: "Pickup and drop locations must be under 200 characters.",
      });
    }

    const endDate = new Date(`${return_date}T00:00:00.000Z`);

    if (
      Number.isNaN(endDate.getTime()) ||
      endDate.toISOString().slice(0, 10) !== return_date
    ) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid return date.",
      });
    }

    if (return_date < travel_date) {
      return res.status(400).json({
        success: false,
        message: "Return date cannot be before the travel start date.",
      });
    }

    // CALCULATE TRIP DURATION INCLUDING BOTH DATES
    const difference =
      endDate.getTime() - startDate.getTime();

    tripDays = Math.floor(difference / 86400000) + 1;

    if (tripDays > 365) {
      return res.status(400).json({
        success: false,
        message: "Trip duration cannot exceed 365 days.",
      });
    }

    returnDate = return_date;
    pickupLocation = pickup_location.trim();
    dropLocation = destination.trim();

  } else {
    // EXISTING PACKAGE VALIDATION
    selectedTripId = Number(trip_id);

    if (
      !Number.isSafeInteger(selectedTripId) ||
      selectedTripId < 1
    ) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid trip.",
      });
    }
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // FETCH EXISTING TRIP ONLY FOR PACKAGE BOOKINGS
    if (!isCustom) {
      const tripResult = await client.query(
        `SELECT id, starting_location, destination, base_price
         FROM trips
         WHERE id = $1 AND is_active = TRUE`,
        [selectedTripId]
      );

      if (tripResult.rows.length === 0) {
        await client.query("ROLLBACK");

        return res.status(400).json({
          success: false,
          message: "Selected trip is unavailable.",
        });
      }

      const trip = tripResult.rows[0];

      pickupLocation = trip.starting_location;
      dropLocation = trip.destination;
      estimatedQuote = trip.base_price;
    }

    // FIND EXISTING CUSTOMER
    const customerResult = await client.query(
      `SELECT id
       FROM customers
       WHERE phone = $1
       ORDER BY id ASC
       LIMIT 1`,
      [phone.trim()]
    );

    let customerId;

    if (customerResult.rows.length > 0) {
      customerId = customerResult.rows[0].id;

      await client.query(
        `UPDATE customers
         SET full_name = $1,
             email = COALESCE($2, email)
         WHERE id = $3`,
        [
          full_name.trim(),
          email?.trim() || null,
          customerId,
        ]
      );
    } else {
      const newCustomer = await client.query(
        `INSERT INTO customers (full_name, email, phone)
         VALUES ($1, $2, $3)
         RETURNING id`,
        [
          full_name.trim(),
          email?.trim() || null,
          phone.trim(),
        ]
      );

      customerId = newCustomer.rows[0].id;
    }

    // GENERATE BOOKING REFERENCE
    const bookingCode =
      "SST-" +
      Date.now().toString(36).toUpperCase() +
      "-" +
      Math.random().toString(36).substring(2, 7).toUpperCase();

    // SAVE BOOKING
    const bookingResult = await client.query(
      `INSERT INTO bookings (
        booking_code,
        customer_id,
        trip_id,
        trip_type,
        pickup_location,
        destination,
        trip_days,
        travel_date,
        return_date,
        passengers,
        status,
        estimated_quote,
        customer_note
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'pending', $11, $12)
      RETURNING id, booking_code, status, trip_type, travel_date, return_date, trip_days`,
      [
        bookingCode,
        customerId,
        selectedTripId,
        trip_type,
        pickupLocation,
        dropLocation,
        tripDays,
        travel_date,
        returnDate,
        passengerCount,
        estimatedQuote,
        customer_note?.trim() || null,
      ]
    );

    await client.query("COMMIT");

    return res.status(201).json({
      success: true,
      message: "Your trip enquiry has been submitted successfully.",
      booking: bookingResult.rows[0],
    });

  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Public enquiry error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to submit your enquiry. Please try again.",
    });

  } finally {
    client.release();
  }
});





module.exports = router;
