import { Router, Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { requireAuth } from "../middleware/auth";
import { tryCatch } from "../lib/tryCatch";
import { createError } from "../middleware/error-handler";

const router = Router();

router.use(requireAuth);

// GET /seasons
router.get(
  "/",
  tryCatch(async (req: Request, res: Response) => {
    const seasons = await prisma.season.findMany({
      where: { userId: req.user!.userId },
      orderBy: { createdAt: "desc" },
    });
    res.json(seasons);
  })
);

const createSchema = z.object({
  name: z.string().min(1),
  isActive: z.boolean().optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
});

// POST /seasons
router.post(
  "/",
  tryCatch(async (req: Request, res: Response) => {
    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) {
      throw createError(parsed.error.errors[0].message, 400, "VALIDATION_ERROR");
    }
    const season = await prisma.season.create({
      data: {
        ...parsed.data,
        userId: req.user!.userId,
        startDate: parsed.data.startDate ? new Date(parsed.data.startDate) : undefined,
        endDate: parsed.data.endDate ? new Date(parsed.data.endDate) : undefined,
      },
    });
    res.status(201).json(season);
  })
);

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  isActive: z.boolean().optional(),
  startDate: z.string().datetime().nullable().optional(),
  endDate: z.string().datetime().nullable().optional(),
});

// PATCH /seasons/:id
router.patch(
  "/:id",
  tryCatch(async (req: Request, res: Response) => {
    const parsed = updateSchema.safeParse(req.body);
    if (!parsed.success) {
      throw createError(parsed.error.errors[0].message, 400, "VALIDATION_ERROR");
    }

    const existing = await prisma.season.findFirst({
      where: { id: req.params.id, userId: req.user!.userId },
    });
    if (!existing) throw createError("Season not found", 404, "NOT_FOUND");

    const season = await prisma.season.update({
      where: { id: req.params.id },
      data: {
        ...parsed.data,
        startDate: parsed.data.startDate !== undefined
          ? parsed.data.startDate ? new Date(parsed.data.startDate) : null
          : undefined,
        endDate: parsed.data.endDate !== undefined
          ? parsed.data.endDate ? new Date(parsed.data.endDate) : null
          : undefined,
      },
    });
    res.json(season);
  })
);

// DELETE /seasons/:id
router.delete(
  "/:id",
  tryCatch(async (req: Request, res: Response) => {
    const existing = await prisma.season.findFirst({
      where: { id: req.params.id, userId: req.user!.userId },
    });
    if (!existing) throw createError("Season not found", 404, "NOT_FOUND");

    // Detach applications from this season before deleting
    await prisma.application.updateMany({
      where: { seasonId: req.params.id },
      data: { seasonId: null },
    });

    await prisma.season.delete({ where: { id: req.params.id } });
    res.status(204).send();
  })
);

export default router;
