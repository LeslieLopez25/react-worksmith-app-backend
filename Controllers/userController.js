import User from "../Models/user.js";
import Task from "../Models/task.js";
import { deleteImages } from "../utils/cloudinary.js";
import Project from "../Models/project.js";
import { serverError } from "../utils/serverError.js";
import { clearCookieOptions } from "../utils/cookies.js";

export const getUser = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.status(200).json(user);
  } catch (error) {
    serverError(res, error);
  }
};

export const updateUser = async (req, res) => {
  try {
    const { name, email } = req.body;
    const updatedUser = await User.findByIdAndUpdate(
      req.user.id,
      { name, email },
      { new: true, runValidators: true },
    ).select("-password");
    if (!updatedUser)
      return res.status(404).json({ message: "User not found" });
    res.status(200).json(updatedUser);
  } catch (error) {
    serverError(res, error);
  }
};

export const updatePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: "Both fields are required" });
    }

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch)
      return res.status(401).json({ message: "Current password is incorrect" });

    user.password = newPassword;
    await user.save();
    res.status(200).json({ message: "Password updated successfully" });
  } catch (error) {
    serverError(res, error);
  }
};

export const deleteUser = async (req, res) => {
  try {
    const userId = req.user._id;

    const projects = await Project.find({ user: userId }).select(
      "images.publicId",
    );
    const publicIds = projects.flatMap((project) =>
      project.images.map((image) => image.publicId),
    );

    await Task.deleteMany({ user: userId });
    await Project.deleteMany({ user: userId });
    const user = await User.findByIdAndDelete(userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    deleteImages(publicIds);

    res.clearCookie("token", clearCookieOptions());
    res.status(200).json({ message: "Account deleted successfully" });
  } catch (error) {
    serverError(res, error);
  }
};

export const updateTheme = async (req, res) => {
  try {
    const { theme } = req.body;
    if (!["worksmithLight", "worksmithDark"].includes(theme)) {
      return res.status(400).json({ message: "Invalid theme" });
    }
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { theme },
      { new: true, runValidators: true },
    ).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.status(200).json(user);
  } catch (error) {
    serverError(res, error);
  }
};
