import { Router, Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { tryCatch } from "../lib/tryCatch";
import { createError } from "../middleware/error-handler";

const router = Router();

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, "Password must be at least 8 characters"),
  name: z.string().optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

function signToken(userId: string, email: string): string {
  return jwt.sign({ userId, email }, process.env.JWT_SECRET!, {
    expiresIn: "7d",
  });
}

// POST /auth/register
router.post(
  "/register",
  tryCatch(async (req: Request, res: Response) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      throw createError(parsed.error.errors[0].message, 400, "VALIDATION_ERROR");
    }
    const { email, password, name } = parsed.data;

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw createError("Email already in use", 409, "EMAIL_TAKEN");
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: { email, passwordHash, name: name ?? null },
    });

    // Create a default season for new users
    await prisma.season.create({
      data: {
        userId: user.id,
        name: "My Job Search",
        isActive: true,
      },
    });

    const token = signToken(user.id, user.email);

    res.status(201).json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        requiresSponsorship: user.requiresSponsorship,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
    });
  })
);

// POST /auth/login
router.post(
  "/login",
  tryCatch(async (req: Request, res: Response) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      throw createError("Invalid credentials", 400, "VALIDATION_ERROR");
    }
    const { email, password } = parsed.data;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.passwordHash) {
      throw createError("Invalid credentials", 401, "INVALID_CREDENTIALS");
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      throw createError("Invalid credentials", 401, "INVALID_CREDENTIALS");
    }

    const token = signToken(user.id, user.email);

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        requiresSponsorship: user.requiresSponsorship,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
    });
  })
);

export default router;
