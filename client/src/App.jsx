
import { useEffect, useState, useCallback } from "react";
import axios from "axios";
import {
  Heart, Leaf, Utensils, Users, ArrowRight,
  MapPin, HandHeart, PackageCheck, Recycle,
  LogOut, RefreshCw, Clock, AlertTriangle,
  CheckCircle, BarChart3, CalendarDays
} from "lucide-react";

const API = import.meta.env.VITE_API_URL || "/api";

function App() {
  const [showAuth, setShowAuth] = useState(false);
  const [showFoodForm, setShowFoodForm] = useState(false);
  const [mode, setMode] = useState("register");

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user")) || null;
    } catch {
      return null;
    }
  });

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    role: ""
  });

  const [foodData, setFoodData] = useState({
    foodName: "",
    quantity: "",
    foodType: "",
    description: "",
    location: "",
    expiryDate: ""
  });

  const [foods, setFoods] = useState([]);
  const [requests, setRequests] = useState([]);
  const [stats, setStats] = useState(null);
  const [expiryAlerts, setExpiryAlerts] = useState([]);

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");
  const [loading, setLoading] = useState(false);
  const [foodLoading, setFoodLoading] = useState(false);
  const [requestLoading, setRequestLoading] = useState("");

  const token = () => localStorage.getItem("token");

  const authConfig = () => ({
    headers: {
      Authorization: `Bearer ${token()}`
    }
  });

  const showMessage = (text, type = "success") => {
    setMessage(text);
    setMessageType(type);
  };

  const formatDate = (date) => {
    if (!date) return "Not specified";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  };

  const getExpiryStatus = (expiryDate) => {
    if (!expiryDate) return "fresh";

    const now = new Date();
    const expiry = new Date(expiryDate);

    if (expiry < now) return "expired";

    const threeDays = new Date();
    threeDays.setDate(threeDays.getDate() + 3);

    if (expiry <= threeDays) return "expiring-soon";

    return "fresh";
  };

  // Fetch available food
  const fetchFoods = useCallback(async () => {
    try {
      const response = await axios.get(`${API}/foods`);
      setFoods(response.data);
    } catch (error) {
      console.error("Food fetching error:", error);
      showMessage("Unable to load food donations.", "error");
    }
  }, []);

  // Fetch requests
  const fetchRequests = useCallback(async () => {
    if (!token()) return;

    try {
      const response = await axios.get(
        `${API}/requests`,
        authConfig()
      );

      setRequests(response.data);
    } catch (error) {
      console.error("Request fetching error:", error);
    }
  }, []);

  // Fetch dashboard statistics
  const fetchStats = useCallback(async () => {
    if (!token()) return;

    try {
      const response = await axios.get(
        `${API}/dashboard/stats`,
        authConfig()
      );

      setStats(response.data);
    } catch (error) {
      console.error("Dashboard statistics error:", error);
    }
  }, []);

  // Fetch expiry alerts
  const fetchExpiryAlerts = useCallback(async () => {
    if (!token()) return;

    try {
      const response = await axios.get(
        `${API}/foods/expiry-alerts`,
        authConfig()
      );

      setExpiryAlerts(response.data);
    } catch (error) {
      console.error("Expiry alert error:", error);
    }
  }, []);

  const refreshDashboard = async () => {
    await Promise.all([
      fetchFoods(),
      fetchRequests(),
      fetchStats(),
      fetchExpiryAlerts()
    ]);
  };

  useEffect(() => {
    fetchFoods();
  }, [fetchFoods]);

  useEffect(() => {
    if (user) {
      refreshDashboard();
    } else {
      setRequests([]);
      setStats(null);
      setExpiryAlerts([]);
    }
  }, [user]);

  // Authentication
  const openAuth = (type) => {
    setMode(type);
    setMessage("");

    setFormData({
      name: "",
      email: "",
      password: "",
      role: ""
    });

    setShowAuth(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const endpoint =
        mode === "register"
          ? `${API}/auth/register`
          : `${API}/auth/login`;

      const payload =
        mode === "register"
          ? formData
          : {
              email: formData.email,
              password: formData.password
            };

      const response = await axios.post(endpoint, payload);

      localStorage.setItem("token", response.data.token);
      localStorage.setItem(
        "user",
        JSON.stringify(response.data.user)
      );

      setUser(response.data.user);
      setShowAuth(false);

      showMessage(
        mode === "register"
          ? "Registration successful!"
          : `Welcome back, ${response.data.user.name}!`
      );

      setFormData({
        name: "",
        email: "",
        password: "",
        role: ""
      });
    } catch (error) {
      showMessage(
        error.response?.data?.message ||
        "Something went wrong. Please try again.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  };

  // Add food donation
  const handleFoodSubmit = async (e) => {
    e.preventDefault();
    setFoodLoading(true);
    setMessage("");

    try {
      await axios.post(
        `${API}/foods`,
        {
          ...foodData,
          quantity: Number(foodData.quantity)
        },
        authConfig()
      );

      showMessage("Food donation added successfully!");

      setFoodData({
        foodName: "",
        quantity: "",
        foodType: "",
        description: "",
        location: "",
        expiryDate: ""
      });

      setShowFoodForm(false);
      await refreshDashboard();
    } catch (error) {
      showMessage(
        error.response?.data?.message ||
        "Unable to add food donation.",
        "error"
      );
    } finally {
      setFoodLoading(false);
    }
  };

  // NGO requests food
  const handleFoodRequest = async (foodId) => {
    try {
      if (!user) {
        openAuth("login");
        return;
      }

      if (user.role !== "ngo") {
        showMessage("Only NGOs can request food.", "error");
        return;
      }

      setRequestLoading(foodId);

      const response = await axios.post(
        `${API}/requests`,
        { foodId },
        authConfig()
      );

      showMessage(response.data.message);
      await refreshDashboard();
    } catch (error) {
      showMessage(
        error.response?.data?.message ||
        "Unable to request food.",
        "error"
      );
    } finally {
      setRequestLoading("");
    }
  };

  // Donor approves or rejects request
  const handleRequestStatus = async (requestId, status) => {
    try {
      setRequestLoading(requestId);

      const response = await axios.patch(
        `${API}/requests/${requestId}/status`,
        { status },
        authConfig()
      );

      showMessage(response.data.message);
      await refreshDashboard();
    } catch (error) {
      showMessage(
        error.response?.data?.message ||
        "Unable to update request status.",
        "error"
      );
    } finally {
      setRequestLoading("");
    }
  };

  // NGO marks approved food as collected
  const handleCollectFood = async (requestId) => {
    try {
      setRequestLoading(requestId);

      const response = await axios.patch(
        `${API}/requests/${requestId}/collect`,
        {},
        authConfig()
      );

      showMessage(response.data.message);
      await refreshDashboard();
    } catch (error) {
      showMessage(
        error.response?.data?.message ||
        "Unable to update collection status.",
        "error"
      );
    } finally {
      setRequestLoading("");
    }
  };

  // Logout
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setUser(null);
    setRequests([]);
    setStats(null);
    setExpiryAlerts([]);
    setShowFoodForm(false);

    showMessage("You have logged out successfully!");
  };

  // Open donation form
  const openDonationForm = () => {
    if (!user) {
      openAuth("login");
      return;
    }

    if (user.role !== "donor") {
      showMessage("Only donors can donate food.", "error");
      return;
    }

    setMessage("");
    setShowFoodForm(true);
  };

  const statusColor = (status) => {
    switch (status) {
      case "approved":
      case "collected":
        return "bg-green-100 text-green-700";
      case "rejected":
        return "bg-red-100 text-red-700";
      default:
        return "bg-orange-100 text-orange-700";
    }
  };

  const expiryBadge = (date) => {
    const status = getExpiryStatus(date);

    if (status === "expired") {
      return (
        <span className="bg-red-100 text-red-700 px-3 py-1 rounded-full text-xs font-bold">
          Expired
        </span>
      );
    }

    if (status === "expiring-soon") {
      return (
        <span className="bg-orange-100 text-orange-700 px-3 py-1 rounded-full text-xs font-bold">
          Expiring Soon
        </span>
      );
    }

    return (
      <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-bold">
        Fresh
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-white">

      {/* NAVIGATION */}
      <nav className="flex items-center justify-between flex-wrap gap-4 px-6 md:px-16 py-5 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <div className="bg-green-600 p-2 rounded-xl">
            <Leaf className="text-white" size={25} />
          </div>

          <span className="text-xl font-bold text-green-800">
            Smart Food Rescue
          </span>
        </div>

        <div className="hidden md:flex items-center gap-8 text-gray-600">
          <a href="#home" className="hover:text-green-600">Home</a>
          <a href="#dashboard" className="hover:text-green-600">Dashboard</a>
          <a href="#foods" className="hover:text-green-600">Available Food</a>
          <a href="#alerts" className="hover:text-green-600">Expiry Alerts</a>
          <a href="#about" className="hover:text-green-600">About</a>
        </div>

        <div className="flex gap-3 items-center flex-wrap">
          {user ? (
            <>
              <span className="text-green-800 font-semibold text-sm">
                Hi, {user.name} ({user.role})
              </span>

              <button
                onClick={handleLogout}
                className="border border-red-500 text-red-600 px-4 py-2 rounded-lg flex items-center gap-2"
              >
                <LogOut size={16} /> Logout
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => openAuth("login")}
                className="border border-green-600 text-green-700 px-5 py-2 rounded-lg hover:bg-green-50"
              >
                Login
              </button>

              <button
                onClick={() => openAuth("register")}
                className="bg-green-600 text-white px-5 py-2 rounded-lg hover:bg-green-700"
              >
                Register
              </button>
            </>
          )}
        </div>
      </nav>

      {/* AUTH MODAL */}
      {showAuth && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md">
            <div className="flex justify-between items-center mb-5">
              <h2 className="text-2xl font-bold text-green-700">
                {mode === "register"
                  ? "Create Your Account"
                  : "Welcome Back"}
              </h2>

              <button
                onClick={() => setShowAuth(false)}
                className="text-gray-500 text-2xl"
              >
                &times;
              </button>
            </div>

            <form className="space-y-4" onSubmit={handleSubmit}>
              {mode === "register" && (
                <input
                  type="text"
                  placeholder="Full Name"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      name: e.target.value
                    })
                  }
                  className="w-full border border-gray-300 p-3 rounded-lg"
                  required
                />
              )}

              <input
                type="email"
                placeholder="Email Address"
                value={formData.email}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    email: e.target.value
                  })
                }
                className="w-full border border-gray-300 p-3 rounded-lg"
                required
              />

              <input
                type="password"
                placeholder="Password"
                minLength={mode === "register" ? 6 : undefined}
                value={formData.password}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    password: e.target.value
                  })
                }
                className="w-full border border-gray-300 p-3 rounded-lg"
                required
              />

              {mode === "register" && (
                <select
                  value={formData.role}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      role: e.target.value
                    })
                  }
                  className="w-full border border-gray-300 p-3 rounded-lg"
                  required
                >
                  <option value="" disabled>Select Your Role</option>
                  <option value="donor">Food Donor</option>
                  <option value="ngo">NGO</option>
                  <option value="volunteer">Volunteer</option>
                </select>
              )}

              {message && (
                <p className={`p-3 rounded-lg text-sm ${
                  messageType === "success"
                    ? "bg-green-100 text-green-800"
                    : "bg-red-100 text-red-700"
                }`}>
                  {message}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-green-600 text-white p-3 rounded-lg font-semibold hover:bg-green-700 disabled:bg-gray-400"
              >
                {loading
                  ? "Please wait..."
                  : mode === "register"
                    ? "Create Account"
                    : "Login"}
              </button>
            </form>

            <p className="text-center text-gray-600 mt-5">
              {mode === "register"
                ? "Already have an account?"
                : "New user?"}

              <button
                onClick={() =>
                  openAuth(mode === "register" ? "login" : "register")
                }
                className="text-green-700 font-semibold ml-2"
              >
                {mode === "register" ? "Login" : "Register"}
              </button>
            </p>

            <button
              onClick={() => setShowAuth(false)}
              className="w-full mt-3 text-gray-600"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* FOOD DONATION FORM */}
      {showFoodForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-lg my-8">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-green-700">
                Donate Surplus Food
              </h2>

              <button
                onClick={() => setShowFoodForm(false)}
                className="text-gray-500 text-2xl"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleFoodSubmit} className="space-y-4">
              <input
                type="text"
                placeholder="Food Name"
                value={foodData.foodName}
                onChange={(e) =>
                  setFoodData({
                    ...foodData,
                    foodName: e.target.value
                  })
                }
                className="w-full border p-3 rounded-lg"
                required
              />

              <input
                type="number"
                min="1"
                placeholder="Quantity (number of servings)"
                value={foodData.quantity}
                onChange={(e) =>
                  setFoodData({
                    ...foodData,
                    quantity: e.target.value
                  })
                }
                className="w-full border p-3 rounded-lg"
                required
              />

              <select
                value={foodData.foodType}
                onChange={(e) =>
                  setFoodData({
                    ...foodData,
                    foodType: e.target.value
                  })
                }
                className="w-full border p-3 rounded-lg"
                required
              >
                <option value="">Select Food Type</option>
                <option value="Vegetarian">Vegetarian</option>
                <option value="Non-Vegetarian">Non-Vegetarian</option>
                <option value="Vegan">Vegan</option>
                <option value="Bakery">Bakery</option>
                <option value="Fruits">Fruits</option>
                <option value="Other">Other</option>
              </select>

              <textarea
                placeholder="Food Description"
                value={foodData.description}
                onChange={(e) =>
                  setFoodData({
                    ...foodData,
                    description: e.target.value
                  })
                }
                className="w-full border p-3 rounded-lg"
                rows="3"
              />

              <input
                type="text"
                placeholder="Pickup Location"
                value={foodData.location}
                onChange={(e) =>
                  setFoodData({
                    ...foodData,
                    location: e.target.value
                  })
                }
                className="w-full border p-3 rounded-lg"
                required
              />

              <label className="block text-gray-600 text-sm">
                Food Expiry Date
              </label>

              <input
                type="date"
                min={new Date().toISOString().split("T")[0]}
                value={foodData.expiryDate}
                onChange={(e) =>
                  setFoodData({
                    ...foodData,
                    expiryDate: e.target.value
                  })
                }
                className="w-full border p-3 rounded-lg"
                required
              />

              <button
                type="submit"
                disabled={foodLoading}
                className="w-full bg-green-600 text-white p-3 rounded-lg font-semibold hover:bg-green-700 disabled:bg-gray-400"
              >
                {foodLoading ? "Submitting..." : "Submit Food Donation"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* HERO */}
      <section id="home" className="bg-green-50 px-6 md:px-16 py-20">
        <div className="max-w-7xl mx-auto grid md:grid-cols-2 gap-12 items-center">
          <div>
            <span className="inline-block bg-green-100 text-green-700 px-4 py-2 rounded-full text-sm font-semibold mb-6">
              Together Against Food Waste
            </span>

            <h1 className="text-4xl md:text-6xl font-bold text-gray-900 leading-tight">
              Save Food.
              <span className="text-green-600"> Feed Lives.</span>
              Change Tomorrow.
            </h1>

            <p className="text-gray-600 text-lg mt-6 leading-relaxed">
              Connect surplus food with people who need it.
              Smart Food Rescue brings donors, NGOs and volunteers
              together to reduce food waste and fight hunger.
            </p>

            <div className="flex flex-wrap gap-4 mt-8">
              <button
                onClick={openDonationForm}
                className="bg-green-600 text-white px-7 py-3 rounded-xl font-semibold flex items-center gap-2 hover:bg-green-700"
              >
                Donate Food <ArrowRight size={18} />
              </button>

              <a
                href="#foods"
                className="border border-green-600 text-green-700 px-7 py-3 rounded-xl font-semibold hover:bg-green-100"
              >
                Find Food
              </a>
            </div>

            <div className="flex gap-8 mt-10">
              <div>
                <h3 className="text-3xl font-bold text-green-700">100%</h3>
                <p className="text-gray-500 text-sm">Community Driven</p>
              </div>

              <div>
                <h3 className="text-3xl font-bold text-green-700">24/7</h3>
                <p className="text-gray-500 text-sm">Food Discovery</p>
              </div>
            </div>
          </div>

          <div className="relative">
            <img
              src="https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?w=900"
              alt="Community food distribution"
              className="rounded-3xl shadow-xl w-full h-[420px] object-cover"
            />

            <div className="absolute -bottom-6 -left-4 md:-left-8 bg-white p-5 rounded-2xl shadow-lg">
              <div className="flex items-center gap-3">
                <div className="bg-green-100 p-3 rounded-full">
                  <Heart className="text-green-600" />
                </div>

                <div>
                  <p className="font-bold text-gray-800">
                    Share More, Waste Less
                  </p>
                  <p className="text-sm text-gray-500">
                    Every meal matters!
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* DASHBOARD STATISTICS */}
      {user && (
        <section id="dashboard" className="px-6 md:px-16 py-16 bg-white">
          <div className="max-w-7xl mx-auto">
            <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
              <div>
                <p className="text-green-600 font-semibold">
                  YOUR OVERVIEW
                </p>

                <h2 className="text-3xl font-bold mt-2">
                  {user.role === "donor"
                    ? "Donor Dashboard"
                    : "NGO Dashboard"}
                </h2>

                <p className="text-gray-500 mt-2">
                  Welcome back, {user.name}!
                </p>
              </div>

              <button
                onClick={refreshDashboard}
                className="border border-green-600 text-green-700 px-4 py-3 rounded-lg flex items-center gap-2"
              >
                <RefreshCw size={17} /> Refresh Dashboard
              </button>
            </div>

            {stats ? (
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {user.role === "donor" ? (
                  <>
                    <StatCard
                      title="Total Donations"
                      value={stats.totalDonations}
                      icon={<Utensils />}
                      color="blue"
                    />

                    <StatCard
                      title="Available"
                      value={stats.availableDonations}
                      icon={<PackageCheck />}
                      color="green"
                    />

                    <StatCard
                      title="Pending Requests"
                      value={stats.pendingRequests}
                      icon={<Clock />}
                      color="orange"
                    />

                    <StatCard
                      title="Collected"
                      value={stats.collectedDonations}
                      icon={<CheckCircle />}
                      color="purple"
                    />

                    <StatCard
                      title="Approved Requests"
                      value={stats.approvedRequests}
                      icon={<CheckCircle />}
                      color="green"
                    />

                    <StatCard
                      title="Rejected Requests"
                      value={stats.rejectedRequests}
                      icon={<AlertTriangle />}
                      color="red"
                    />

                    <StatCard
                      title="Expiring Soon"
                      value={stats.expiringSoonDonations}
                      icon={<CalendarDays />}
                      color="orange"
                    />

                    <StatCard
                      title="Expired Donations"
                      value={stats.expiredDonations}
                      icon={<AlertTriangle />}
                      color="red"
                    />
                  </>
                ) : (
                  <>
                    <StatCard
                      title="Total Requests"
                      value={stats.totalRequests}
                      icon={<Utensils />}
                      color="blue"
                    />

                    <StatCard
                      title="Pending Requests"
                      value={stats.pendingRequests}
                      icon={<Clock />}
                      color="orange"
                    />

                    <StatCard
                      title="Approved Requests"
                      value={stats.approvedRequests}
                      icon={<CheckCircle />}
                      color="green"
                    />

                    <StatCard
                      title="Collected Food"
                      value={stats.collectedRequests}
                      icon={<PackageCheck />}
                      color="purple"
                    />

                    <StatCard
                      title="Rejected Requests"
                      value={stats.rejectedRequests}
                      icon={<AlertTriangle />}
                      color="red"
                    />

                    <StatCard
                      title="Available Food"
                      value={stats.availableFood}
                      icon={<Leaf />}
                      color="green"
                    />
                  </>
                )}
              </div>
            ) : (
              <p className="text-gray-500">
                Loading dashboard statistics...
              </p>
            )}
          </div>
        </section>
      )}

      {/* EXPIRY ALERTS */}
      {user && (
        <section id="alerts" className="px-6 md:px-16 py-14 bg-orange-50">
          <div className="max-w-7xl mx-auto">
            <div className="flex flex-wrap justify-between items-center gap-4">
              <div>
                <p className="text-orange-600 font-semibold">
                  FOOD SAFETY
                </p>

                <h2 className="text-3xl font-bold mt-2">
                  Food Expiry Alerts
                </h2>

                <p className="text-gray-600 mt-2">
                  Monitor food donations that need attention.
                </p>
              </div>

              <button
                onClick={fetchExpiryAlerts}
                className="border border-orange-500 text-orange-700 px-4 py-3 rounded-lg flex items-center gap-2"
              >
                <RefreshCw size={17} /> Refresh Alerts
              </button>
            </div>

            {expiryAlerts.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 mt-8 text-center">
                <CheckCircle
                  className="mx-auto text-green-600"
                  size={40}
                />

                <h3 className="font-bold text-lg mt-3">
                  No Expiry Alerts
                </h3>

                <p className="text-gray-500 mt-2">
                  There are currently no food donations requiring expiry attention.
                </p>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5 mt-8">
                {expiryAlerts.map((food) => (
                  <div
                    key={food._id}
                    className="bg-white p-6 rounded-xl shadow-sm border border-orange-100"
                  >
                    <div className="flex justify-between items-center gap-2">
                      <Utensils className="text-orange-600" size={25} />

                      {expiryBadge(food.expiryDate)}
                    </div>

                    <h3 className="text-xl font-bold mt-4">
                      {food.foodName}
                    </h3>

                    <p className="text-gray-600 mt-2">
                      Quantity: {food.quantity}
                    </p>

                    <p className="text-gray-600 mt-2">
                      Location: {food.location}
                    </p>

                    <p className="text-gray-600 mt-2">
                      Expiry Date: {formatDate(food.expiryDate)}
                    </p>

                    {getExpiryStatus(food.expiryDate) === "expired" ? (
                      <p className="text-red-600 font-semibold mt-3 flex items-center gap-2">
                        <AlertTriangle size={17} />
                        This food has expired.
                      </p>
                    ) : (
                      <p className="text-orange-600 font-semibold mt-3 flex items-center gap-2">
                        <Clock size={17} />
                        Please arrange collection soon.
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* AVAILABLE FOOD */}
      <section id="foods" className="px-6 md:px-16 py-20 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-wrap justify-between items-center gap-4">
            <div>
              <p className="text-green-600 font-semibold">
                FOOD RESCUE
              </p>

              <h2 className="text-3xl md:text-4xl font-bold mt-3">
                Available Food Donations
              </h2>

              <p className="text-gray-500 mt-3">
                Discover surplus food shared by our community.
              </p>
            </div>

            <button
              onClick={fetchFoods}
              className="border border-green-600 text-green-700 px-5 py-3 rounded-lg flex items-center gap-2 hover:bg-green-50"
            >
              <RefreshCw size={18} /> Refresh
            </button>
          </div>

          {message && !showAuth && !showFoodForm && (
            <p className={`mt-5 p-3 rounded-lg ${
              messageType === "success"
                ? "bg-green-100 text-green-800"
                : "bg-red-100 text-red-700"
            }`}>
              {message}
            </p>
          )}

          {foods.length === 0 ? (
            <div className="text-center bg-green-50 p-12 rounded-2xl mt-10">
              <Utensils size={45} className="mx-auto text-green-600" />

              <h3 className="text-xl font-bold mt-4">
                No Food Donations Available
              </h3>

              <p className="text-gray-500 mt-2">
                Be the first person to donate food!
              </p>

              <button
                onClick={openDonationForm}
                className="mt-5 bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700"
              >
                Donate Food
              </button>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-7 mt-10">
              {foods.map((food) => (
                <div
                  key={food._id}
                  className="border border-gray-100 rounded-2xl shadow-sm p-6 hover:shadow-lg transition"
                >
                  <div className="flex justify-between items-center">
                    <div className="bg-green-100 text-green-700 p-3 rounded-xl inline-block">
                      <Utensils size={26} />
                    </div>

                    {expiryBadge(food.expiryDate)}
                  </div>

                  <h3 className="text-xl font-bold mt-4">
                    {food.foodName}
                  </h3>

                  <p className="text-green-700 font-semibold mt-2">
                    {food.foodType}
                  </p>

                  <p className="text-gray-600 mt-3">
                    Quantity: {food.quantity}
                  </p>

                  <p className="text-gray-600 mt-2">
                    <MapPin size={16} className="inline mr-1" />
                    {food.location}
                  </p>

                  <p className="text-gray-600 mt-2 flex items-center gap-2">
                    <CalendarDays size={16} />
                    Expiry: {formatDate(food.expiryDate)}
                  </p>

                  {food.description && (
                    <p className="text-gray-500 mt-3">
                      {food.description}
                    </p>
                  )}

                  <p className="text-sm text-gray-500 mt-3">
                    Donor: {food.donor?.name || "Community Donor"}
                  </p>

                  <span className="inline-block bg-green-100 text-green-700 px-3 py-1 rounded-full text-sm mt-4">
                    Available
                  </span>

                  {user?.role === "ngo" && (
                    <button
                      onClick={() => handleFoodRequest(food._id)}
                      disabled={requestLoading === food._id}
                      className="w-full mt-4 bg-green-600 text-white p-3 rounded-lg font-semibold hover:bg-green-700 disabled:bg-gray-400"
                    >
                      {requestLoading === food._id
                        ? "Requesting..."
                        : "Request Food"}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* FOOD REQUESTS AND COLLECTION TRACKING */}
      {(user?.role === "ngo" || user?.role === "donor") && (
        <section className="px-6 md:px-16 py-12 bg-green-50">
          <div className="max-w-7xl mx-auto">
            <div className="flex justify-between items-center flex-wrap gap-3">
              <div>
                <h2 className="text-2xl font-bold text-green-800">
                  {user.role === "ngo"
                    ? "My Food Requests & Collections"
                    : "Requests for My Donations"}
                </h2>

                <p className="text-gray-500 mt-2">
                  Track the progress of every food donation.
                </p>
              </div>

              <button
                onClick={fetchRequests}
                className="border border-green-600 text-green-700 px-4 py-2 rounded-lg flex items-center gap-2"
              >
                <RefreshCw size={16} /> Refresh Requests
              </button>
            </div>

            {requests.length === 0 ? (
              <p className="text-gray-500 mt-6">
                No food requests yet.
              </p>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5 mt-6">
                {requests.map((request) => (
                  <div
                    key={request._id}
                    className="bg-white p-6 rounded-xl shadow-sm"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <PackageCheck
                        className="text-green-600"
                        size={25}
                      />

                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${statusColor(request.status)}`}>
                        {request.status.toUpperCase()}
                      </span>
                    </div>

                    <h3 className="text-lg font-bold text-green-800 mt-4">
                      {request.food?.foodName || "Food donation"}
                    </h3>

                    <p className="text-gray-600 mt-2">
                      Quantity: {request.food?.quantity ?? "N/A"}
                    </p>

                    {user.role === "donor" && (
                      <p className="text-gray-600 mt-2">
                        Requested by: {request.ngo?.name || "NGO"}
                      </p>
                    )}

                    <p className="text-gray-600 mt-2">
                      Location: {request.food?.location || "N/A"}
                    </p>

                    <p className="text-gray-600 mt-2">
                      Expiry Date: {formatDate(request.food?.expiryDate)}
                    </p>

                    <div className="mt-5">
                      <p className="font-semibold text-sm mb-2">
                        Collection Progress
                      </p>

                      <div className="flex items-center gap-1">
                        {["requested", "approved", "collected"].map(
                          (step, index) => {
                            const current = [
                              "pending",
                              "approved",
                              "collected"
                            ].indexOf(request.status);

                            const completed =
                              request.status === "rejected"
                                ? false
                                : index <= current;

                            return (
                              <div key={step} className="flex-1">
                                <div className={`h-2 rounded-full ${
                                  completed
                                    ? "bg-green-500"
                                    : "bg-gray-200"
                                }`} />

                                <p className="text-[10px] text-gray-500 mt-2 capitalize">
                                  {step}
                                </p>
                              </div>
                            );
                          }
                        )}
                      </div>

                      {request.status === "rejected" && (
                        <p className="text-red-600 text-sm mt-3">
                          This request was rejected.
                        </p>
                      )}
                    </div>

                    {/* DONOR APPROVE AND REJECT */}
                    {user.role === "donor" &&
                      request.status === "pending" && (
                        <div className="flex gap-3 mt-5">
                          <button
                            onClick={() =>
                              handleRequestStatus(
                                request._id,
                                "approved"
                              )
                            }
                            disabled={requestLoading === request._id}
                            className="flex-1 bg-green-600 text-white p-2 rounded-lg hover:bg-green-700 disabled:bg-gray-400"
                          >
                            {requestLoading === request._id
                              ? "Please wait..."
                              : "Approve"}
                          </button>

                          <button
                            onClick={() =>
                              handleRequestStatus(
                                request._id,
                                "rejected"
                              )
                            }
                            disabled={requestLoading === request._id}
                            className="flex-1 bg-red-600 text-white p-2 rounded-lg hover:bg-red-700 disabled:bg-gray-400"
                          >
                            Reject
                          </button>
                        </div>
                      )}

                    {/* NGO MARK AS COLLECTED */}
                    {user.role === "ngo" &&
                      request.status === "approved" && (
                        <button
                          onClick={() => handleCollectFood(request._id)}
                          disabled={requestLoading === request._id}
                          className="w-full mt-5 bg-green-600 text-white p-3 rounded-lg font-semibold hover:bg-green-700 disabled:bg-gray-400 flex justify-center items-center gap-2"
                        >
                          <CheckCircle size={18} />

                          {requestLoading === request._id
                            ? "Updating..."
                            : "Mark as Collected"}
                        </button>
                      )}

                    {request.status === "collected" && (
                      <div className="mt-5 bg-green-50 text-green-700 p-3 rounded-lg flex items-center gap-2 font-semibold">
                        <CheckCircle size={19} />
                        Food Successfully Collected!
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* ABOUT */}
      <section id="about" className="px-6 md:px-16 py-20">
        <div className="text-center max-w-2xl mx-auto">
          <p className="text-green-600 font-semibold">WHAT WE DO</p>

          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mt-3">
            Making Food Rescue Simple
          </h2>

          <p className="text-gray-500 mt-4">
            A platform that connects people who have extra food
            with organizations and communities that need it.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8 mt-12">
          <FeatureCard
            icon={<Utensils size={30} />}
            title="Donate Surplus Food"
            description="Restaurants, hotels and individuals can list extra food for donation."
          />

          <FeatureCard
            icon={<Users size={30} />}
            title="Connect with NGOs"
            description="NGOs can discover available food and request donations."
          />

          <FeatureCard
            icon={<Recycle size={30} />}
            title="Reduce Food Waste"
            description="Help communities redirect surplus food instead of wasting it."
          />
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how" className="bg-gray-50 px-6 md:px-16 py-20">
        <div className="text-center">
          <p className="text-green-600 font-semibold">SIMPLE PROCESS</p>

          <h2 className="text-3xl md:text-4xl font-bold mt-3">
            How Smart Food Rescue Works
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-10 mt-14">
          <StepCard
            number="01"
            icon={<HandHeart size={30} />}
            title="List Your Food"
            description="Donors add food details, quantity, pickup location and expiry date."
          />

          <StepCard
            number="02"
            icon={<MapPin size={30} />}
            title="Find Available Food"
            description="NGOs discover available food and request donations."
          />

          <StepCard
            number="03"
            icon={<PackageCheck size={30} />}
            title="Rescue and Distribute"
            description="Approved food is collected and distributed safely."
          />
        </div>
      </section>

      {/* IMPACT */}
      <section id="impact" className="bg-green-700 text-white px-6 md:px-16 py-16">
        <div className="max-w-6xl mx-auto text-center">
          <p className="text-green-200 font-semibold">OUR MISSION</p>

          <h2 className="text-3xl md:text-4xl font-bold mt-3">
            Together, We Can Make a Difference
          </h2>

          <p className="text-green-100 mt-5 max-w-2xl mx-auto">
            Every rescued meal is a step toward a world with less
            food waste and more people receiving the food they need.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-12">
            <ImpactCard title="Food Saved" value="Reduce Waste" />
            <ImpactCard title="People Helped" value="Fight Hunger" />
            <ImpactCard title="Community" value="Create Impact" />
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-gray-950 text-gray-300 px-6 md:px-16 py-10">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between gap-6">
          <div>
            <h2 className="text-xl font-bold text-white">
              Smart Food Rescue
            </h2>

            <p className="text-sm mt-2">
              Save Food. Feed People. Reduce Waste.
            </p>
          </div>

          <p className="text-sm">
            © 2026 Smart Food Rescue. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}

// DASHBOARD STATISTICS CARD
function StatCard({ title, value, icon, color }) {
  const colors = {
    green: "bg-green-100 text-green-700",
    blue: "bg-blue-100 text-blue-700",
    orange: "bg-orange-100 text-orange-700",
    purple: "bg-purple-100 text-purple-700",
    red: "bg-red-100 text-red-700"
  };

  return (
    <div className="bg-white border border-gray-100 shadow-sm rounded-2xl p-6">
      <div className="flex justify-between items-center">
        <div>
          <p className="text-gray-500 text-sm">{title}</p>

          <h3 className="text-3xl font-bold mt-3">
            {value ?? 0}
          </h3>
        </div>

        <div className={`p-4 rounded-xl ${colors[color] || colors.green}`}>
          {icon}
        </div>
      </div>
    </div>
  );
}

function FeatureCard({ icon, title, description }) {
  return (
    <div className="p-8 rounded-2xl border border-gray-100 shadow-sm hover:shadow-lg transition">
      <div className="bg-green-100 text-green-700 p-4 rounded-xl inline-block">
        {icon}
      </div>

      <h3 className="text-xl font-bold mt-5">{title}</h3>

      <p className="text-gray-500 mt-3 leading-relaxed">
        {description}
      </p>
    </div>
  );
}

function StepCard({ number, icon, title, description }) {
  return (
    <div className="bg-white p-8 rounded-2xl shadow-sm text-center">
      <span className="text-green-600 font-bold text-sm">
        {number}
      </span>

      <div className="flex justify-center text-green-700 my-5">
        {icon}
      </div>

      <h3 className="text-xl font-bold">{title}</h3>

      <p className="text-gray-500 mt-3 leading-relaxed">
        {description}
      </p>
    </div>
  );
}

function ImpactCard({ title, value }) {
  return (
    <div className="bg-green-600 rounded-2xl p-7">
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-green-100 mt-2">{title}</p>
    </div>
  );
}
export default App;
