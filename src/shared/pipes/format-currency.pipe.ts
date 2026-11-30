import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
    name: 'formatCurrency',
    standalone: true,
})
export class FormatCurrencyPipe implements PipeTransform {
    transform(value: number, currency = 'RUB'): string {
        if (value === null || value === undefined) return '';

        return new Intl.NumberFormat('ru-RU', {
            style: 'currency',
            currency,
            minimumFractionDigits: 0,
            maximumFractionDigits: 0,
        }).format(value);
    }
}
