import { Router, Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { requireAuth } from "../middleware/auth";
import { tryCatch } from "../lib/tryCatch";
import { createError } from "../middleware/error-handler";
import { parseJD } from "../services/jd-parser";
import { checkDuplicate } from "../services/duplicate-detector";
import { embedText, upsertEmbedding } from "../services/embeddings";
import {
  ApplicationStatus,
  RoleType,
  ImportanceLevel,
  SponsorshipStatus,
} from "@prisma/client";

const router = Router();

router.use(requireAuth);

// ─── POST /applications/parse ─────────────────────────────────────────────────

const parseSchema = z.object({
  input: z.string().min(10, "Please provide a job description"),
  inputType: z.enum(["url", "text"]),
});

router.post(
  "/parse",
  tryCatch(async (req: Request, res: Response) => {
    const parsed = parseSchema.safeParse(req.body);
    if (!parsed.success) {
      throw createError(parsed.error.errors[0].message, 400, "VALIDATION_ERROR");
    }

    if (parsed.data.inputType === "url") {
      throw createError("URL parsing not yet supported", 501, "NOT_IMPLEMENTED");
    }

    const result = await parseJD(parsed.data.input);
    res.json(result);
  })
);

// ─── POST /applications ───────────────────────────────────────────────────────

const createSchema = z.object({
  seasonId: z.string().optional(),
  companyName: z.string().min(1),
  positionName: z.string().min(1),
  location: z.string().optional(),
  industry: z.string().optional(),
  applicationLink: z.string().url().optional().or(z.literal("")),
  jobDescription: z.string().min(1),
  status: z
    .enum([
      "SUBMITTED",
      "OA",
      "PHONE_SCREEN",
      "INTERVIEW",
      "OFFER",
      "REJECTED",
      "WITHDRAWN",
      "GHOSTED",
    ])
    .optional(),
  dateApplied: z.string().datetime().optional(),
  roleType: z
    .enum([
      "FRONTEND",
      "BACKEND",
      "FULLSTACK",
      "MOBILE",
      "PM",
      "AI_ML",
      "DATA",
      "DEVOPS",
      "OTHER",
    ])
    .optional(),
  importance: z.enum(["HIGH", "MEDIUM", "LOW"]).optional(),
  sponsorshipStatus: z.enum(["STATED", "NOT_STATED", "UNCLEAR"]).optional(),
});

router.post(
  "/",
  tryCatch(async (req: Request, res: Response) => {
    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) {
      throw createError(parsed.error.errors[0].message, 400, "VALIDATION_ERROR");
    }

    const data = parsed.data;

    // Validate season belongs to user
    if (data.seasonId) {
      const season = await prisma.season.findFirst({
        where: { id: data.seasonId, userId: req.user!.userId },
      });
      if (!season) {
        throw createError("Season not found", 404, "NOT_FOUND");
      }
    }

    // Create application
    const application = await prisma.application.create({
      data: {
        userId: req.user!.userId,
        seasonId: data.seasonId ?? null,
        companyName: data.companyName,
        positionName: data.positionName,
        location: data.location ?? null,
        industry: data.industry ?? null,
        applicationLink: data.applicationLink || null,
        jobDescription: data.jobDescription,
        status: (data.status as ApplicationStatus) ?? ApplicationStatus.SUBMITTED,
        dateApplied: data.dateApplied ? new Date(data.dateApplied) : new Date(),
        roleType: (data.roleType as RoleType) ?? null,
        importance: (data.importance as ImportanceLevel) ?? null,
        sponsorshipStatus:
          (data.sponsorshipStatus as SponsorshipStatus) ?? null,
      },
      include: { season: true },
    });

    // Embed JD in background (non-blocking — failure is acceptable)
    embedText(data.jobDescription)
      .then((vector) => upsertEmbedding(application.id, vector))
      .catch((err) => console.error("[Embed error]", err));

    // Check for duplicates immediately using the new application's JD
    const duplicateResult = await checkDuplicate(
      req.user!.userId,
      data.jobDescription,
      application.id
    );

    res.status(201).json({
      application,
      duplicates: duplicateResult,
    });
  })
);

// ─── GET /applications ────────────────────────────────────────────────────────

router.get(
  "/",
  tryCatch(async (req: Request, res: Response) => {
    const {
      seasonId,
      status,
      roleType,
      importance,
      sponsorship,
      search,
      dateFrom,
      dateTo,
      sortBy = "dateApplied",
      sortDir = "desc",
      limit = "50",
      offset = "0",
    } = req.query as Record<string, string | undefined>;

    const where: Record<string, unknown> = {
      userId: req.user!.userId,
      deletedAt: null,
    };

    if (seasonId) where.seasonId = seasonId;
    if (importance) where.importance = importance;
    if (sponsorship) where.sponsorshipStatus = sponsorship;

    // Multi-value filters (comma-separated or repeated param)
    const statusArr = status
      ? Array.isArray(status)
        ? status
        : status.split(",")
      : null;
    if (statusArr?.length) where.status = { in: statusArr };

    const roleArr = roleType
      ? Array.isArray(roleType)
        ? roleType
        : roleType.split(",")
      : null;
    if (roleArr?.length) where.roleType = { in: roleArr };

    // Date range
    if (dateFrom || dateTo) {
      where.dateApplied = {
        ...(dateFrom ? { gte: new Date(dateFrom) } : {}),
        ...(dateTo ? { lte: new Date(dateTo) } : {}),
      };
    }

    // Search
    if (search) {
      where.OR = [
        { companyName: { contains: search, mode: "insensitive" } },
        { positionName: { contains: search, mode: "insensitive" } },
      ];
    }

    // Allowed sort columns
    const allowedSorts: Record<string, boolean> = {
      companyName: true,
      positionName: true,
      dateApplied: true,
      status: true,
      importance: true,
      roleType: true,
      createdAt: true,
    };
    const sortColumn = allowedSorts[sortBy] ? sortBy : "dateApplied";
    const sortDirection = sortDir === "asc" ? "asc" : "desc";

    const [data, total] = await Promise.all([
      prisma.application.findMany({
        where,
        include: { season: true },
        orderBy: { [sortColumn]: sortDirection },
        take: Math.min(parseInt(limit, 10), 200),
        skip: parseInt(offset, 10),
      }),
      prisma.application.count({ where }),
    ]);

    res.json({
      data,
      total,
      limit: parseInt(limit, 10),
      offset: parseInt(offset, 10),
    });
  })
);

// ─── GET /applications/:id ────────────────────────────────────────────────────

router.get(
  "/:id",
  tryCatch(async (req: Request, res: Response) => {
    const app = await prisma.application.findFirst({
      where: {
        id: req.params.id,
        userId: req.user!.userId,
        deletedAt: null,
      },
      include: { season: true },
    });
    if (!app) throw createError("Application not found", 404, "NOT_FOUND");
    res.json(app);
  })
);

// ─── PATCH /applications/:id ──────────────────────────────────────────────────

const updateSchema = createSchema.partial();

router.patch(
  "/:id",
  tryCatch(async (req: Request, res: Response) => {
    const parsed = updateSchema.safeParse(req.body);
    if (!parsed.success) {
      throw createError(parsed.error.errors[0].message, 400, "VALIDATION_ERROR");
    }

    const existing = await prisma.application.findFirst({
      where: {
        id: req.params.id,
        userId: req.user!.userId,
        deletedAt: null,
      },
    });
    if (!existing) throw createError("Application not found", 404, "NOT_FOUND");

    const data = parsed.data;

    const app = await prisma.application.update({
      where: { id: req.params.id },
      data: {
        ...(data.companyName !== undefined && { companyName: data.companyName }),
        ...(data.positionName !== undefined && { positionName: data.positionName }),
        ...(data.location !== undefined && { location: data.location ?? null }),
        ...(data.industry !== undefined && { industry: data.industry ?? null }),
        ...(data.applicationLink !== undefined && {
          applicationLink: data.applicationLink || null,
        }),
        ...(data.jobDescription !== undefined && {
          jobDescription: data.jobDescription,
        }),
        ...(data.status !== undefined && {
          status: data.status as ApplicationStatus,
        }),
        ...(data.dateApplied !== undefined && {
          dateApplied: new Date(data.dateApplied),
        }),
        ...(data.roleType !== undefined && {
          roleType: (data.roleType as RoleType) ?? null,
        }),
        ...(data.importance !== undefined && {
          importance: (data.importance as ImportanceLevel) ?? null,
        }),
        ...(data.sponsorshipStatus !== undefined && {
          sponsorshipStatus: (data.sponsorshipStatus as SponsorshipStatus) ?? null,
        }),
        ...(data.seasonId !== undefined && { seasonId: data.seasonId ?? null }),
      },
      include: { season: true },
    });

    // Re-embed if job description changed
    if (data.jobDescription) {
      embedText(data.jobDescription)
        .then((vector) => upsertEmbedding(app.id, vector))
        .catch((err) => console.error("[Embed error]", err));
    }

    res.json(app);
  })
);

// ─── DELETE /applications/:id ─────────────────────────────────────────────────

router.delete(
  "/:id",
  tryCatch(async (req: Request, res: Response) => {
    const existing = await prisma.application.findFirst({
      where: {
        id: req.params.id,
        userId: req.user!.userId,
        deletedAt: null,
      },
    });
    if (!existing) throw createError("Application not found", 404, "NOT_FOUND");

    await prisma.application.update({
      where: { id: req.params.id },
      data: { deletedAt: new Date() },
    });

    res.status(204).send();
  })
);

export default router;
