// Configuração do painel. Estes dois valores são PÚBLICOS por natureza (a chave "anon" foi feita para ficar no site).
// A segurança está nas regras do banco (supabase/schema.sql), não em esconder a chave.
// NUNCA coloque aqui a chave "service_role" nem a senha do banco.
window.CMS_CONFIG={
 SUPABASE_URL:"",       // ex.: https://abcdefgh.supabase.co
 SUPABASE_ANON_KEY:"",  // Project Settings > API > anon public
 SITE_URL:"https://camargobruno45-ux.github.io/fora-da-manchete."
};
