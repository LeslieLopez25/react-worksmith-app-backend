export const serverError = (res, error) => {
  if (error?.name === "ValidationError") {
    const first = Object.values(error.errors)[0];
    return res.status(400).json({ message: first?.message || "Invalid data." });
  }
  if (error?.code === 11000) {
    return res.status(409).json({ message: "That value is already in use." });
  }
  if (error?.name === "CastError") {
    return res.status(400).json({ message: "Invalid request." });
  }
  console.error(error);
  return res
    .status(500)
    .json({ message: "Something went wrong. Please try again." });
};
