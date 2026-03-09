import { Injectable } from '@nestjs/common';
import { SupabaseService } from '../../../supabase/supabase.service';

@Injectable()
export class ProductsRepository {

  constructor(private readonly supabaseService: SupabaseService) { }

  async findAll() {

    const supabase = this.supabaseService.getClient();

    const { data, error } = await supabase
      .from('products')
      .select('*');

    if (error) throw error;

    return data;
  }

  async create(payload) {

    const supabase = this.supabaseService.getClient();

    const { data, error } = await supabase
      .from('products')
      .insert(payload)
      .select();

    if (error) throw error;

    return data;
  }

  async findOne(id: number) {
    const supabase = this.supabaseService.getClient();

    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw error;

    return data;
  }

  async update(id: number, payload) {
    const supabase = this.supabaseService.getClient();

    const { data, error } = await supabase
      .from('products')
      .update(payload)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    return data;
  }

  async remove(id: number) {
    const supabase = this.supabaseService.getClient();

    const { data, error } = await supabase
      .from('products')
      .delete()
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    return data;
  }
}