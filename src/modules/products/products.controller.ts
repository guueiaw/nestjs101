import { Controller, Get, Post, Body, Patch, Param, Delete, Version, HttpCode, UseGuards, UseInterceptors } from '@nestjs/common';
import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { AuthGuard } from 'src/common/guard/auth/auth.guard';
import { ResponseInterceptor } from 'src/common/interceptors/response.interceptor';
import { ParseIdPipe } from 'src/common/pipes/parse-id/parse-id.pipe';
import { ApiBearerAuth } from '@nestjs/swagger';

@Controller('products')
@UseGuards(AuthGuard)
@ApiBearerAuth('access-token')
@UseInterceptors(ResponseInterceptor)
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Post()
  @Version('1')
  createV1(@Body() createProductDto: CreateProductDto) {
    return this.productsService.create(createProductDto);
  }

  @Get()
  @Version('1')
  @HttpCode(200)
  findAllV1() {
    return this.productsService.findAll();
  }

  @Get(':id')
  @Version('1')
  findOneV1(@Param('id', ParseIdPipe) id: number) {
    return this.productsService.findOne(id);
  }

  @Patch(':id')
  @Version('1')
  updateV1(@Param('id', ParseIdPipe) id: number, @Body() updateProductDto: UpdateProductDto) {
    return this.productsService.update(id, updateProductDto);
  }

  @Delete(':id')
  @Version('1')
  removeV1(@Param('id', ParseIdPipe) id: number) {
    return this.productsService.remove(id);
  }
}
