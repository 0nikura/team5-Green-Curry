import { createClient } from
    "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

// Supabase の接続情報
const supabaseUrl = "https://vgfdspjnjxovkednlgsj.supabase.co";
const supabaseKey = "sb_publishable_NJoTo_p4eLerbxWhxDPzhg_ZuCUL4VF";

// Supabase に接続
export const supabase = createClient(
    supabaseUrl,
    supabaseKey
);
