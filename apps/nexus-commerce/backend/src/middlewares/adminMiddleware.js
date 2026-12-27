// apps/nexus-commerce/backend/src/middlewares/adminMiddleware.js

export const adminMiddleware = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Authentication required. Please sign in.",
    });
  }

  const isAuthorized = ["merchant_admin", "super_admin"].includes(
    req.user.role,
  );

  if (!isAuthorized) {
    return res.status(403).json({
      success: false,
      message: "Access Denied: Merchant Administrator privilege required.",
    });
  }

  next();
};
