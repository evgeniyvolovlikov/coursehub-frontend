const THOUSAND = 1000;
const MILLION = 1_000_000;
/** До 10 тыс. — один знак после запятой (1,2 тыс.), дальше — целые (15 тыс.) */
const PRECISE_BELOW = 10;

/**
 * Компактное число на языке интерфейса без округления вверх:
 * ru 1 250 → «1,2 тыс.», 15 300 → «15 тыс.», 2 400 000 → «2,4 млн»; en «1.2K»; zh «1.5万».
 * Сначала отбрасываем лишние разряды сами (Intl округлил бы 9 999 до «10 тыс.»),
 * затем Intl подбирает единицу и разделитель языка.
 */
export function formatCompactCount(count: number, lang: string): string {
    if (count < THOUSAND) return String(count);
    const unit = count < MILLION ? THOUSAND : MILLION;
    const value = count / unit;
    const step = value < PRECISE_BELOW ? 10 : 1;
    const truncated = (Math.floor(value * step) / step) * unit;
    return new Intl.NumberFormat(lang, {
        notation: 'compact',
        maximumFractionDigits: 1,
    }).format(truncated);
}
