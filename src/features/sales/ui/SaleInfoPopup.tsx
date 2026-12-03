import { View } from 'react-native';
import { Popup } from '../../../shared/components/Popup';
import AppText from '../../../shared/components/AppText';
import AppButton from '../../../shared/components/AppButton';
import { formatLongDate } from '../../../shared/utils/dates';
import { formatMoney, formatNumber } from '../../../shared/utils/format';
import type { SaleView } from '../services/SaleService';

function Row({ label, value }: { label: string; value: string }) {
    return (
        <AppText tone="muted" style={{ paddingVertical: 3 }}>
            {`${label}: `}
            <AppText weight="semibold" tone="primary">{value}</AppText>
        </AppText>
    );
}

export default function SaleInfoPopup({ sale, onClose }: { sale: SaleView | null; onClose: () => void }) {
    return (
        <Popup visible={!!sale} onClose={onClose}>
            {sale && (
                <>
                    <AppText variant="heading" weight="bold" tone="primary" style={{ marginBottom: 12 }}>
                        {sale.cropName}
                    </AppText>
                    <Row label="Total" value={formatMoney(sale.total)} />
                    <Row label="Date" value={formatLongDate(sale.saleDate)} />
                    <Row label="Block" value={`${sale.block}${sale.cropDeleted ? ' (crop deleted)' : ''}`} />
                    <Row label="Units yield" value={formatNumber(sale.unitsYield)} />
                    <Row label="Unit used" value={sale.unit} />
                    <Row label="Price per unit" value={formatMoney(sale.pricePerUnit)} />
                    <View style={{ marginTop: 16 }}>
                        <AppButton title="Close" onPress={onClose} />
                    </View>
                </>
            )}
        </Popup>
    );
}