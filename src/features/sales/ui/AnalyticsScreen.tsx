import { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import ScreenContainer from '../../../shared/components/ScreenContainer';
import AppText from '../../../shared/components/AppText';
import FabButton from '../../../shared/components/FabButton';
import SegmentedControl from '../../../shared/components/SegmentedControl';
import { COLORS } from '../../../shared/theme';
import { todayString } from '../../../shared/utils/dates';
import { formatMoney, formatNumber } from '../../../shared/utils/format';
import { SaleService, type PeriodView, type Scope } from '../services/SaleService';
import SaleCard from './SaleCard';
import { useSaleActions } from './useSaleActions';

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

    const saleActions = useSaleActions({ onChanged: reload });

    const changeScope = (s: Scope) => {
        setScope(s);
        setAnchor(todayString());
    };
    const canForward = SaleService.canGoForward(scope, anchor);
    const s = view.summary;
    const yieldText = `${formatNumber(s.totalYield)}${s.unitLabel ? ` ${s.unitLabel}` : ''}`;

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

                <AppText variant="subheading" weight="bold" tone="primary">Sales Ledger</AppText>
            </View>

            <FlatList
                data={view.sales}
                keyExtractor={(x) => String(x.id)}
                contentContainerStyle={{ padding: 16, paddingBottom: 120, gap: 12 }}
                renderItem={({ item }) => (
                    <SaleCard
                        sale={item}
                        onPress={() => saleActions.openInfo(item)}
                        onMenu={() => saleActions.openMenu(item)}
                    />
                )}
                ListEmptyComponent={
                    <AppText tone="muted" style={{ textAlign: 'center', marginTop: 24 }}>
                        {scope === 'overall' ? 'No sales yet. Tap + to log your first sale.' : 'No sales in this period.'}
                    </AppText>
                }
            />

            <FabButton label="Add sale" onPress={saleActions.openAdd} />
            {saleActions.dialogs}
        </ScreenContainer>
    );
}