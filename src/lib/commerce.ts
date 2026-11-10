import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
export const defaultCommerce = { id: 1, usd_only: false, currencies: ['USD', 'TOMAN'], whatsapp_url: 'https://wa.me/message/TCI5KAQ7V5RRM1' };
export function useCommerce() {
  return useQuery({ queryKey: ['commerce-settings'], queryFn: async () => {
    const { data, error } = await supabase.from('commerce_settings').select('*').eq('id',1).maybeSingle();
    if(error) throw error;
    return data ?? defaultCommerce;
  }, refetchInterval: 15000 }).data ?? defaultCommerce;
}