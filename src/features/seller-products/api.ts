import { axiosPrivate } from "~/lib/config/axios";
import type {
  CategoryNode,
  ChangeStatusInput,
  CreateProductPayload,
  ListProductsParams,
  ProductForEdit,
  SellerProductsPage,
  UpdateProductInput,
} from "./types";

const SellerProductService = {
  /** 10 rows per page, newest first. Only `listing_type`, `search` and `page`
   * are supported server-side. */
  list: async ({
    listing_type,
    search,
    page,
  }: ListProductsParams): Promise<SellerProductsPage> => {
    const { data } = await axiosPrivate.get<SellerProductsPage>(
      "/seller/products/all",
      { params: { listing_type, page, ...(search ? { search } : {}) } },
    );
    return data;
  },

  /** Admin-flagged food categories only (`listing_type=food`, backend
   * TSK 00190); children nest under `child`. */
  categories: async (): Promise<CategoryNode[]> => {
    const { data } = await axiosPrivate.get<{ data: CategoryNode[] }>(
      "/seller/products/categories",
      { params: { listing_type: "food" } },
    );
    return data.data;
  },

  /** Serves both listing types. The response carries no product id. */
  create: async (payload: CreateProductPayload): Promise<string> => {
    const { data } = await axiosPrivate.post<{
      result: boolean;
      message: string;
    }>("/seller/products/add", payload);
    return data.message;
  },

  /** GET /seller/products/edit/{id}: one own item for the edit form (404
   * when it is not the seller's). */
  getForEdit: async (id: number): Promise<ProductForEdit> => {
    const { data } = await axiosPrivate.get<{ data: ProductForEdit }>(
      `/seller/products/edit/${id}`,
    );
    return data.data;
  },

  /**
   * POST /seller/products/update/{id}: a FULL submission (same rules as add,
   * plus `lang`). Stock rows, categories and the published state are
   * replaced, so the payload carries everything the form does not edit.
   */
  update: async ({ id, payload }: UpdateProductInput): Promise<string> => {
    const { data } = await axiosPrivate.post<{
      result: boolean;
      message: string;
    }>(`/seller/products/update/${id}`, payload);
    return data.message;
  },

  /** GET /seller/product/delete/{id}: removes the item from the menu. */
  remove: async (id: number): Promise<void> => {
    await axiosPrivate.get(`/seller/product/delete/${id}`);
  },

  /** Published switch. At the package limit this also fails for unpublish. */
  changeStatus: async ({ id, status }: ChangeStatusInput): Promise<void> => {
    await axiosPrivate.post("/seller/product/change-status", {
      id,
      status: status ? 1 : 0,
    });
  },
};

export default SellerProductService;
