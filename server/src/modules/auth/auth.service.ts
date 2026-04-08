import { User } from "../users/user.model";
import { RefreshToken } from "../../models/refreshToken.model";
import { PasswordHistory } from "../../models/passwordHistory.model";
import { AuditLogService } from "../audit-logs/auditLog.service";
import { ApiError } from "../../utils/ApiError";
import { hashPassword, comparePassword } from "../../utils/hash";
import { generateAccessToken, generateRefreshToken, generateLimitedToken, verifyRefreshToken, TokenPayload } from "../../utils/jwt";
import { validatePassword } from "../../utils/passwordValidator";
import { sendPasswordResetEmail } from "../../utils/email";
import jwt from "jsonwebtoken";
import { config } from "../../config";

function makePayload(user: any): TokenPayload {
  return { userId: user._id.toString(), role: user.role, email: user.email };
}

export class AuthService {
  static async seed(data: { name: string; email: string; password: string }) {
    const exists = await User.findOne({ role: "admin" });
    if (exists) throw ApiError.conflict("Admin already seeded");

    const validation = validatePassword(data.password, data.email);
    if (!validation.valid) throw ApiError.badRequest("Invalid password", validation.errors);

    const hashed = await hashPassword(data.password);
    const user = await User.create({
      name: data.name,
      email: data.email,
      password: hashed,
      role: "admin",
      position: "fullstack",
      status: "active",
      mustChangePassword: false,
    });

    const payload = makePayload(user);
    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    await RefreshToken.create({
      token: refreshToken,
      user: user._id,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    });

    return {
      user: { id: user._id, name: user.name, email: user.email, role: user.role, status: user.status },
      accessToken,
      refreshToken,
    };
  }

  static async login(email: string, password: string) {
    const user = await User.findOne({ email }).select("+password");
    if (!user) throw ApiError.unauthorized("Invalid credentials");
    if (user.status === "inactive") throw ApiError.forbidden("Account deactivated");

    const valid = await comparePassword(password, user.password);
    if (!valid) throw ApiError.unauthorized("Invalid credentials");

    user.lastActive = new Date();
    await user.save();

    const payload = makePayload(user);

    if (user.mustChangePassword) {
      const limitedToken = generateLimitedToken(payload);
      return {
        user: { id: user._id, name: user.name, email: user.email, role: user.role, status: user.status, mustChangePassword: true },
        accessToken: limitedToken,
        requirePasswordChange: true,
      };
    }

    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    await RefreshToken.create({
      token: refreshToken,
      user: user._id,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    });

    return {
      user: { id: user._id, name: user.name, email: user.email, role: user.role, status: user.status, mustChangePassword: false },
      accessToken,
      refreshToken,
      requirePasswordChange: false,
    };
  }

  static async changePassword(userId: string, currentPassword: string, newPassword: string) {
    const user = await User.findById(userId).select("+password");
    if (!user) throw ApiError.notFound("User not found");

    const valid = await comparePassword(currentPassword, user.password);
    if (!valid) throw ApiError.badRequest("Current password is incorrect");

    const validation = validatePassword(newPassword, user.email);
    if (!validation.valid) throw ApiError.badRequest("Invalid password", validation.errors);

    // Check password history (last 3)
    const history = await PasswordHistory.find({ user: user._id }).sort({ createdAt: -1 }).limit(3);
    for (const h of history) {
      if (await comparePassword(newPassword, h.password)) {
        throw ApiError.badRequest("Cannot reuse your last 3 passwords");
      }
    }

    const hashed = await hashPassword(newPassword);

    // Save current to history
    await PasswordHistory.create({ user: user._id, password: user.password });

    user.password = hashed;
    user.mustChangePassword = false;
    if (user.status === "invited") user.status = "active";
    await user.save();

    // Revoke all old refresh tokens
    await RefreshToken.deleteMany({ user: user._id });

    const payload = makePayload(user);
    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    await RefreshToken.create({
      token: refreshToken,
      user: user._id,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    });

    return {
      user: { id: user._id, name: user.name, email: user.email, role: user.role, status: user.status },
      accessToken,
      refreshToken,
    };
  }

  static async refresh(refreshTokenStr: string) {
    let payload: TokenPayload;
    try {
      payload = verifyRefreshToken(refreshTokenStr);
    } catch {
      throw ApiError.unauthorized("Invalid refresh token");
    }

    const stored = await RefreshToken.findOne({ token: refreshTokenStr, user: payload.userId });
    if (!stored) throw ApiError.unauthorized("Refresh token revoked");

    const accessToken = generateAccessToken(payload);
    return { accessToken };
  }

  static async logout(userId: string, refreshTokenStr?: string) {
    if (refreshTokenStr) {
      await RefreshToken.deleteOne({ token: refreshTokenStr, user: userId });
    } else {
      await RefreshToken.deleteMany({ user: userId });
    }
  }

  static async forgotPassword(email: string) {
    const user = await User.findOne({ email });
    if (!user) return; // Don't reveal if email exists

    const resetToken = jwt.sign({ userId: user._id.toString() }, config.jwt.limitedSecret, { expiresIn: "10m" });
    await sendPasswordResetEmail(user.email, user.name, resetToken);
  }

  static async resetPassword(token: string, newPassword: string) {
    let decoded: any;
    try {
      decoded = jwt.verify(token, config.jwt.limitedSecret);
    } catch {
      throw ApiError.badRequest("Invalid or expired reset token");
    }

    const user = await User.findById(decoded.userId).select("+password");
    if (!user) throw ApiError.notFound("User not found");

    const validation = validatePassword(newPassword, user.email);
    if (!validation.valid) throw ApiError.badRequest("Invalid password", validation.errors);

    const hashed = await hashPassword(newPassword);
    await PasswordHistory.create({ user: user._id, password: user.password });

    user.password = hashed;
    await user.save();

    await RefreshToken.deleteMany({ user: user._id });
  }
}
