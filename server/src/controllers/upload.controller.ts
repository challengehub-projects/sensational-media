import { z } from "zod";
import { asyncHandler, ok, ApiError } from "../lib/http.js";
import * as uploadService from "../services/upload.service.js";

export const createPresignedUpload = asyncHandler(async (req, res) => {
  const body = z
    .object({
      filename: z.string().min(1).max(200),
      contentType: z.string().min(1).max(120),
    })
    .parse(req.body);

  const result = await uploadService.createImageUpload(body);
  ok(res, result);
});

export const uploadImage = asyncHandler(async (req, res) => {
  const file = (req as typeof req & { file?: Express.Multer.File }).file;
  if (!file) throw new ApiError(400, "No image file uploaded");
  const result = await uploadService.uploadWatermarkedImage({
    buffer: file.buffer,
    originalname: file.originalname,
    mimetype: file.mimetype,
    size: file.size,
  });
  ok(res, result);
});

export const deleteUploadedImage = asyncHandler(async (req, res) => {
  const body = z.object({ url: z.string().url().min(1) }).parse(req.body);
  const result = await uploadService.deleteImage(body.url);
  ok(res, result);
});
