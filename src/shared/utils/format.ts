const withCommas = (digits: string) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

/** 12500 -> "₱12,500.00" */
export function formatMoney(n: number): string {
    const [whole, cents] = Math.abs(n).toFixed(2).split('.');
    return `${n < 0 ? '-' : ''}₱${withCommas(whole)}.${cents}`;
}

/** 12.5 -> "12.5", 10 -> "10", 1200 -> "1,200" */
export function formatNumber(n: number): string {
    const [whole, decimals] = String(Math.round(n * 100) / 100).split('.');
    return withCommas(whole) + (decimals ? `.${decimals}` : '');
}