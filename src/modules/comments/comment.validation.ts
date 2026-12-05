import { AllowEnum, AvailabilityEnum } from "../../common/enum/post.enum"; // guessed (cut off)
import z from "zod";
import { generalRules } from "../../common/middleware/validation"

export const createPostSchema = {
    body: z.strictObject({
        content: z.string().trim().optional(),
        attachments: z.array(generalRules.file).optional(), 
        tags: z.array(generalRules.id).optional(),
        allowComment: z.enum(AllowEnum).default(AllowEnum.allow), 
        availability: z.enum(AvailabilityEnum).default(AvailabilityEnum.public), 
        removeTags: z.array(generalRules.id).optional(),
        removeFiles: z.array(generalRules.id).optional(),
    }).superRefine((args, ctx) => {
        if (!args.content && !args.attachments?.length) {
            ctx.addIssue({
                code: "custom",
                message: "content is required",
                path: ["content"]
            })
        }
        if (args.tags?.length) {
            const uniqueTags = new Set(args.tags);
            if (uniqueTags.size !== args.tags.length) {
                ctx.addIssue({
                    code: "custom",
                    message: "Duplicate tags",
                    path: ["tags"]
                })
            }
        }
    })
}

export const updatePostschema = {
    body: z.strictObject({
        content: z.string().trim().optional(),
        attachments: z.array(generalRules.file).optional(), 
        tags: z.array(generalRules.id).optional(),
        allowComment: z.enum(AllowEnum).default(AllowEnum.allow), 
        availability: z.enum(AvailabilityEnum).default(AvailabilityEnum.public), 
    }).superRefine((args, ctx) => {
        if (!args.content && !args.attachments?.length) {
            ctx.addIssue({
                code: "custom",
                message: "content is required",
                path: ["content"]
            })
        }
        if (args.tags?.length) {
            const uniqueTags = new Set(args.tags);
            if (uniqueTags.size !== args.tags.length) {
                ctx.addIssue({
                    code: "custom",
                    message: "Duplicate tags",
                    path: ["tags"]
                })
            }
        }
    })
}

export const createCommentSchema = {
    params: z.strictObject({ postId: generalRules.id }),
    body: z.strictObject({
        content: z.string().trim().min(1, "content is required"),
    }),
}

export const updateCommentSchema = {
    params: z.strictObject({ postId: generalRules.id, commentId: generalRules.id }),
    body: z.strictObject({
        content: z.string().trim().min(1, "content is required"),
    }),
}

export const commentIdSchema = {
    params: z.strictObject({ postId: generalRules.id, commentId: generalRules.id }),
}

export const postCommentsSchema = {
    params: z.strictObject({ postId: generalRules.id }),
}