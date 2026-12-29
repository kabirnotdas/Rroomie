// Where the app finds its database. Both values are safe to be public: they only
// identify the project, and the rules inside the database protect the data.
// NEVER put the "service_role" or "secret" key here.
const url = 'https://qqgrahexhnpwgbkytpde.supabase.co';
const publicKey = 'sb_publishable_NLuSy0spnE_i9eDUsaPIDg_k5l8Ou3G';

export const supabaseUrl: string = process.env.EXPO_PUBLIC_SUPABASE_URL || url;
export const supabaseKey: string = process.env.EXPO_PUBLIC_SUPABASE_KEY || publicKey;

// True once Supabase can send email through Roomie's own Gmail account. Then people log in
// with a code from their email. Until then they use a password.
export const canEmail = process.env.EXPO_PUBLIC_CAN_EMAIL === 'true';

// Until the project exists, the site stays in preview: compare homes on one device.
export const isLive = supabaseUrl !== '' && supabaseKey !== '';
