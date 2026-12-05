import mongoose, { Types } from "mongoose";
import { AllowEnum, AvailabilityEnum } from "../../common/enum/post.enum.js";

export interface IPost {
    content: string,
    attachments: string[],
    folderId: string,
    createdBy: Types.ObjectId,

    tags?: Types.ObjectId[],
    likes?: Types.ObjectId[],

    allowComment?: AllowEnum,
    availability?: AvailabilityEnum
}


const PostScheme = new mongoose.Schema<IPost>({
    content: { type: String, trim: true, required: function () { return !this.attachments.length } },
    attachments: [String],
    folderId: { type: String, trim: true, required: true },
    createdBy: { type: Types.ObjectId, ref: "User", required: true },
    tags: [{ type: Types.ObjectId, ref: "User" }],
    likes: [{ type: Types.ObjectId, ref: "User" }],
    allowComment: { type: String, enum: AllowEnum, default: AllowEnum.allow },
    availability: { type: String, enum: AvailabilityEnum, default: AvailabilityEnum.public },
}, {
    timestamps: true,
    strictQuery: true
})

export const PostModel = mongoose.models.Post || mongoose.model<IPost>("Post", PostScheme);
export default PostModel;