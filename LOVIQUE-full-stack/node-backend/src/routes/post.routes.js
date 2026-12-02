
import express from "express";
import { randomUUID } from "crypto";

import pool from "../config/database.js";
import supabase from "../config/supabase.js";
import authenticate from "../middleware/auth.middleware.js";


const router = express.Router();

const BUCKET = "post-media";

const MAX_IMAGE_SIZE = 8 * 1024 * 1024;  // 8 MB
const MAX_VIDEO_SIZE = 25 * 1024 * 1024; // 20 MB

const ALLOWED_MEDIA = {
    "image/jpeg": {
        type: "image",
        extension: "jpg",
        maxSize: MAX_IMAGE_SIZE
    },
    "image/png": {
        type: "image",
        extension: "png",
        maxSize: MAX_IMAGE_SIZE
    },
    "image/webp": {
        type: "image",
        extension: "webp",
        maxSize: MAX_IMAGE_SIZE
    },
    "video/mp4": {
        type: "video",
        extension: "mp4",
        maxSize: MAX_VIDEO_SIZE
    },
    "video/webm": {
        type: "video",
        extension: "webm",
        maxSize: MAX_VIDEO_SIZE
    }
};

// POST /api/posts/uploads/sign
// Creates a temporary upload permission for an authenticated user.

router.post("/uploads/sign", authenticate, async (req, res) => {
    try {
        const { mimeType, fileSize } = req.body;

        // Validate required fields
        if (!mimeType || fileSize === undefined) {
            return res.status(400).json({
                status: "error",
                message: "mimeType and fileSize are required."
            });
        }

        // Validate MIME type
        const mediaConfig = ALLOWED_MEDIA[mimeType];

        if (!mediaConfig) {
            return res.status(400).json({
                status: "error",
                message: "This file type is not supported."
            });
        }

        // Validate file size
        if (
            !Number.isSafeInteger(fileSize) ||
            fileSize <= 0 ||
            fileSize > mediaConfig.maxSize
        ) {
            return res.status(400).json({
                status: "error",
                message: `File size must be greater than 0 and no larger than ${
                    mediaConfig.maxSize / (1024 * 1024)
                } MB.`
            });
        }

        const userId = req.user.id;

        // Generate a storage path on the server.
        // Never let the client choose its own storage path.
        const fileName = `${randomUUID()}.${mediaConfig.extension}`;
        const storagePath = `${userId}/${fileName}`;

        // Signed upload URLs are valid for two hours.
        const expiresAt = new Date(Date.now() + 2 * 60 * 60 * 1000);

        // Create an upload record before issuing the signed URL.
        const insertResult = await pool.query(
            `INSERT INTO media_uploads (
                user_id,
                bucket_name,
                storage_path,
                media_type,
                mime_type,
                file_size,
                status,
                expires_at
            )
            VALUES ($1, $2, $3, $4, $5, $6, 'pending', $7)
            RETURNING upload_id, storage_path, media_type, expires_at`,
            [
                userId,
                BUCKET,
                storagePath,
                mediaConfig.type,
                mimeType,
                fileSize,
                expiresAt
            ]
        );

        const upload = insertResult.rows[0];

        // Ask Supabase to create a temporary signed upload URL.
        const { data, error } = await supabase.storage
            .from(BUCKET)
            .createSignedUploadUrl(storagePath, {
                upsert: false
            });

        if (error || !data?.token) {
            // Remove the pending database record if signing fails.
            await pool.query(
                `DELETE FROM media_uploads
                 WHERE upload_id = $1 AND user_id = $2`,
                [upload.upload_id, userId]
            );

            console.error("Supabase signing error:", error);

            return res.status(500).json({
                status: "error",
                message: "Could not create an upload permission."
            });
        }

        return res.status(201).json({
            status: "success",
            message: "Upload permission created.",
            upload: {
                uploadId: upload.upload_id,
                bucket: BUCKET,
                path: upload.storage_path,
                token: data.token,
                mediaType: upload.media_type,
                expiresAt: upload.expires_at
            }
        });

    } catch (error) {
        console.error("Create upload permission error:", error);

        return res.status(500).json({
            status: "error",
            message: "An unexpected error occurred."
        });
    }
});

export default router;