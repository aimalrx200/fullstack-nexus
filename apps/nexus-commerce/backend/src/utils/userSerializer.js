/**
 * Normalizes a user model/object into a consistent client response DTO.
 * Supports standard auth responses, verification flags, and profile lookups.
 */
export const formatUserResponse = (
  user,
  { includeAddresses = false, includePasskeys = false } = {},
) => {
  if (!user) return null;

  const id = (user._id || user.id).toString();

  return {
    id,
    _id: id,
    name: user.name || "",
    email: user.email,
    role: user.role || "customer",
    isEmailVerified: Boolean(user.isEmailVerified),
    avatarUrl: user.avatarUrl || null,
    ...(includeAddresses && { addresses: user.addresses || [] }),
    ...(includePasskeys && {
      passkeys: (user.passkeys || []).map((pk) => ({
        id: pk._id?.toString(),
        deviceType: pk.deviceType,
        backedUp: Boolean(pk.backedUp),
        transports: pk.transports || [],
        createdAt: pk.createdAt,
      })),
    }),
  };
};
