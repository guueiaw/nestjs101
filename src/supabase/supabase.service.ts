import { Injectable } from '@nestjs/common';
import { createClient } from '@supabase/supabase-js';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class SupabaseService {

  private readonly client: any;

  constructor(private readonly configService: ConfigService) {

    const url = this.configService.get<string>('supabase.url');
    const key = this.configService.get<string>('supabase.key');

    this.client = createClient(url!, key!);
  }

  getClient() {
    return this.client;
  }
}