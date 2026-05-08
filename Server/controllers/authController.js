const User = require("../models/User");
const { generateToken } = require("../utils/jwt");

// @desc    Register user
// @route   POST /api/auth/signup
const signup = async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ message: "Username and password are required" });
    }

    const existingUser = await User.findOne({ username });
    if (existingUser) {
      return res.status(400).json({ message: "Username already taken" });
    }

    const user = await User.create({ username, password });

    res.status(201).json({
      message: "Account created successfully",
      user: {
        _id: user._id,
        username: user.username,
        avatar: user.avatar,
        bio: user.bio,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Login - Step 1: username + password
// @route   POST /api/auth/login
const login = async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ message: "Username and password are required" });
    }

    const user = await User.findOne({ username }).select("+password");
    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    // Return a temporary flag - master password still needed
    res.status(200).json({
      message: "Step 1 verified. Please enter master password.",
      userId: user._id,
      stepOneVerified: true,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Login - Step 2: Master password verification
// @route   POST /api/auth/verify-master
const verifyMaster = async (req, res) => {
  try {
    const { userId, masterPassword } = req.body;

    if (!userId || !masterPassword) {
      return res.status(400).json({ message: "UserId and master password are required" });
    }

    if (masterPassword !== process.env.MASTER_PASSWORD) {
      return res.status(401).json({ message: "Invalid master password" });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const token = generateToken(user._id);

    res.status(200).json({
      message: "Login successful",
      token,
      user: {
        _id: user._id,
        username: user.username,
        avatar: user.avatar,
        bio: user.bio,
        isOnline: user.isOnline,
        lastSeen: user.lastSeen,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get current user
// @route   GET /api/auth/me
const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    res.status(200).json({ user });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { signup, login, verifyMaster, getMe };
