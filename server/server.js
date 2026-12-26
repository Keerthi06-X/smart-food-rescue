
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const dotenv = require("dotenv");
const path = require("path");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const User = require("./models/User");
const Food = require("./models/Food");
const Request = require("./models/Request");

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

// ======================================
// DATE HELPERS
// ======================================

const getTodayUTC = () => {
  const now = new Date();

  return new Date(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate()
    )
  );
};

const getDaysRemaining = (expiryDate) => {
  const expiry = new Date(expiryDate);
  const today = getTodayUTC();

  const expiryDay = Date.UTC(
    expiry.getUTCFullYear(),
    expiry.getUTCMonth(),
    expiry.getUTCDate()
  );

  return Math.round(
    (expiryDay - today.getTime()) / (1000 * 60 * 60 * 24)
  );
};

const getExpiryAlert = (expiryDate) => {
  const daysRemaining = getDaysRemaining(expiryDate);

  if (daysRemaining < 0) return "expired";
  if (daysRemaining === 0) return "expires today";
  if (daysRemaining === 1) return "expiring tomorrow";

  return "fresh";
};

// ======================================
// FRONTEND (built by `npm run build`)
// ======================================

app.use(express.static(path.join(__dirname, "../client/dist")));

// ======================================
// HOME ROUTE
// ======================================

app.get("/", (req, res) => {
  res.send("Smart Food Rescue API is running!");
});

// ======================================
// AUTHENTICATION MIDDLEWARE
// ======================================

const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      message: "Authentication required"
    });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired token"
    });
  }
};

// ======================================
// REGISTER
// ======================================

app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    const normalizedEmail =
      typeof email === "string" ? email.trim().toLowerCase() : "";

    if (!name || !email || !password || !role) {
      return res.status(400).json({
        message: "Please fill in all required fields"
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({
        message: "Please enter a valid email address"
      });
    }

    if (typeof password !== "string" || password.length < 6) {
      return res.status(400).json({
        message: "Password must be at least 6 characters"
      });
    }

    if (!["donor", "ngo", "volunteer"].includes(role)) {
      return res.status(400).json({
        message: "Invalid user role"
      });
    }

    const existingUser = await User.findOne({
      email: normalizedEmail
    });

    if (existingUser) {
      return res.status(409).json({
        message: "Email already registered"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email: normalizedEmail,
      password: hashedPassword,
      role
    });

    const token = jwt.sign(
      {
        id: user._id,
        role: user.role
      },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.status(201).json({
      message: "Registration successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error("Registration error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        message: "Email already registered"
      });
    }

    res.status(500).json({
      message: "Registration failed",
      error: "Internal server error"
    });
  }
});

// ======================================
// LOGIN
// ======================================

app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail =
      typeof email === "string" ? email.trim().toLowerCase() : "";

    if (!email || !password) {
      return res.status(400).json({
        message: "Please enter email and password"
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({
        message: "Please enter a valid email address"
      });
    }

    const user = await User.findOne({
      email: normalizedEmail
    });

    if (!user) {
      return res.status(400).json({
        message: "Invalid email or password"
      });
    }

    const passwordMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!passwordMatch) {
      return res.status(400).json({
        message: "Invalid email or password"
      });
    }

    const token = jwt.sign(
      {
        id: user._id,
        role: user.role
      },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error("Login error:", error);

    res.status(500).json({
      message: "Login failed",
      error: "Internal server error"
    });
  }
});

// ======================================
// ADD FOOD DONATION
// ======================================

app.post("/api/foods", verifyToken, async (req, res) => {
  try {
    if (req.user.role !== "donor") {
      return res.status(403).json({
        message: "Only donors can add food"
      });
    }

    const {
      foodName,
      quantity,
      foodType,
      description,
      location,
      expiryDate
    } = req.body;

    if (
      !foodName ||
      !quantity ||
      !foodType ||
      !location ||
      !expiryDate
    ) {
      return res.status(400).json({
        message: "Please fill in all required food details"
      });
    }

    if (!Number.isFinite(Number(quantity)) || Number(quantity) < 1) {
      return res.status(400).json({
        message: "Quantity must be at least 1"
      });
    }

    const parsedExpiry = new Date(expiryDate);

    if (Number.isNaN(parsedExpiry.getTime())) {
      return res.status(400).json({
        message: "Please enter a valid expiry date"
      });
    }

    if (getDaysRemaining(parsedExpiry) < 0) {
      return res.status(400).json({
        message: "Expiry date cannot be in the past"
      });
    }

    const food = await Food.create({
      foodName,
      quantity: Number(quantity),
      foodType,
      description: description || "",
      location,
      expiryDate: parsedExpiry,
      donor: req.user.id,
      status: "available"
    });

    res.status(201).json({
      message: "Food donation added successfully",
      food: {
        ...food.toObject(),
        expiryAlert: getExpiryAlert(food.expiryDate)
      }
    });
  } catch (error) {
    console.error("Add food error:", error);

    res.status(500).json({
      message: "Unable to add food",
      error: error.message
    });
  }
});

// ======================================
// GET AVAILABLE FOOD
// ======================================

app.get("/api/foods", async (req, res) => {
  try {
    const today = getTodayUTC();

    const foods = await Food.find({
      status: "available",
      expiryDate: { $gte: today }
    })
      .populate("donor", "name email")
      .sort({ createdAt: -1 });

    const foodsWithAlerts = foods.map((food) => ({
      ...food.toObject(),
      expiryAlert: getExpiryAlert(food.expiryDate)
    }));

    res.json(foodsWithAlerts);
  } catch (error) {
    console.error("Get foods error:", error);

    res.status(500).json({
      message: "Unable to fetch food donations"
    });
  }
});

// ======================================
// NGO REQUESTS FOOD
// ======================================

app.post("/api/requests", verifyToken, async (req, res) => {
  try {
    if (req.user.role !== "ngo") {
      return res.status(403).json({
        message: "Only NGOs can request food"
      });
    }

    const { foodId } = req.body;

    if (!foodId || !mongoose.Types.ObjectId.isValid(foodId)) {
      return res.status(400).json({
        message: "Please select valid food"
      });
    }

    const food = await Food.findOne({
      _id: foodId,
      status: "available",
      expiryDate: { $gte: getTodayUTC() }
    });

    if (!food) {
      return res.status(404).json({
        message: "Food is unavailable or expired"
      });
    }

    const existingRequest = await Request.findOne({
      food: foodId,
      ngo: req.user.id,
      status: { $in: ["pending", "approved"] }
    });

    if (existingRequest) {
      return res.status(400).json({
        message: "You have already requested this food"
      });
    }

    const newRequest = await Request.create({
      food: foodId,
      ngo: req.user.id,
      status: "pending"
    });

    food.status = "requested";
    await food.save();

    res.status(201).json({
      message: "Food request submitted successfully",
      request: newRequest
    });
  } catch (error) {
    console.error("Food request error:", error);

    res.status(500).json({
      message: "Unable to submit food request",
      error: error.message
    });
  }
});

// ======================================
// GET REQUESTS
// ======================================

app.get("/api/requests", verifyToken, async (req, res) => {
  try {
    let requests;

    if (req.user.role === "ngo") {
      requests = await Request.find({
        ngo: req.user.id
      })
        .populate({
          path: "food",
          populate: {
            path: "donor",
            select: "name email"
          }
        })
        .sort({ createdAt: -1 });

    } else if (req.user.role === "donor") {
      const donorFoods = await Food.find({
        donor: req.user.id
      }).select("_id");

      const foodIds = donorFoods.map((food) => food._id);

      requests = await Request.find({
        food: { $in: foodIds }
      })
        .populate({
          path: "food",
          populate: {
            path: "donor",
            select: "name email"
          }
        })
        .populate("ngo", "name email")
        .sort({ createdAt: -1 });

    } else {
      return res.status(403).json({
        message: "Access denied"
      });
    }

    res.json(requests);
  } catch (error) {
    console.error("Get requests error:", error);

    res.status(500).json({
      message: "Unable to fetch requests"
    });
  }
});

// ======================================
// DONOR APPROVES OR REJECTS REQUEST
// ======================================

app.patch(
  "/api/requests/:requestId/status",
  verifyToken,
  async (req, res) => {
    try {
      if (req.user.role !== "donor") {
        return res.status(403).json({
          message: "Only donors can update request status"
        });
      }

      const { status } = req.body;

      if (!["approved", "rejected"].includes(status)) {
        return res.status(400).json({
          message: "Status must be approved or rejected"
        });
      }

      if (!mongoose.Types.ObjectId.isValid(req.params.requestId)) {
        return res.status(400).json({
          message: "Invalid request ID"
        });
      }

      const request = await Request.findById(
        req.params.requestId
      );

      if (!request) {
        return res.status(404).json({
          message: "Request not found"
        });
      }

      const food = await Food.findById(request.food);

      if (!food || food.donor.toString() !== req.user.id) {
        return res.status(403).json({
          message: "You cannot update this request"
        });
      }

      if (request.status !== "pending") {
        return res.status(400).json({
          message: "This request has already been processed"
        });
      }

      request.status = status;
      await request.save();

      if (status === "rejected") {
        food.status = "available";
        await food.save();
      }

      res.json({
        message: `Request ${status} successfully`,
        request
      });
    } catch (error) {
      console.error("Update request error:", error);

      res.status(500).json({
        message: "Unable to update request status"
      });
    }
  }
);

// ======================================
// NGO MARKS FOOD AS COLLECTED
// ======================================

app.patch(
  "/api/requests/:requestId/collect",
  verifyToken,
  async (req, res) => {
    try {
      if (req.user.role !== "ngo") {
        return res.status(403).json({
          message: "Only NGOs can mark food as collected"
        });
      }

      if (!mongoose.Types.ObjectId.isValid(req.params.requestId)) {
        return res.status(400).json({
          message: "Invalid request ID"
        });
      }

      const request = await Request.findById(
        req.params.requestId
      );

      if (!request) {
        return res.status(404).json({
          message: "Request not found"
        });
      }

      if (request.ngo.toString() !== req.user.id) {
        return res.status(403).json({
          message: "You cannot update this request"
        });
      }

      if (request.status !== "approved") {
        return res.status(400).json({
          message: "Only approved requests can be collected"
        });
      }

      const food = await Food.findById(request.food);

      if (!food) {
        return res.status(404).json({
          message: "Food not found"
        });
      }

      if (food.status === "collected") {
        return res.status(400).json({
          message: "Food has already been collected"
        });
      }

      request.status = "collected";
      food.status = "collected";

      await request.save();
      await food.save();

      res.json({
        message: "Food marked as collected successfully",
        request
      });
    } catch (error) {
      console.error("Collection error:", error);

      res.status(500).json({
        message: "Unable to update collection status"
      });
    }
  }
);

// ======================================
// FOOD EXPIRY ALERTS
// ======================================

app.get(
  "/api/foods/expiry-alerts",
  verifyToken,
  async (req, res) => {
    try {
      const today = getTodayUTC();

      const tomorrow = new Date(today);
      tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);

      let query = {
        expiryDate: {
          $gte: today,
          $lte: tomorrow
        }
      };

      if (req.user.role === "donor") {
        query.donor = req.user.id;
        query.status = { $ne: "collected" };

      } else if (req.user.role === "ngo") {
        query.status = "available";

      } else {
        return res.status(403).json({
          message: "Access denied"
        });
      }

      const foods = await Food.find(query)
        .populate("donor", "name email")
        .sort({ expiryDate: 1 });

      const alerts = foods.map((food) => ({
        ...food.toObject(),
        expiryAlert: getExpiryAlert(food.expiryDate)
      }));

      res.json(alerts);
    } catch (error) {
      console.error("Expiry alerts error:", error);

      res.status(500).json({
        message: "Unable to fetch expiry alerts"
      });
    }
  }
);

// ======================================
// DASHBOARD STATISTICS
// ======================================

app.get(
  "/api/dashboard/stats",
  verifyToken,
  async (req, res) => {
    try {
      const today = getTodayUTC();

      const tomorrow = new Date(today);
      tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);

      if (req.user.role === "donor") {
        const foods = await Food.find({
          donor: req.user.id
        });

        const foodIds = foods.map((food) => food._id);

        const requests = await Request.find({
          food: { $in: foodIds }
        });

        const stats = {
          totalDonations: foods.length,

          availableDonations: foods.filter(
            (food) => food.status === "available"
          ).length,

          pendingRequests: requests.filter(
            (request) => request.status === "pending"
          ).length,

          collectedDonations: foods.filter(
            (food) => food.status === "collected"
          ).length,

          approvedRequests: requests.filter(
            (request) => request.status === "approved"
          ).length,

          rejectedRequests: requests.filter(
            (request) => request.status === "rejected"
          ).length,

          // FIX: Exclude collected donations from expiry count.
          expiringSoonDonations: foods.filter((food) => {
            const expiry = new Date(food.expiryDate);

            return (
              food.status !== "collected" &&
              expiry >= today &&
              expiry <= tomorrow
            );
          }).length,

          expiredDonations: foods.filter((food) => {
            const expiry = new Date(food.expiryDate);

            return (
              food.status !== "collected" &&
              expiry < today
            );
          }).length
        };

        return res.json(stats);
      }

      if (req.user.role === "ngo") {
        const requests = await Request.find({
          ngo: req.user.id
        });

        const availableFood = await Food.countDocuments({
          status: "available",
          expiryDate: { $gte: today }
        });

        const stats = {
          totalRequests: requests.length,

          pendingRequests: requests.filter(
            (request) => request.status === "pending"
          ).length,

          approvedRequests: requests.filter(
            (request) => request.status === "approved"
          ).length,

          collectedRequests: requests.filter(
            (request) => request.status === "collected"
          ).length,

          rejectedRequests: requests.filter(
            (request) => request.status === "rejected"
          ).length,

          availableFood
        };

        return res.json(stats);
      }

      return res.status(403).json({
        message: "Dashboard not available for this role"
      });
    } catch (error) {
      console.error("Dashboard stats error:", error);

      res.status(500).json({
        message: "Unable to fetch dashboard statistics"
      });
    }
  }
);

// ======================================
// START SERVER
// ======================================

const PORT = process.env.PORT || 5000;

if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
  console.error("Please configure MONGO_URI and JWT_SECRET in .env");
  process.exit(1);
}

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB connected successfully!");

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error("MongoDB connection error:", error);
  });
