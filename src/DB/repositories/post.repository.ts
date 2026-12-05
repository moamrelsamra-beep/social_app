import type { Model } from "mongoose";
import PostModel, { IPost } from "../models/post.model.js";
import { DBRepository } from "./db.repository.js";

class PostRepository extends DBRepository<IPost> {
  constructor(public readonly model: Model<IPost> = PostModel) {
    super(model)
  }
}

export default new PostRepository();