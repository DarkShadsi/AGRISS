import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Popup } from '../../../shared/components/Popup';
import AppText from '../../../shared/components/AppText';
import AppButton from '../../../shared/components/AppButton';
import TextField from '../../../shared/components/TextField';
import DateField from '../../../shared/components/DateField';
import Dropdown from '../../../shared/components/Dropdown';
import { todayString } from '../../../shared/utils/dates';
import { formatMoney } from '../../../shared/utils/format';
import { SaleService, type CropOption, type SaleErrors, type SaleUndo, type SaleView } from '../services/SaleService';

/** Digits and a single decimal point only. */
const cleanNumber = (t: string) => {
    const s = t.replace(',', '.').replace(/[^0-9.]/g, '');
    const i = s.indexOf('.');
    return i === -1 ? s : s.slice(0, i + 1) + s.slice(i + 1).replace(/\./g, '');
};
const toNumber = (t: string) => Number(t.replace(',', '.'));

type Props = {
    visible: boolean;
    mode: 'add' | 'edit';
    sale?: SaleView | null;
    onClose: () => void;
    onSaved: (message: string, undo?: SaleUndo) => void;
};

export default function SaleFormPopup({ visible, mode, sale, onClose, onSaved }: Props) {
    const [options, setOptions] = useState<CropOption[]>([]);
    const [cropId, setCropId] = useState('');
    const [units, setUnits] = useState('');
    const [price, setPrice] = useState('');
    const [date, setDate] = useState(todayString());
    const [errors, setErrors] = useState<SaleErrors>({});

    useEffect(() => {
        if (!visible) return;
        const opts = SaleService.getCropOptions(mode === 'edit' ? sale?.id : undefined);
        setOptions(opts);
        if (mode === 'edit' && sale) {
            setCropId(String(sale.cropId));
            setUnits(String(sale.unitsYield));
            setPrice(String(sale.pricePerUnit));
            setDate(sale.saleDate);
        } else {
            setCropId(opts.length === 1 ? String(opts[0].id) : '');
            setUnits('');
            setPrice('');
            setDate(todayString());
        }
        setErrors({});
    }, [visible, mode, sale?.id]);

    const u = toNumber(units);
    const p = toNumber(price);
    const total = u > 0 && p > 0 ? Math.round(u * p * 100) / 100 : 0;

    const submit = () => {
        const input = {
            cropId: cropId === '' ? null : Number(cropId),
            unitsYield: units,
            pricePerUnit: price,
            saleDate: date,
        };
        if (mode === 'edit' && sale) {
            const res = SaleService.updateSale(sale.id, input);
            if (!res.ok) { setErrors(res.errors); return; }
            onClose();
            onSaved('Sale has been updated successfully!', res.undo);
        } else {
            const res = SaleService.addSale(input);
            if (!res.ok) { setErrors(res.errors); return; }
            onClose();
            onSaved('Sale has been logged successfully!');
        }
    };

    return (
        <Popup visible={visible} onClose={onClose}>
            <AppText variant="heading" weight="bold" tone="primary" style={{ marginBottom: 12 }}>
                {mode === 'edit' ? 'Edit sale' : 'Add sale'}
            </AppText>
            <ScrollView style={{ flexShrink: 1 }} keyboardShouldPersistTaps="handled" nestedScrollEnabled>
                <View style={{ gap: 14 }}>
                    <View style={{ gap: 6 }}>
                        <AppText weight="semibold">Crop</AppText>
                        <Dropdown
                            value={cropId}
                            onChange={setCropId}
                            options={[
                                { value: '', label: 'Select a crop' },
                                ...options.map((o) => ({ value: String(o.id), label: o.label })),
                            ]}
                        />
                        {errors.crop ? <AppText variant="label" tone="danger">{errors.crop}</AppText> : null}
                        {options.length === 0 ? (
                            <AppText variant="label" tone="muted">You have no crops yet. Add a crop in the Crops tab first.</AppText>
                        ) : null}
                    </View>

                    <TextField
                        label="Units yield"
                        value={units}
                        onChangeText={(t) => setUnits(cleanNumber(t))}
                        keyboardType="decimal-pad"
                        error={errors.unitsYield}
                    />
                    <TextField
                        label="Price per unit (₱)"
                        value={price}
                        onChangeText={(t) => setPrice(cleanNumber(t))}
                        keyboardType="decimal-pad"
                        error={errors.pricePerUnit}
                    />
                    <DateField label="Date" value={date} onValueChange={setDate} error={errors.saleDate} maxDate={todayString()} />

                    <View className="bg-primary-soft rounded-2xl p-3">
                        <AppText weight="bold" tone="primary">{`Total: ${formatMoney(total)}`}</AppText>
                    </View>
                </View>
            </ScrollView>

            <View className="flex-row gap-3" style={{ marginTop: 16 }}>
                <View style={{ flex: 1 }}><AppButton title="Cancel" variant="secondary" onPress={onClose} /></View>
                <View style={{ flex: 1 }}><AppButton title={mode === 'edit' ? 'Edit' : 'Add'} onPress={submit} /></View>
            </View>
        </Popup>
    );
}