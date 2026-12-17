import type { CatList, CatProfile, CreateCatInput, UpdateCatInput } from "@anvia/shared";
import { apiClient } from "@/shared/lib/api-client";

type ApiSuccess<T> = { success: true; data: T };
const catsPath = "/v1/cats";

async function list(page: number, signal: AbortSignal, limit?: number) {
  const res = await apiClient.get<ApiSuccess<CatList>>(catsPath, {
    params: { page, limit },
    signal,
  });
  return res.data.data;
}

export const catsApi = {
  list,

  async listAll(signal: AbortSignal) {
    const cats = new Map<string, CatProfile>();
    let totalPages = 1;
    for (let page = 1; page <= totalPages; page++) {
      const result = await list(page, signal, 100);
      for (const cat of result.items) cats.set(cat.id, cat);
      totalPages = result.meta.totalPages;
    }
    return [...cats.values()];
  },

  async create(input: CreateCatInput) {
    const res = await apiClient.post<ApiSuccess<CatProfile>>(catsPath, input);
    return res.data.data;
  },

  async update(id: string, input: UpdateCatInput) {
    const res = await apiClient.patch<ApiSuccess<CatProfile>>(`${catsPath}/${id}`, input);
    return res.data.data;
  },

  async delete(id: string) {
    await apiClient.delete(`${catsPath}/${id}`);
  },
};
