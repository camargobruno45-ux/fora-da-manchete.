// Configuração do painel. Estes dois valores são PÚBLICOS por natureza (a chave "anon" foi feita para ficar no site).
// A segurança está nas regras do banco (supabase/schema.sql), não em esconder a chave.
// NUNCA coloque aqui a chave "service_role" nem a senha do banco.
window.CMS_CONFIG={
 SUPABASE_URL:"https://zglcnzxgkixzzyuydmdr.supabase.co", // ex.: https://abcdefgh.supabase.co
 SUPABASE_ANON_KEY:"sb_publishable_inqgC3rbEuxN_p29sXo8MA_CxeNhINp", // Project Settings > API > anon public
 SITE_URL:"https://jornalforadamanchete.github.io"
};
