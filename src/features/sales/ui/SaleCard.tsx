import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AppText from '../../../shared/components/AppText';
import { COLORS } from '../../../shared/theme';
import { formatLongDate } from '../../../shared/utils/dates';
import { formatMoney, formatNumber } from '../../../shared/utils/format';
import type { SaleView } from '../services/SaleService';

function Detail({ label, value }: { label: string; value: string }) {
    return (
        <AppText variant="label" tone="muted">
            {`${label}: `}
            <AppText variant="label" weight="semibold">{value}</AppText>
        </AppText>
    );
}

export default function SaleCard({ sale, onMenu }: { sale: SaleView; onMenu: () => void }) {
    return (
        <View className="bg-surface rounded-2xl border border-line p-4">
            <View className="flex-row items-start">
                <AppText weight="bold" style={{ flex: 1 }}>{`${sale.cropName} - ${formatMoney(sale.total)}`}</AppText>
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Options for the ${sale.cropName} sale`}
                    onPress={onMenu}
                    className="w-12 h-12 items-center justify-center -mt-2 -mr-2"
                >
                    <Ionicons name="ellipsis-vertical" size={28} color={COLORS.ink} />
                </Pressable>
            </View>
            <AppText variant="label" tone="muted">
                {`Block ${sale.block}${sale.cropDeleted ? ' (crop deleted)' : ''}`}
            </AppText>
            <View style={{ marginTop: 6 }}>
                <Detail label="Price per unit" value={formatMoney(sale.pricePerUnit)} />
                <Detail label="Units yield" value={formatNumber(sale.unitsYield)} />
                <Detail label="Unit used" value={sale.unit} />
                <Detail label="Date" value={formatLongDate(sale.saleDate)} />
            </View>
        </View>
    );
}