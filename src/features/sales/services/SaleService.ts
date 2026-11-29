import { CropRepository, cropName, type CropWithCatalog } from '../../crops/data/CropRepository';
import { CropService } from '../../crops/services/CropService';
import { naturalCompare } from '../../../shared/utils/naturalCompare';
import { addDays, formatLongDate, parseDate, toDateString, todayString } from '../../../shared/utils/dates';
import { SaleRepository, type Sale, type SaleWithCrop } from '../data/SaleRepository';

export type Scope = 'day' | 'month' | 'overall';

export type SaleView = {
    id: number;
    cropId: number;
    cropName: string;
    block: string;
    cropDeleted: boolean;
    unitsYield: number;
    pricePerUnit: number;
    total: number;
    unit: string;
    saleDate: string;
};
export type Summary = { totalYield: number; totalIncome: number; unitLabel: string; count: number; rangeLabel: string };
export type PeriodView = { title: string; sales: SaleView[]; summary: Summary };
export type SaleInput = { cropId: number | null; unitsYield: string; pricePerUnit: string; saleDate: string };
export type SaleErrors = Partial<Record<'crop' | 'unitsYield' | 'pricePerUnit' | 'saleDate', string>>;
export type SaleUndo = { kind: 'update'; before: Sale } | { kind: 'delete'; sale: Sale };
export type CropOption = { id: number; label: string };

const MONTHS = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
];
const round2 = (n: number) => Math.round(n * 100) / 100;
const monthLabel = (date: string) => {
    const d = parseDate(date);
    return `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};
const monthStart = (date: string) => {
    const d = parseDate(date);
    return toDateString(new Date(d.getFullYear(), d.getMonth(), 1));
};
const monthEnd = (date: string) => {
    const d = parseDate(date);
    return toDateString(new Date(d.getFullYear(), d.getMonth() + 1, 0));
};

function toView(r: SaleWithCrop): SaleView {
    return {
        id: r.sale.id,
        cropId: r.crop.id,
        cropName: cropName({ crop: r.crop, catalog: r.catalog }),
        block: r.crop.block,
        cropDeleted: r.crop.deletedAt !== null,
        unitsYield: r.sale.unitsYield,
        pricePerUnit: r.sale.pricePerUnit,
        total: round2(r.sale.unitsYield * r.sale.pricePerUnit),
        unit: r.sale.unit,
        saleDate: r.sale.saleDate,
    };
}

function overallRange(sales: SaleView[]): string {
    if (sales.length === 0) return 'No sales yet';
    const dates = sales.map((s) => s.saleDate).sort();
    const a = parseDate(dates[0]);
    const b = parseDate(dates[dates.length - 1]);
    if (a.getFullYear() === b.getFullYear()) {
        return a.getMonth() === b.getMonth()
            ? `${MONTHS[a.getMonth()]} ${a.getFullYear()}`
            : `${MONTHS[a.getMonth()]} – ${MONTHS[b.getMonth()]} ${a.getFullYear()}`;
    }
    return `${MONTHS[a.getMonth()]} ${a.getFullYear()} – ${MONTHS[b.getMonth()]} ${b.getFullYear()}`;
}

function summarize(sales: SaleView[], rangeLabel: string): Summary {
    const units = [...new Set(sales.map((s) => s.unit))];
    return {
        totalYield: round2(sales.reduce((sum, s) => sum + s.unitsYield, 0)),
        totalIncome: round2(sales.reduce((sum, s) => sum + s.total, 0)),
        unitLabel: units.length === 1 ? units[0] : units.length === 0 ? '' : 'units',
        count: sales.length,
        rangeLabel,
    };
}

function parseAmount(s: string): number {
    const n = Number(String(s).trim().replace(',', '.'));
    return Number.isFinite(n) ? n : NaN;
}

function validate(input: SaleInput, today: string): { errors: SaleErrors; units: number; price: number } {
    const errors: SaleErrors = {};
    if (input.cropId === null) errors.crop = 'Please select the crop.';
    const units = parseAmount(input.unitsYield);
    if (!(units > 0)) errors.unitsYield = 'Enter the units yield (more than 0).';
    const price = parseAmount(input.pricePerUnit);
    if (!(price > 0)) errors.pricePerUnit = 'Enter the price per unit (more than 0).';
    const d = input.saleDate;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || toDateString(parseDate(d)) !== d) {
        errors.saleDate = 'Please choose the date.';
    } else if (d > today) {
        errors.saleDate = 'The date cannot be in the future.';
    }
    return { errors, units: round2(units), price: round2(price) };
}

export const SaleService = {
    /** Ledger and summary for a period. `anchor` is any date inside the day or month. */
    getPeriodView(scope: Scope, anchor: string): PeriodView {
        const rows =
            scope === 'overall'
                ? SaleRepository.findAll()
                : scope === 'day'
                    ? SaleRepository.findBetween(anchor, anchor)
                    : SaleRepository.findBetween(monthStart(anchor), monthEnd(anchor));
        const sales = rows.map(toView);
        const title = scope === 'overall' ? 'All sales' : scope === 'day' ? formatLongDate(anchor) : monthLabel(anchor);
        return { title, sales, summary: summarize(sales, scope === 'overall' ? overallRange(sales) : title) };
    },

    /** Move the period back (-1) or forward (+1). */
    shift(scope: Scope, anchor: string, delta: number): string {
        if (scope === 'day') return addDays(anchor, delta);
        if (scope === 'month') {
            const d = parseDate(anchor);
            return toDateString(new Date(d.getFullYear(), d.getMonth() + delta, 1));
        }
        return anchor;
    },

    canGoForward(scope: Scope, anchor: string): boolean {
        const today = todayString();
        if (scope === 'day') return anchor < today;
        if (scope === 'month') return monthStart(anchor) < monthStart(today);
        return false;
    },

    getSale(id: number): SaleView | null {
        const r = SaleRepository.findById(id);
        return r ? toView(r) : null;
    },

    /** Crops for the form's dropdown. When editing, the sale's own crop stays selectable even if deleted. */
    getCropOptions(forSaleId?: number): CropOption[] {
        const options: CropOption[] = CropService.getCrops()
            .sort((a, b) => naturalCompare(a.block, b.block))
            .map((c) => ({ id: c.id, label: `${c.name} (Block ${c.block})` }));
        if (forSaleId !== undefined) {
            const r = SaleRepository.findById(forSaleId);
            if (r && !options.some((o) => o.id === r.crop.id)) {
                options.unshift({
                    id: r.crop.id,
                    label: `${cropName({ crop: r.crop, catalog: r.catalog })} (Block ${r.crop.block}, deleted)`,
                });
            }
        }
        return options;
    },

    addSale(input: SaleInput): { ok: true; sale: Sale } | { ok: false; errors: SaleErrors } {
        const { errors, units, price } = validate(input, todayString());
        let crop: CropWithCatalog | undefined;
        if (input.cropId !== null) {
            crop = CropRepository.findById(input.cropId);
            if (!crop) errors.crop = 'This crop no longer exists.';
        }
        if (Object.keys(errors).length > 0 || !crop) return { ok: false, errors };
        const sale = SaleRepository.insert({
            cropId: crop.crop.id,
            unitsYield: units,
            pricePerUnit: price,
            saleDate: input.saleDate,
            unit: crop.crop.unit,
        });
        return { ok: true, sale };
    },

    updateSale(id: number, input: SaleInput): { ok: true; undo: SaleUndo } | { ok: false; errors: SaleErrors } {
        const existing = SaleRepository.findById(id);
        if (!existing) return { ok: false, errors: { crop: 'This sale no longer exists.' } };
        const { errors, units, price } = validate(input, todayString());
        let unit = existing.sale.unit; // keep the unit saved with the sale unless the crop changes
        if (input.cropId !== null && input.cropId !== existing.sale.cropId) {
            const crop = CropRepository.findById(input.cropId);
            if (!crop) errors.crop = 'This crop no longer exists.';
            else unit = crop.crop.unit;
        }
        if (Object.keys(errors).length > 0) return { ok: false, errors };
        SaleRepository.update(id, {
            cropId: input.cropId as number,
            unitsYield: units,
            pricePerUnit: price,
            saleDate: input.saleDate,
            unit,
        });
        return { ok: true, undo: { kind: 'update', before: existing.sale } };
    },

    deleteSale(id: number): SaleUndo | null {
        const existing = SaleRepository.findById(id);
        if (!existing) return null;
        SaleRepository.delete(id);
        return { kind: 'delete', sale: existing.sale };
    },

    undo(u: SaleUndo): void {
        if (u.kind === 'delete') {
            SaleRepository.restore(u.sale);
        } else {
            const b = u.before;
            SaleRepository.update(b.id, {
                cropId: b.cropId,
                unitsYield: b.unitsYield,
                pricePerUnit: b.pricePerUnit,
                saleDate: b.saleDate,
                unit: b.unit,
            });
        }
    },
};