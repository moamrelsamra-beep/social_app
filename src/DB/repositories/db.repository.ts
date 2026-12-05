import {
  PipelineStage,
  PopulateOptions,
  ProjectionType,
  UpdateQuery,
} from "mongoose";
import { Model, QueryFilter, QueryOptions } from "mongoose";

export abstract class DBRepository<T> {
  constructor(protected readonly model: Model<T>) {}

  create = async (data: Partial<T>) => {
    return await this.model.create([data]);
  };

  findOne = async ({
    filter,
    projection,
    options,
  }: {
    filter: QueryFilter<T>;
    projection?: ProjectionType<T>;
    options?: QueryOptions<T>;
  }) => {
    return await this.model.findOne(filter, projection, options);
  };

  find = async ({
    filter,
    options = {},
  }: {
    filter: QueryFilter<T>;
    options?: QueryOptions<T>;
  }) => {
    let data = this.model.find(filter);
    if (options?.limit) data = data.limit(options?.limit);
    if (options?.skip) data = data.skip(options?.skip);
    if (options?.sort) data = data.sort(options?.sort);
    if (options?.select) data = data.select(options?.select);
    if (options?.populate)
      data = data.populate(options?.populate as PopulateOptions);

    return await data.exec();
  };

  findById = async ({
    id,
    options = {},
  }: {
    id: string;
    options?: QueryOptions<T>;
  }) => {
    return await this.model.findById(id, null, options);
  };

  findByIdAndUpdate = async ({
    id,
    update,
    options = {},
  }: {
    id: string;
    update: UpdateQuery<T>;
    options?: QueryOptions<T>;
  }) => {
    return await this.model.findByIdAndUpdate(id, update, {
      new: true,
      runValidators: true,
      ...options,
    });
  };

  findOneAndUpdate = async ({
    filter,
    update,
    options = {},
  }: {
    filter: QueryFilter<T>;
    update: UpdateQuery<T>;
    options?: QueryOptions<T>;
  }) => {
    return await this.model.findOneAndUpdate(filter, update, {
      new: true,
      runValidators: true,
      ...options,
    });
  };

  findOneAndDelete = async ({ filter }: { filter: QueryFilter<T> }) => {
    return await this.model.findOneAndDelete(filter);
  };

  updateMany = async ({
    filter,
    update,
  }: {
    filter: QueryFilter<T>;
    update: UpdateQuery<T>;
  }) => {
    return await this.model.updateMany(filter, update);
  };

  countDocuments = async (filter: QueryFilter<T>) => {
    return await this.model.countDocuments(filter);
  };

  aggregate = async <R = any>(pipeline: PipelineStage[]) => {
    return await this.model.aggregate<R>(pipeline);
  };

  paginate = async ({
    page = 1,
    limit = 2,
    populate,
    sort,
    search,
  }: {
    page?: number | string;
    limit?: number | string;
    populate?: any;
    sort?: any;
    search?: QueryFilter<T>;
  }) => {
    page = Number(page) || 1;
    limit = Number(limit) || 2;

    if (page < 0) page = 1;
    if (limit < 0) limit = 2;

    const skip = (page - 1) * limit;

    const [data, totalDoc] = await Promise.all([
      this.model
        .find({ ...(search ?? {}) })
        .limit(limit)
        .skip(skip)
        .populate(populate)
        .sort(sort),
      this.model.countDocuments({ ...(search ?? {}) }),
    ]);
    const totalPages = Math.ceil(totalDoc / limit);
    return {
      meta: {
        currentPage: page,
        totalPages,
        totalDoc,
        limit,
      },
      data,
    };
  };
}

export default DBRepository;
