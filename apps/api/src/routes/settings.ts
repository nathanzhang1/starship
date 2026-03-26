import { Router, Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { requireAuth } from "../middleware/auth";
import { tryCatch } from "../lib/tryCatch";
import { createError } from "../middleware/error-handler";

const router = Router();

router.use(requireAuth);

// GET /settings
router.get(
  "/",
  tryCatch(async (req: Request, res: Response) => {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      select: { email: true, name: true, requiresSponsorship: true },
    });
    if (!user) throw createError("User not found", 404, "NOT_FOUND");
    res.json(user);
  })
);

const updateSchema = z.object({
  requiresSponsorship: z.boolean().optional(),
  name: z.string().min(1).optional(),
});

// PATCH /settings
router.patch(
  "/",
  tryCatch(async (req: Request, res: Response) => {
    const parsed = updateSchema.safeParse(req.body);
    if (!parsed.success) {
      throw createError(parsed.error.errors[0].message, 400, "VALIDATION_ERROR");
    }
    const user = await prisma.user.update({
      where: { id: req.user!.userId },
      data: parsed.data,
      select: { email: true, name: true, requiresSponsorship: true },
    });
    res.json(user);
  })
);

export default router;
