const multer = require("multer");
const cloudinary = require("../config/cloudinary");
const { Readable } = require("stream");
const express = require("express");
const bcrypt = require("bcrypt");
const { z } = require("zod");
const pool = require("../db");
const {
  authenticate,
  requireAdmin,
} = require("../middleware/auth");

const router = express.Router();


const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 2 * 1024 * 1024, // Maximum 2 MB
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.mimetype)) {
      return cb(
        new Error("Only JPG, PNG and WEBP images are allowed.")
      );
    }

    cb(null, true);
  },
});


// All routes require authenticated admin access
router.use(authenticate, requireAdmin);

// DASHBOARD STATISTICS
router.get("/dashboard", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        (SELECT COUNT(*) FROM bookings)::int AS total_bookings,
        (SELECT COUNT(*) FROM customers)::int AS total_customers,
        (SELECT COUNT(*) FROM vehicles WHERE is_active = TRUE)::int AS active_vehicles,
        (SELECT COUNT(*) FROM trips WHERE is_active = TRUE)::int AS active_trips,
        (SELECT COUNT(*) FROM bookings WHERE status = 'pending')::int AS pending_bookings,
        (SELECT COALESCE(SUM(final_amount), 0)
         FROM bookings WHERE status = 'completed') AS total_revenue
    `);

    res.json({
      success: true,
      dashboard: result.rows[0],
    });
  } catch (error) {
    console.error("Dashboard:", error.message);
    res.status(500).json({
      success: false,
      message: "Unable to load dashboard.",
    });
  }
});

// LIST VEHICLES
/*router.get("/vehicles", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM vehicles ORDER BY id DESC"
    );

    res.json({ success: true, vehicles: result.rows });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to fetch vehicles.",
    });
  }
});*/


// GET ALL VEHICLES WITH BOOKING AVAILABILITY
router.get("/vehicles", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        v.*,
        CASE
          WHEN EXISTS (
            SELECT 1
            FROM bookings b
            WHERE b.vehicle_id = v.id
              AND b.status NOT IN ('completed', 'cancelled')
          )
          THEN false
          ELSE true
        END AS is_available,

        (
          SELECT b.id
          FROM bookings b
          WHERE b.vehicle_id = v.id
            AND b.status NOT IN ('completed', 'cancelled')
          ORDER BY b.created_at DESC
          LIMIT 1
        ) AS assigned_booking_id,

        (
          SELECT b.booking_code
          FROM bookings b
          WHERE b.vehicle_id = v.id
            AND b.status NOT IN ('completed', 'cancelled')
          ORDER BY b.created_at DESC
          LIMIT 1
        ) AS assigned_booking_code

      FROM vehicles v
      ORDER BY v.id DESC
    `);

    res.json({
      success: true,
      vehicles: result.rows,
    });
  } catch (error) {
    console.error("Get vehicles with availability error:", error);
    res.status(500).json({ message: "Server error" });
  }
});


// =====================================
// UPLOAD VEHICLE IMAGE
// =====================================

router.post("/vehicles/image", (req, res, next) => {
  upload.single("image")(req, res, (error) => {
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.message || "Invalid image upload.",
      });
    }

    next();
  });
}, async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select a vehicle image.",
      });
    }

    const uploadResult = await new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: "shiv-shakti-tourism/vehicles",
          resource_type: "image",
        },
        (error, result) => {
          if (error) reject(error);
          else resolve(result);
        }
      );

      Readable.from(req.file.buffer).pipe(uploadStream);
    });

    res.json({
      success: true,
      message: "Vehicle image uploaded successfully.",
      image_url: uploadResult.secure_url,
    });

  } catch (error) {
    console.error("Vehicle image upload:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to upload vehicle image.",
    });
  }
});

// ADD VEHICLE
router.post("/vehicles", async (req, res) => {
  const schema = z.object({
    name: z.string().trim().min(2).max(120),
    category: z.string().max(80).optional().nullable(),
    seats: z.number().int().min(1).max(100),
    luggage_capacity: z.number().int().min(0).optional().default(0),
    description: z.string().max(2000).optional().nullable(),
    image_url: z.string().url().optional().nullable(),
    is_featured: z.boolean().optional().default(false),
  });

  const validation = schema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid vehicle details.",
      errors: validation.error.issues,
    });
  }

  try {
    const v = validation.data;

    const result = await pool.query(
      `INSERT INTO vehicles
       (name, category, seats, luggage_capacity,
        description, image_url, is_featured)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        v.name, v.category, v.seats, v.luggage_capacity,
        v.description, v.image_url, v.is_featured
      ]
    );

    res.status(201).json({
      success: true,
      message: "Vehicle added successfully.",
      vehicle: result.rows[0],
    });
  } catch (error) {
    console.error("Add vehicle:", error.message);
    res.status(500).json({
      success: false,
      message: "Unable to add vehicle.",
    });
  }
});

// UPDATE VEHICLE
router.put("/vehicles/:id", async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({
      success: false,
      message: "Invalid vehicle ID.",
    });
  }

  const schema = z.object({
    name: z.string().trim().min(2).max(120),
    category: z.string().max(80).optional().nullable(),
    seats: z.number().int().min(1).max(100),
    luggage_capacity: z.number().int().min(0),
    description: z.string().max(2000).optional().nullable(),
    image_url: z.string().url().optional().nullable(),
    is_featured: z.boolean(),
    is_active: z.boolean(),
  });

  const validation = schema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid vehicle details.",
      errors: validation.error.issues,
    });
  }

  try {
    const v = validation.data;

    const result = await pool.query(
      `UPDATE vehicles SET
       name=$1, category=$2, seats=$3,
       luggage_capacity=$4, description=$5,
       image_url=$6, is_featured=$7, is_active=$8
       WHERE id=$9 RETURNING *`,
      [
        v.name, v.category, v.seats, v.luggage_capacity,
        v.description, v.image_url, v.is_featured,
        v.is_active, id
      ]
    );

    if (!result.rows[0]) {
      return res.status(404).json({
        success: false,
        message: "Vehicle not found.",
      });
    }

    res.json({
      success: true,
      message: "Vehicle updated successfully.",
      vehicle: result.rows[0],
    });
  } catch (error) {
    console.error("Update vehicle:", error.message);
    res.status(500).json({
      success: false,
      message: "Unable to update vehicle.",
    });
  }
});

// LIST RIVER TRIPS
router.get("/trips", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM trips ORDER BY id DESC"
    );

    res.json({ success: true, trips: result.rows });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to fetch trips.",
    });
  }
});

// ADD RIVER TRIP
router.post("/trips", async (req, res) => {
  const schema = z.object({
    name: z.string().trim().min(2).max(180),
    slug: z.string().trim().min(2).max(200)
      .regex(/^[a-z0-9-]+$/),
    description: z.string().max(3000).optional().nullable(),
    starting_location: z.string().trim().min(2).max(180),
    destination: z.string().trim().min(2).max(180),
    duration: z.string().max(100).optional().nullable(),
    base_price: z.number().positive().optional().nullable(),
  });

  const validation = schema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid river trip details.",
      errors: validation.error.issues,
    });
  }

  try {
    const t = validation.data;

    const result = await pool.query(
      `INSERT INTO trips
       (name, slug, description, starting_location,
        destination, duration, base_price)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       RETURNING *`,
      [
        t.name, t.slug, t.description,
        t.starting_location, t.destination,
        t.duration, t.base_price
      ]
    );

    res.status(201).json({
      success: true,
      message: "River trip added successfully.",
      trip: result.rows[0],
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "This trip slug already exists.",
      });
    }

    console.error("Add trip:", error.message);
    res.status(500).json({
      success: false,
      message: "Unable to add river trip.",
    });
  }
});

// UPDATE RIVER TRIP
router.put("/trips/:id", async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({
      success: false,
      message: "Invalid trip ID.",
    });
  }

  const schema = z.object({
    name: z.string().trim().min(2).max(180),
    slug: z.string().trim().min(2).max(200)
      .regex(/^[a-z0-9-]+$/),
    description: z.string().max(3000).optional().nullable(),
    starting_location: z.string().trim().min(2).max(180),
    destination: z.string().trim().min(2).max(180),
    duration: z.string().max(100).optional().nullable(),
    base_price: z.number().positive().optional().nullable(),
    is_active: z.boolean(),
  });

  const validation = schema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid river trip details.",
      errors: validation.error.issues,
    });
  }

  try {
    const t = validation.data;

    const result = await pool.query(
      `UPDATE trips SET
       name=$1, slug=$2, description=$3,
       starting_location=$4, destination=$5,
       duration=$6, base_price=$7, is_active=$8
       WHERE id=$9 RETURNING *`,
      [
        t.name, t.slug, t.description,
        t.starting_location, t.destination,
        t.duration, t.base_price, t.is_active, id
      ]
    );

    if (!result.rows[0]) {
      return res.status(404).json({
        success: false,
        message: "River trip not found.",
      });
    }

    res.json({
      success: true,
      message: "River trip updated successfully.",
      trip: result.rows[0],
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "This trip slug already exists.",
      });
    }

    res.status(500).json({
      success: false,
      message: "Unable to update river trip.",
    });
  }
});

// LIST CUSTOMERS
router.get("/customers", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, full_name, email, phone, created_at
       FROM customers ORDER BY id DESC`
    );

    res.json({ success: true, customers: result.rows });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to fetch customers.",
    });
  }
});

// LIST ADMIN USERS
router.get("/admins", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, full_name, email, role, is_active, created_at
       FROM admins ORDER BY id DESC`
    );

    res.json({ success: true, admins: result.rows });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to fetch administrators.",
    });
  }
});

// CREATE ANOTHER ADMIN
router.post("/admins", async (req, res) => {
  const schema = z.object({
    full_name: z.string().trim().min(2).max(150),
    email: z.string().trim().email().max(150)
      .transform(v => v.toLowerCase()),
    password: z.string().min(12).max(72),
  });

  const validation = schema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid admin details.",
      errors: validation.error.issues,
    });
  }

  try {
    const { full_name, email, password } = validation.data;
    const passwordHash = await bcrypt.hash(password, 12);

    const result = await pool.query(
      `INSERT INTO admins
       (full_name, email, password_hash, role)
       VALUES ($1, $2, $3, 'admin')
       RETURNING id, full_name, email, role, is_active`,
      [full_name, email, passwordHash]
    );

    res.status(201).json({
      success: true,
      message: "Administrator created successfully.",
      admin: result.rows[0],
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "An administrator with this email already exists.",
      });
    }

    res.status(500).json({
      success: false,
      message: "Unable to create administrator.",
    });
  }
});

// ACTIVATE / DEACTIVATE ADMIN
router.patch("/admins/:id/status", async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({
      success: false,
      message: "Invalid admin ID.",
    });
  }

  const schema = z.object({
    is_active: z.boolean(),
  });

  const validation = schema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      message: "is_active must be true or false.",
    });
  }

  if (String(req.auth.id) === String(id) &&
      validation.data.is_active === false) {
    return res.status(400).json({
      success: false,
      message: "You cannot deactivate your own account.",
    });
  }

  try {
    const result = await pool.query(
      `UPDATE admins SET is_active=$1
       WHERE id=$2
       RETURNING id, full_name, email, role, is_active`,
      [validation.data.is_active, id]
    );

    if (!result.rows[0]) {
      return res.status(404).json({
        success: false,
        message: "Administrator not found.",
      });
    }

    res.json({
      success: true,
      message: "Administrator status updated.",
      admin: result.rows[0],
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to update administrator.",
    });
  }
});


const bookingStatuses = [
  "pending",
  "confirmed",
  "driver_assigned",
  "trip_started",
  "completed",
  "cancelled",
];

// VIEW ALL BOOKINGS
router.get("/bookings", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        b.*,
        c.full_name AS customer_name,
        c.phone AS customer_phone,
        v.name AS vehicle_name,
        t.name AS trip_name
      FROM bookings b
      JOIN customers c ON c.id = b.customer_id
      LEFT JOIN vehicles v ON v.id = b.vehicle_id
      LEFT JOIN trips t ON t.id = b.trip_id
      ORDER BY b.created_at DESC
    `);

    res.json({
      success: true,
      bookings: result.rows,
    });
  } catch (error) {
    console.error("Bookings:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch bookings.",
    });
  }
});



// ASSIGN OR CHANGE VEHICLE FOR A BOOKING
router.patch("/bookings/:id/vehicle", async (req, res) => {
  const bookingId = Number(req.params.id);
  const vehicleId =
    req.body.vehicle_id === null || req.body.vehicle_id === ""
      ? null
      : Number(req.body.vehicle_id);

  if (!Number.isSafeInteger(bookingId) || bookingId <= 0) {
    return res.status(400).json({
      success: false,
      message: "Invalid booking ID.",
    });
  }

  if (
    vehicleId !== null &&
    (!Number.isSafeInteger(vehicleId) || vehicleId <= 0)
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid vehicle ID.",
    });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Find and lock the booking
    const bookingResult = await client.query(
      `SELECT id, status, vehicle_id
       FROM bookings
       WHERE id = $1
       FOR UPDATE`,
      [bookingId]
    );

    if (bookingResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({
        success: false,
        message: "Booking not found.",
      });
    }

    const booking = bookingResult.rows[0];

    // Do not assign vehicles to completed or cancelled bookings
    if (["completed", "cancelled"].includes(booking.status)) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        success: false,
        message: "Cannot assign a vehicle to a completed or cancelled booking.",
      });
    }

    if (vehicleId !== null) {
      // Check that the vehicle exists and is active
      const vehicleResult = await client.query(
        `SELECT id, name, is_active
         FROM vehicles
         WHERE id = $1
         FOR UPDATE`,
        [vehicleId]
      );

      if (vehicleResult.rows.length === 0) {
        await client.query("ROLLBACK");
        return res.status(404).json({
          success: false,
          message: "Vehicle not found.",
        });
      }

      if (!vehicleResult.rows[0].is_active) {
        await client.query("ROLLBACK");
        return res.status(400).json({
          success: false,
          message: "This vehicle is inactive and cannot be assigned.",
        });
      }

      // Check whether another active booking already uses this vehicle
      const allocationResult = await client.query(
        `SELECT id
         FROM bookings
         WHERE vehicle_id = $1
           AND id <> $2
           AND status NOT IN ('completed', 'cancelled')
         LIMIT 1`,
        [vehicleId, bookingId]
      );

      if (allocationResult.rows.length > 0) {
        await client.query("ROLLBACK");
        return res.status(409).json({
          success: false,
          message: "This vehicle is already assigned to another active booking.",
        });
      }
    }

    // Assign or remove the vehicle
    await client.query(
      `UPDATE bookings
       SET vehicle_id = $1,
           updated_at = NOW()
       WHERE id = $2`,
      [vehicleId, bookingId]
    );

    // Get updated booking details
    const updatedResult = await client.query(
      `SELECT
         b.*,
         v.name AS vehicle_name
       FROM bookings b
       LEFT JOIN vehicles v ON v.id = b.vehicle_id
       WHERE b.id = $1`,
      [bookingId]
    );

    await client.query("COMMIT");

    res.json({
      success: true,
      message: vehicleId
        ? "Vehicle assigned successfully."
        : "Vehicle removed from booking successfully.",
      booking: updatedResult.rows[0],
    });
  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Assign booking vehicle error:", error);

    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "This vehicle has already been assigned to another active booking.",
      });
    }

    res.status(500).json({
      success: false,
      message: "Server error while assigning vehicle.",
    });
  } finally {
    client.release();
  }
});


// UPDATE BOOKING STATUS
router.patch("/bookings/:id/status", async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({
      success: false,
      message: "Invalid booking ID.",
    });
  }

  const schema = z.object({
    status: z.enum(bookingStatuses),
  });

  const validation = schema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid booking status.",
    });
  }

  try {
    const result = await pool.query(
      `UPDATE bookings
       SET status = $1, updated_at = NOW()
       WHERE id = $2
       RETURNING *`,
      [validation.data.status, id]
    );

    if (!result.rows[0]) {
      return res.status(404).json({
        success: false,
        message: "Booking not found.",
      });
    }

    res.json({
      success: true,
      message: "Booking status updated successfully.",
      booking: result.rows[0],
    });
  } catch (error) {
    console.error("Update booking:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to update booking.",
    });
  }
});



// UPDATE BOOKING PRICE
router.patch("/bookings/:id/price", async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({
      success: false,
      message: "Invalid booking ID.",
    });
  }

  const schema = z.object({
    final_amount: z.number().finite().nonnegative(),
  });

  const validation = schema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      message: "Enter a valid booking price.",
    });
  }

  try {
    const result = await pool.query(
      `UPDATE bookings
       SET final_amount = $1,
           updated_at = NOW()
       WHERE id = $2
       RETURNING *`,
      [validation.data.final_amount, id]
    );

    if (!result.rows[0]) {
      return res.status(404).json({
        success: false,
        message: "Booking not found.",
      });
    }

    res.json({
      success: true,
      message: "Booking price updated successfully.",
      booking: result.rows[0],
    });
  } catch (error) {
    console.error("Update booking price:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to update booking price.",
    });
  }
});


// =====================================
// WEBSITE SETTINGS
// =====================================

// GET WEBSITE SETTINGS
router.get("/settings", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT settings, updated_at
       FROM site_settings
       WHERE id = 1`
    );

    if (!result.rows[0]) {
      return res.status(404).json({
        success: false,
        message: "Website settings not found.",
      });
    }

    res.json({
      success: true,
      settings: result.rows[0].settings,
      updated_at: result.rows[0].updated_at,
    });
  } catch (error) {
    console.error("Get settings:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch website settings.",
    });
  }
});


// UPDATE WEBSITE SETTINGS
router.put("/settings", async (req, res) => {
  const settingsSchema = z.object({
  company_name: z.string().trim().min(1).max(150),
  phone: z.string().trim().max(30),
  whatsapp: z.string().trim().max(30),
  email: z.string().trim().max(150).email().or(z.literal("")),
  address: z.string().trim().max(500),
  website_url: z.string().trim().max(250),
  description: z.string().trim().max(2000),
  page_title: z.string().trim().max(150),
  meta_description: z.string().trim().max(300),
  logo_url: z.string().trim().max(1000).nullable().optional(),
}).strict();

  const validation = settingsSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid settings data. Check all fields.",
      errors: validation.error.flatten().fieldErrors,
    });
  }

  try {
    const settings = validation.data;

    const result = await pool.query(
      `INSERT INTO site_settings (id, settings, updated_at)
       VALUES (1, $1::jsonb, NOW())
       ON CONFLICT (id)
       DO UPDATE SET
         settings = EXCLUDED.settings,
         updated_at = NOW()
       RETURNING settings, updated_at`,
      [JSON.stringify(settings)]
    );

    res.json({
      success: true,
      message: "Website settings updated successfully.",
      settings: result.rows[0].settings,
      updated_at: result.rows[0].updated_at,
    });
  } catch (error) {
    console.error("Update settings:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to update website settings.",
    });
  }
});





// =====================================
// UPLOAD COMPANY LOGO
// =====================================

router.post("/settings/logo", (req, res, next) => {
  upload.single("logo")(req, res, (error) => {
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.message || "Invalid image upload.",
      });
    }

    next();
  });
}, async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select a logo image.",
      });
    }

    const uploadResult = await new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: "shiv-shakti-tourism",
          public_id: "company-logo",
          overwrite: true,
          resource_type: "image",
        },
        (error, result) => {
          if (error) reject(error);
          else resolve(result);
        }
      );

      Readable.from(req.file.buffer).pipe(uploadStream);
    });

    const result = await pool.query(
      `UPDATE site_settings
       SET settings = jsonb_set(
         settings,
         '{logo_url}',
         to_jsonb($1::text),
         true
       ),
       updated_at = NOW()
       WHERE id = 1
       RETURNING settings`,
      [uploadResult.secure_url]
    );

    if (!result.rows[0]) {
      return res.status(404).json({
        success: false,
        message: "Website settings not found.",
      });
    }

    res.json({
      success: true,
      message: "Company logo uploaded successfully.",
      logo_url: result.rows[0].settings.logo_url,
    });

  } catch (error) {
    console.error("Logo upload:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to upload company logo.",
    });
  }
});

module.exports = router;