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
    params: z.strictObject({ postId: generalRules.id }),
    body: z.strictObject({
        content: z.string().trim().optional(),
        attachments: z.array(generalRules.file).optional(),
        tags: z.array(generalRules.id).optional(),
        removeTags: z.array(generalRules.id).optional(),
        removeFiles: z.array(z.string()).optional(),
        allowComment: z.enum(AllowEnum).optional(),
        availability: z.enum(AvailabilityEnum).optional(),
    }).superRefine((args, ctx) => {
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

export const postIdSchema = {
    params: z.strictObject({ postId: generalRules.id }),
}