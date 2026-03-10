import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

@Injectable()
export class ParseIdPipe implements PipeTransform {
  transform(value: string) {
    console.log('>>>>', value);
    
    const val = Number(value);

    if (isNaN(val)) {
      throw new BadRequestException('ID must be a number');
    }

    return val;
  }
}
