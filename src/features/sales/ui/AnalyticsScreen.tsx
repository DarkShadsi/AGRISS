import { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { db } from '../../../core/database/client';
import { sales as salesTable } from '../../../core/database/schema';
import ScreenContainer from '../../../shared/components/ScreenContainer';
import AppText from '../../../shared/components/AppText';
import AppButton from '../../../shared/components/AppButton';
import FabButton from '../../../shared/components/FabButton';
import SegmentedControl from '../../../shared/components/SegmentedControl';
import { OptionsPopup } from '../../../shared/components/Popup';
import { COLORS } from '../../../shared/theme';
import { addDays, toDateString, todayString } from '../../../shared/utils/dates';
import { formatMoney, formatNumber } from '../../../shared/utils/format';
import { CropService } from '../../crops/services/CropService';
import { SaleService, type PeriodView, type SaleView, type Scope } from '../services/SaleService';
import SaleCard from './SaleCard';

const EMPTY: PeriodView = {
    title: '',
    sales: [],
    summary: { totalYield: 0, totalIncome: 0, unitLabel: '', count: 0, rangeLabel: '' },
};

function SummaryCard({ label, value, note }: { label: string; value: string; note: string }) {
    return (
        <View className="flex-1 bg-surface rounded-2xl border border-line p-3">
            <AppText variant="label" tone="muted">{label}</AppText>
            <AppText variant="heading" weight="bold" tone="primary" numberOfLines={1} adjustsFontSizeToFit>
                {value}
            </AppText>
            <AppText variant="label" tone="muted">{note}</AppText>
        </View>
    );
}

export default function AnalyticsScreen() {
    const [scope, setScope] = useState<Scope>('overall');
    const [anchor, setAnchor] = useState(todayString());
    const [view, setView] = useState<PeriodView>(EMPTY);
    const [menuFor, setMenuFor] = useState<SaleView | null>(null);

    const [tick, setTick] = useState(0);
    const reload = useCallback(() => setTick((t) => t + 1), []);
    useFocusEffect(
        useCallback(() => {
            setAnchor(todayString());
            setTick((t) => t + 1);
        }, [])
    );
    useEffect(() => {
        setView(SaleService.getPeriodView(scope, anchor));
    }, [scope, anchor, tick]);

    const changeScope = (s: Scope) => {
        setScope(s);
        setAnchor(todayString());
    };
    const canForward = SaleService.canGoForward(scope, anchor);
    const s = view.summary;
    const yieldText = `${formatNumber(s.totalYield)}${s.unitLabel ? ` ${s.unitLabel}` : ''}`;

    // TEMPORARY test helpers (dev only; removed in Part 7.3)
    const addSamples = () => {
        const list = CropService.getCrops();
        if (list.length === 0) return;
        const a = list[0];
        const b = list[1] ?? list[0];
        const today = todayString();
        const now = new Date();
        const lastMonth = toDateString(new Date(now.getFullYear(), now.getMonth() - 1, 15));
        const add = (cropId: number, u: string, p: string, d: string) =>
            SaleService.addSale({ cropId, unitsYield: u, pricePerUnit: p, saleDate: d });
        add(a.id, '10', '50', today);
        add(a.id, '12.5', '45.50', addDays(today, -1));
        add(b.id, '5', '40', today);
        add(a.id, '4', '25', lastMonth);
        reload();
    };
    const clearSamples = () => {
        db.delete(salesTable).run();
        reload();
    };

    return (
        <ScreenContainer>
            <View className="px-4 pt-3 gap-3">
                <View className="flex-row items-center gap-3">
                    <AppText variant="heading" weight="bold" tone="primary">Analytics</AppText>
                    <View style={{ flex: 1 }}>
                        <SegmentedControl
                            compact
                            value={scope}
                            onChange={changeScope}
                            options={[
                                { value: 'day', label: 'Day' },
                                { value: 'month', label: 'Month' },
                                { value: 'overall', label: 'Overall' },
                            ]}
                        />
                    </View>
                </View>

                {scope !== 'overall' && (
                    <View className="flex-row items-center justify-between">
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={scope === 'day' ? 'Previous day' : 'Previous month'}
                            onPress={() => setAnchor(SaleService.shift(scope, anchor, -1))}
                            className="w-12 h-12 items-center justify-center"
                        >
                            <Ionicons name="chevron-back" size={30} color={COLORS.primary} />
                        </Pressable>
                        <AppText variant="subheading" weight="semibold" tone="primary">{view.title}</AppText>
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={scope === 'day' ? 'Next day' : 'Next month'}
                            disabled={!canForward}
                            onPress={() => setAnchor(SaleService.shift(scope, anchor, 1))}
                            className="w-12 h-12 items-center justify-center"
                            style={{ opacity: canForward ? 1 : 0.3 }}
                        >
                            <Ionicons name="chevron-forward" size={30} color={COLORS.primary} />
                        </Pressable>
                    </View>
                )}

                <View className="flex-row gap-3">
                    <SummaryCard label="Total Yield" value={yieldText} note={s.rangeLabel} />
                    <SummaryCard label="Total Income" value={formatMoney(s.totalIncome)} note={s.rangeLabel} />
                </View>

                {__DEV__ && (
                    <View className="flex-row gap-3">
                        <View style={{ flex: 1 }}><AppButton title="TEMP add" variant="secondary" onPress={addSamples} /></View>
                        <View style={{ flex: 1 }}><AppButton title="TEMP clear" variant="danger" onPress={clearSamples} /></View>
                    </View>
                )}

                <AppText variant="subheading" weight="bold" tone="primary">Sales Ledger</AppText>
            </View>

            <FlatList
                data={view.sales}
                keyExtractor={(x) => String(x.id)}
                contentContainerStyle={{ padding: 16, paddingBottom: 120, gap: 12 }}
                renderItem={({ item }) => <SaleCard sale={item} onMenu={() => setMenuFor(item)} />}
                ListEmptyComponent={
                    <AppText tone="muted" style={{ textAlign: 'center', marginTop: 24 }}>
                        {scope === 'overall' ? 'No sales yet. Tap + to log your first sale.' : 'No sales in this period.'}
                    </AppText>
                }
            />

            <FabButton label="Add sale" onPress={() => { /* Part 7.3 */ }} />

            <OptionsPopup
                visible={!!menuFor}
                title={menuFor ? `${menuFor.cropName} sale` : undefined}
                onClose={() => setMenuFor(null)}
                options={[
                    { label: 'Edit', onPress: () => setMenuFor(null) },                       // Part 7.3
                    { label: 'Delete', variant: 'danger', onPress: () => setMenuFor(null) },  // Part 7.3
                ]}
            />
        </ScreenContainer>
    );
}