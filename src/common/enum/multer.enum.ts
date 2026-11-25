
export enum storeEnum {
    memory = "memory",   // في الرام (buffer)، مناسب لو هترفعه على Cloudinary أو S3
    disk = "disk"        // ملف مؤقت في فولدر الـ temp
}

// أنواع الملفات المسموحة (mimetypes)
export const multer_Enum = {
    images: ["image/jpeg", "image/png", "image/webp", "image/gif"],
    videos: ["video/mp4", "video/mpeg", "video/quicktime"],
    pdf: ["application/pdf"]
}