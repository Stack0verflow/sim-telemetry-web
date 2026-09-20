import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
    name: 'convertToPath',
})
export class ConvertToPathPipe implements PipeTransform {
    transform(value: string): string {
        return value.replaceAll(/\s+/g, '_').toLowerCase();
    }
}
