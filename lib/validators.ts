import { z } from "zod";
import { cleanAadhaar, normalizePhone } from "./aadhaar";

const optStr = (max?: number) =>
  z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null))
    .refine(
      (v) => !max || !v || v.length <= max,
      `Must be at most ${max} characters`
    );

export const loginSchema = z.object({
  username: z.string().trim().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

export const aadhaarSchema = z
  .string()
  .transform((val) => cleanAadhaar(val))
  .refine((val) => /^\d{12}$/.test(val), "Aadhaar must be exactly 12 digits");

export const voterIdSchema = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((val) => (val && val.trim().length > 0 ? val.trim().toUpperCase().replace(/\s+/g, "") : null))
  .refine(
    (val) => !val || /^[A-Z0-9]{6,15}$/.test(val),
    "Voter ID must be 6–15 uppercase alphanumeric characters"
  );

export const phoneSchema = z
  .string()
  .trim()
  .transform((val) => normalizePhone(val))
  .refine(
    (val) => /^[6-9]\d{9}$/.test(val),
    "Enter a valid 10-digit Indian mobile number"
  );

export const optionalPhoneSchema = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((val) => (val && val.trim().length > 0 ? normalizePhone(val) : null))
  .refine(
    (val) => !val || /^[6-9]\d{9}$/.test(val),
    "Enter a valid 10-digit Indian mobile number"
  );

export const createBeneficiarySchema = z.object({
  aadhaarNumber: aadhaarSchema,
  phone: phoneSchema,
  name: optStr(120),
  fatherOrSpouseName: optStr(120),
  dob: optStr(20),
  gender: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null))
    .refine(
      (v) => !v || ["Male", "Female", "Other"].includes(v),
      "Invalid gender"
    ),
  address: optStr(300),
  divisionNumber: optStr(20),
  category: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null))
    .refine(
      (v) =>
        !v ||
        [
          "GENERAL",
          "SC",
          "ST",
          "OBC",
          "EWS",
          "PWD",
          "BACKWARD_CLASS",
          "OFFICE",
          "OTHER",
        ].includes(v),
      "Invalid category"
    ),
  categoryOther: optStr(120),
  voterIdNumber: voterIdSchema,
  aadhaarDocId: optStr(100),
  remarks: optStr(500),
});

export const updateBeneficiarySchema = z.object({
  name: optStr(120),
  fatherOrSpouseName: optStr(120),
  dob: optStr(20),
  gender: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null))
    .refine(
      (v) => !v || ["Male", "Female", "Other"].includes(v),
      "Invalid gender"
    ),
  phone: phoneSchema.optional(),
  address: optStr(300),
  divisionNumber: optStr(20),
  category: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null))
    .refine(
      (v) =>
        !v ||
        [
          "GENERAL",
          "SC",
          "ST",
          "OBC",
          "EWS",
          "PWD",
          "BACKWARD_CLASS",
          "OFFICE",
          "OTHER",
        ].includes(v),
      "Invalid category"
    ),
  categoryOther: optStr(120),
  voterIdNumber: voterIdSchema,
  aadhaarDocId: optStr(100),
  remarks: optStr(500),
});

export const createReferenceSchema = z.object({
  name: optStr(120),
  phone: optionalPhoneSchema,
  relation: optStr(120),
  address: optStr(300),
});

export const updateReferenceSchema = createReferenceSchema;

export const addStockInSchema = z.object({
  itemId: z.string().min(1, "Item is required"),
  quantity: z.coerce.number().int().positive("Quantity must be greater than 0"),
  supplier: optStr(120),
  reason: optStr(200),
});

export const createItemSchema = z.object({
  name: z.string().trim().min(1, "Item name is required").max(120),
  openingStock: z
    .union([z.coerce.number().int().min(0), z.literal(""), z.null(), z.undefined()])
    .transform((v) => (v === "" || v === null || v === undefined ? 0 : Number(v))),
});

export const addDistributionSchema = z.object({
  beneficiaryId: optStr(100),
  items: z
    .array(
      z.object({
        itemId: z.string().min(1),
        quantity: z.coerce.number().int().positive(),
        amountRupees: z
          .union([z.coerce.number().int().min(0), z.literal(""), z.null(), z.undefined()])
          .transform((v) =>
            v === "" || v === null || v === undefined ? undefined : Number(v)
          ),
        note: optStr(300),
      })
    )
    .min(1, "Select at least one item"),
  notes: optStr(300),
  confirmRepeat: z.boolean().optional(),
});

export const createLetterSchema = z.object({
  beneficiaryId: optStr(100),
  referenceId: optStr(100),
  to: optStr(120),
  fileId: optStr(100),
});

export const updateLetterSchema = createLetterSchema;

export const ttdKindSchema = z.enum(["BREAK", "SUPHADAM"]);

export const ttdBookingSchema = z.object({
  kind: ttdKindSchema,
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"),
  beneficiaryId: optStr(100),
  referenceId: optStr(100),
  fileId: optStr(100),
});

export const updateTtdBookingSchema = z.object({
  beneficiaryId: optStr(100),
  referenceId: optStr(100),
  fileId: optStr(100),
});

export const createCmrfSchema = z.object({
  beneficiaryId: optStr(100),
  cmrfNumber: optStr(80),
  chequeNumber: optStr(80),
  type: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null))
    .refine((v) => !v || v === "R" || v === "FA", "Type must be R or FA"),
  requestedRupees: z
    .union([z.coerce.number().int().min(0), z.literal(""), z.null(), z.undefined()])
    .transform((v) =>
      v === "" || v === null || v === undefined ? null : Number(v)
    ),
  sanctionedRupees: z
    .union([z.coerce.number().int().min(0), z.literal(""), z.null(), z.undefined()])
    .transform((v) =>
      v === "" || v === null || v === undefined ? null : Number(v)
    ),
  sentLetterFileId: optStr(100),
  receivedLetterFileId: optStr(100),
});

export const updateCmrfSchema = createCmrfSchema;

export const createCorrectionSchema = z.object({
  entityType: z.string().trim().min(2),
  entityId: z.string().trim().min(1),
  note: z.string().trim().min(5, "Describe the correction needed"),
});

export const resolveCorrectionSchema = z.object({
  status: z.enum(["APPROVED", "REJECTED"]),
});

export const reconciliationAdjustSchema = z.object({
  itemId: z.string().min(1),
  physicalCount: z.coerce.number().int().min(0, "Physical count cannot be negative"),
  reason: z.string().trim().min(3, "Reason is required for adjustment"),
});

export const createUserSchema = z.object({
  name: z.string().trim().min(2, "Name is required"),
  email: z.string().email("Valid email is required").optional().or(z.literal("")),
  password: z.string().min(6, "Password must be at least 6 characters"),
  role: z.enum(["MASTER", "OPERATOR"]),
});

export const updateUserSchema = z.object({
  active: z.boolean().optional(),
  role: z.enum(["MASTER", "OPERATOR"]).optional(),
});

export const updateSettingsSchema = z.object({
  orgName: z.string().trim().min(2),
  orgAddress: z.string().trim().min(5),
  logoText: z.string().trim().min(2),
  letterheadHeader: z.string().trim().min(2),
  letterheadSub: z.string().trim().min(2),
  signatoryTitle: z.string().trim().min(2),
});
