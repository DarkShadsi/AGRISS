import { useState, type ReactNode } from 'react';
import { MessagePopup, OptionsPopup } from '../../../shared/components/Popup';
import { ConfirmPopup, UndoPopup } from '../../../shared/components/Dialogs';
import { SaleService, type SaleUndo, type SaleView } from '../services/SaleService';
import SaleFormPopup from './SaleFormPopup';
import SaleInfoPopup from './SaleInfoPopup';

export function useSaleActions({ onChanged }: { onChanged: () => void }) {
    const [form, setForm] = useState<{ open: boolean; mode: 'add' | 'edit'; sale: SaleView | null }>({
        open: false,
        mode: 'add',
        sale: null,
    });
    const [menuFor, setMenuFor] = useState<SaleView | null>(null);
    const [deleteFor, setDeleteFor] = useState<SaleView | null>(null);
    const [undo, setUndo] = useState<{ message: string; action: SaleUndo } | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const [infoFor, setInfoFor] = useState<SaleView | null>(null);

    const onSaved = (message: string, action?: SaleUndo) => {
        onChanged();
        if (action) setUndo({ message, action });
        else setNotice(message);
    };

    const confirmDelete = () => {
        const sale = deleteFor;
        setDeleteFor(null);
        if (!sale) return;
        const action = SaleService.deleteSale(sale.id);
        onChanged();
        if (action) setUndo({ message: 'Sale has been deleted successfully!', action });
    };

    const doUndo = () => {
        if (undo) SaleService.undo(undo.action);
        setUndo(null);
        onChanged();
    };

    const dialogs: ReactNode = (
        <>
            <OptionsPopup
                visible={!!menuFor}
                title={menuFor ? `${menuFor.cropName} sale` : undefined}
                onClose={() => setMenuFor(null)}
                options={[
                    {
                        label: 'Edit',
                        onPress: () => { setForm({ open: true, mode: 'edit', sale: menuFor }); setMenuFor(null); },
                    },
                    {
                        label: 'Delete',
                        variant: 'danger',
                        onPress: () => { setDeleteFor(menuFor); setMenuFor(null); },
                    },
                ]}
            />
            <SaleFormPopup
                visible={form.open}
                mode={form.mode}
                sale={form.sale}
                onClose={() => setForm((f) => ({ ...f, open: false }))}
                onSaved={onSaved}
            />
            <MessagePopup visible={!!notice} message={notice ?? ''} onClose={() => setNotice(null)} />
            <ConfirmPopup
                visible={!!deleteFor}
                title="Delete sale record"
                message={deleteFor ? `Are you sure you want to remove this ${deleteFor.cropName} sale record?` : ''}
                confirmLabel="Delete"
                danger
                onConfirm={confirmDelete}
                onCancel={() => setDeleteFor(null)}
            />
            <UndoPopup visible={!!undo} message={undo?.message ?? ''} onUndo={doUndo} onOkay={() => setUndo(null)} />
            <SaleInfoPopup sale={infoFor} onClose={() => setInfoFor(null)} />
        </>
    );

    return {
        openAdd: () => setForm({ open: true, mode: 'add', sale: null }),
        openMenu: (sale: SaleView) => setMenuFor(sale),
        openInfo: (sale: SaleView) => setInfoFor(sale),
        dialogs,
    };
}