export interface TranslationCatalog {
  lang: string;
  dir: 'ltr' | 'rtl';
  nav: {
    mail: string;
    calendar: string;
    people: string;
    files: string;
    todo: string;
    notes: string;
    apps: string;
    settings: string;
  };
  actions: {
    newMail: string;
    searchPlaceholder: string;
    syncMailbox: string;
    save: string;
  };
  appearance: {
    title: string;
    lookStyle: string;
  };
}

const EN: TranslationCatalog = {
  lang: 'en',
  dir: 'ltr',
  nav: { mail: 'Mail', calendar: 'Calendar', people: 'People', files: 'Files', todo: 'To Do', notes: 'Notes', apps: 'More apps', settings: 'Settings' },
  actions: { newMail: 'New mail', searchPlaceholder: 'Search mail: from:alex subject:invoice has:attachment or fuzzy keywords...', syncMailbox: 'Sync Mailbox', save: 'Save' },
  appearance: { title: 'Appearance & Themes', lookStyle: 'Look / Style' },
};

const CATALOGS: Record<string, TranslationCatalog> = {
  'English (United States)': EN,
  'English (United Kingdom)': { ...EN, lang: 'en-GB' },
  'Hindi (India)': {
    lang: 'hi',
    dir: 'ltr',
    nav: { mail: 'मेल', calendar: 'कैलेंडर', people: 'संपर्क', files: 'फ़ाइलें', todo: 'कार्य', notes: 'नोट्स', apps: 'अन्य ऐप्स', settings: 'सेटिंग्स' },
    actions: { newMail: 'नया मेल', searchPlaceholder: 'मेल खोजें: from:alex subject:invoice has:attachment...', syncMailbox: 'मेलबॉक्स सिंक करें', save: 'सहेजें' },
    appearance: { title: 'दिखावट और थीम', lookStyle: 'लुक / स्टाइल' },
  },
  'Spanish (Spain)': {
    lang: 'es',
    dir: 'ltr',
    nav: { mail: 'Correo', calendar: 'Calendario', people: 'Contactos', files: 'Archivos', todo: 'Tareas', notes: 'Notas', apps: 'Más apps', settings: 'Configuración' },
    actions: { newMail: 'Nuevo correo', searchPlaceholder: 'Buscar correo: from:alex subject:factura has:attachment...', syncMailbox: 'Sincronizar buzón', save: 'Guardar' },
    appearance: { title: 'Apariencia y temas', lookStyle: 'Estilo visual' },
  },
  'French (France)': {
    lang: 'fr',
    dir: 'ltr',
    nav: { mail: 'Courrier', calendar: 'Calendrier', people: 'Contacts', files: 'Fichiers', todo: 'Tâches', notes: 'Notes', apps: 'Plus d’apps', settings: 'Paramètres' },
    actions: { newMail: 'Nouveau message', searchPlaceholder: 'Rechercher : from:alex subject:facture has:attachment...', syncMailbox: 'Synchroniser', save: 'Enregistrer' },
    appearance: { title: 'Apparence et thèmes', lookStyle: 'Style visuel' },
  },
  'German (Germany)': {
    lang: 'de',
    dir: 'ltr',
    nav: { mail: 'E-Mail', calendar: 'Kalender', people: 'Kontakte', files: 'Dateien', todo: 'Aufgaben', notes: 'Notizen', apps: 'Weitere Apps', settings: 'Einstellungen' },
    actions: { newMail: 'Neue E-Mail', searchPlaceholder: 'Suchen: from:alex subject:rechnung has:attachment...', syncMailbox: 'Postfach synchronisieren', save: 'Speichern' },
    appearance: { title: 'Darstellung & Designs', lookStyle: 'Look / Stil' },
  },
  'Arabic (RTL)': {
    lang: 'ar',
    dir: 'rtl',
    nav: { mail: 'البريد', calendar: 'التقويم', people: 'جهات الاتصال', files: 'الملفات', todo: 'المهام', notes: 'الملاحظات', apps: 'تطبيقات أخرى', settings: 'الإعدادات' },
    actions: { newMail: 'رسالة جديدة', searchPlaceholder: 'ابحث في البريد: from:alex subject:invoice...', syncMailbox: 'مزامنة البريد', save: 'حفظ' },
    appearance: { title: 'المظهر والسمات', lookStyle: 'النمط البصري' },
  },
};

export function getTranslationCatalog(language?: string): TranslationCatalog {
  return (language && CATALOGS[language]) || EN;
}
