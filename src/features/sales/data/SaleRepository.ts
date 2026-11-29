import { and, desc, eq, gte, lte } from 'drizzle-orm';
import { db } from '../../../core/database/client';
import { crops, cropsCatalog, sales } from '../../../core/database/schema';
import type { Crop } from '../../crops/data/CropRepository';
import type { CatalogCrop } from '../../crops/data/CatalogRepository';

export type Sale = typeof sales.$inferSelect;
export type NewSale = typeof sales.$inferInsert;
export type SaleWithCrop = { sale: Sale; crop: Crop; catalog: CatalogCrop | null };

const baseQuery = () =>
    db
        .select({ sale: sales, crop: crops, catalog: cropsCatalog })
        .from(sales)
        .innerJoin(crops, eq(sales.cropId, crops.id))
        .leftJoin(cropsCatalog, eq(crops.catalogId, cropsCatalog.id));

export const SaleRepository = {
    /** Newest first. */
    findAll(): SaleWithCrop[] {
        return baseQuery().orderBy(desc(sales.saleDate), desc(sales.id)).all();
    },

    findBetween(from: string, to: string): SaleWithCrop[] {
        return baseQuery()
            .where(and(gte(sales.saleDate, from), lte(sales.saleDate, to)))
            .orderBy(desc(sales.saleDate), desc(sales.id))
            .all();
    },

    findById(id: number): SaleWithCrop | undefined {
        return baseQuery().where(eq(sales.id, id)).get();
    },

    insert(data: Omit<NewSale, 'id'>): Sale {
        return db.insert(sales).values(data).returning().get();
    },

    update(id: number, data: Partial<Omit<NewSale, 'id'>>): void {
        db.update(sales).set(data).where(eq(sales.id, id)).run();
    },

    delete(id: number): void {
        db.delete(sales).where(eq(sales.id, id)).run();
    },

    /** Put back a sale exactly as it was (used by Undo). */
    restore(sale: Sale): void {
        db.insert(sales).values(sale).run();
    },
};