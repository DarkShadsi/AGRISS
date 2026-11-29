import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { eq } from 'drizzle-orm';
import ScreenContainer from '../../../shared/components/ScreenContainer';
import AppText from '../../../shared/components/AppText';
import AppButton from '../../../shared/components/AppButton';
import { db } from '../../../core/database/client';
import { crops, sales } from '../../../core/database/schema';
import { CropService } from '../../crops/services/CropService';
import { SaleService, type PeriodView, type SaleInput } from '../services/SaleService';
import { formatMoney, formatNumber } from '../../../shared/utils/format';
import { addDays, toDateString, todayString } from '../../../shared/utils/dates';

export default function AnalyticsScreen() {
    const [lines, setLines] = useState<string[]>([]);

    const runTest = () => {
        const today = todayString();
        const now = new Date();
        const lastMonth = toDateString(new Date(now.getFullYear(), now.getMonth() - 1, 15));

        const crop = CropService.addCrop({ name: 'ZZ Sale Crop', block: '98', quantity: '10', unit: 'kg', plantingDate: today });
        if (!crop.ok) { setLines(['Crop failed: ' + JSON.stringify(crop.errors)]); return; }
        const id = crop.crop.id;
        const cleanup = () => {
            db.delete(sales).where(eq(sales.cropId, id)).run();
            db.delete(crops).where(eq(crops.id, id)).run();
        };

        const add = (u: string, p: string, d: string) =>
            SaleService.addSale({ cropId: id, unitsYield: u, pricePerUnit: p, saleDate: d });
        const a = add('10', '50', today);
        const b = add('5', '40', today);
        const c = add('4', '25', lastMonth);
        if (!a.ok || !b.ok || !c.ok) { cleanup(); setLines(['Adding the test sales failed']); return; }

        const bad = (input: Partial<SaleInput>) => {
            const r = SaleService.addSale({ cropId: id, unitsYield: '1', pricePerUnit: '1', saleDate: today, ...input });
            return r.ok ? 'none' : Object.keys(r.errors).join(', ');
        };
        const fmt = (v: PeriodView) =>
            `${formatNumber(v.summary.totalYield)} ${v.summary.unitLabel}, ${formatMoney(v.summary.totalIncome)}, ${v.sales.length} sale${v.sales.length === 1 ? '' : 's'}`;
        const overall = () => SaleService.getPeriodView('overall', today);

        const out: string[] = [];
        out.push(`Validation: empty -> ${bad({ cropId: null, unitsYield: '', pricePerUnit: '' })} | zero -> ${bad({ unitsYield: '0', pricePerUnit: '0' })} | future -> ${bad({ saleDate: addDays(today, 1) })}`);
        out.push(`Overall: ${fmt(overall())} (${overall().summary.rangeLabel})`);
        out.push(`Ledger order: ${overall().sales.map((s) => formatMoney(s.total)).join(', ')}`);
        out.push(`Day (today): ${fmt(SaleService.getPeriodView('day', today))}`);
        out.push(`Month (this): ${fmt(SaleService.getPeriodView('month', today))}`);
        out.push(`Month (previous): ${fmt(SaleService.getPeriodView('month', SaleService.shift('month', today, -1)))}`);
        out.push(`Forward allowed: today ${SaleService.canGoForward('day', today)}, this month ${SaleService.canGoForward('month', today)}, last month ${SaleService.canGoForward('month', SaleService.shift('month', today, -1))}`);

        const up = SaleService.updateSale(a.sale.id, { cropId: id, unitsYield: '12', pricePerUnit: '50', saleDate: today });
        const afterEdit = formatMoney(overall().summary.totalIncome);
        if (up.ok) SaleService.undo(up.undo);
        out.push(`Edit 10 -> 12 units: ${afterEdit}; after Undo: ${formatMoney(overall().summary.totalIncome)}`);

        const del = SaleService.deleteSale(c.sale.id);
        const afterDelete = formatMoney(overall().summary.totalIncome);
        if (del) SaleService.undo(del);
        out.push(`Delete last month's sale: ${afterDelete}; after Undo: ${formatMoney(overall().summary.totalIncome)}`);

        CropService.updateCrop(id, { name: 'ZZ Sale Crop', block: '98', quantity: '10', unit: 'sack', plantingDate: today });
        out.push(`Crop unit changed to sack; sales still show: ${overall().sales[0]?.unit}`);

        cleanup();
        setLines(out);
    };

    return (
        <ScreenContainer>
            <ScrollView contentContainerStyle={{ padding: 20, gap: 12 }}>
                <AppButton title="Run sales rules test" onPress={runTest} />
                {lines.map((l) => (
                    <AppText key={l}>{l}</AppText>
                ))}
            </ScrollView>
        </ScreenContainer>
    );
}