import type { Model } from "mongoose";
import CommentModel, { IComment } from "../models/comment.model.js";
import { DBRepository } from "./db.repository.js";

class CommentRepository extends DBRepository<IComment> {
  constructor(public readonly model: Model<IComment> = CommentModel) {
    super(model)
  }
   deleteMany(filter: Record<string, any>) {
    return this.model.deleteMany(filter);
  }
}

export default new CommentRepository();