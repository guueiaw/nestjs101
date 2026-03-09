import { Injectable } from '@nestjs/common';
import { SupabaseService } from '../../../supabase/supabase.service';

@Injectable()
export class UsersRepository {

  constructor(private readonly supabaseService: SupabaseService) { }

  async findAll() {

    const supabase = this.supabaseService.getClient();

    const { data, error } = await supabase
      .from('users')
      .select('*');

    if (error) throw error;

    return data;
  }

  async create(payload) {

    const supabase = this.supabaseService.getClient();

    const { data, error } = await supabase
      .from('users')
      .insert(payload)
      .select();

    if (error) throw error;

    return data;
  }

  async findOne(id: number) {
    const supabase = this.supabaseService.getClient();

    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw error;

    return data;
  }

  async update(id: number, payload) {
    const supabase = this.supabaseService.getClient();

    const { data, error } = await supabase
      .from('users')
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
      .from('users')
      .delete()
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    return data;
  }
}