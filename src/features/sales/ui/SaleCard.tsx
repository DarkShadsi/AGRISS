import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AppText from '../../../shared/components/AppText';
import { COLORS } from '../../../shared/theme';
import { formatLongDate } from '../../../shared/utils/dates';
import { formatMoney } from '../../../shared/utils/format';
import type { SaleView } from '../services/SaleService';

type Props = { sale: SaleView; onPress: () => void; onMenu: () => void };

export default function SaleCard({ sale, onPress, onMenu }: Props) {
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Details of the ${sale.cropName} sale`}
            onPress={onPress}
            className="bg-surface rounded-2xl border border-line p-4 flex-row items-center active:bg-primary-soft"
        >
            <View style={{ flex: 1 }}>
                <AppText weight="bold">{`${sale.cropName} - ${formatMoney(sale.total)}`}</AppText>
                <AppText variant="label" tone="muted">{formatLongDate(sale.saleDate)}</AppText>
            </View>
            <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Options for the ${sale.cropName} sale`}
                onPress={onMenu}
                className="w-12 h-12 items-center justify-center -mr-2"
            >
                <Ionicons name="ellipsis-vertical" size={28} color={COLORS.ink} />
            </Pressable>
        </Pressable>
    );
}