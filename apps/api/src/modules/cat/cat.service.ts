import { prisma } from "@anvia/db";
import type { CreateCatInput, PaginationInput, UpdateCatInput } from "@anvia/shared";

function catData({ birthDate, ...input }: UpdateCatInput) {
  return { ...input, birthDate: birthDate ? new Date(birthDate) : birthDate };
}

export const catService = {
  create(userId: string, input: CreateCatInput) {
    return prisma.cat.create({ data: { ...catData(input), name: input.name, userId } });
  },

  async findAll(userId: string, { page, limit }: PaginationInput) {
    const where = { userId };
    const [items, total] = await prisma.$transaction(
      [
        prisma.cat.findMany({
          where,
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          skip: (page - 1) * limit,
          take: limit,
        }),
        prisma.cat.count({ where }),
      ],
      { isolationLevel: "RepeatableRead" },
    );

    return {
      items,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  },

  findById(userId: string, id: string) {
    return prisma.cat.findUniqueOrThrow({ where: { id, userId } });
  },

  update(userId: string, id: string, input: UpdateCatInput) {
    return prisma.cat.update({ where: { id, userId }, data: catData(input) });
  },

  delete(userId: string, id: string) {
    return prisma.cat.delete({ where: { id, userId } });
  },
};
