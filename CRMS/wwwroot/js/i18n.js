// Runtime EN/AR translation layer. Arabic is the default language (RTL);
// English is opt-in via the topbar toggle. Persisted in localStorage so it
// survives navigation across the multi-page app.
//
// Usage: add data-i18n="some.key" to set textContent, or data-i18n-placeholder
// for an input's placeholder, then call applyI18n() (run automatically on
// load, and again after any innerHTML rebuild that adds new [data-i18n] nodes).
const I18N_DICT = {
  en: {
    'common.logout': 'Log out',
    'common.loading': 'Loading…',
    'common.cancel': 'Cancel',
    'common.save': 'Save',
    'common.saving': 'Saving...',
    'common.close': 'Close',
    'common.confirm': 'Confirm',
    'common.search': 'Search…',
    'common.add': '+ Add',
    'common.edit': 'Edit',
    'common.disable': 'Disable',
    'common.enable': 'Enable',
    'common.active': 'Active',
    'common.disabled': 'Disabled',
    'common.optional': 'optional',
    'common.selectOption': 'Select an option',

    'nav.report': 'Report',
    'report.title': 'Export Report',
    'report.from': 'From',
    'report.to': 'To',
    'report.export': 'Export to Excel',
    'report.exporting': 'Exporting…',
    'report.noData': 'No cases found in this date range.',
    'report.caseCount': 'cases found',

    'nav.dashboard': 'Dashboard',
    'nav.calendar': 'Calendar',
    'nav.forwardedToMe': 'Forwarded to Me',
    'nav.forwardedByMe': 'Forwarded by Me',
    'nav.manageLists': 'Manage Lists',
    'nav.userManagement': 'User Management',

    'lang.toggle': 'العربية',

    'login.appName': 'Appointment System Alamal',
    'login.subtitle': 'Secure access for hospital staff. Sign in with the credentials provided by your administrator.',
    'login.feature1': 'Patient & appointment records, always in sync',
    'login.feature2': 'Calendar-based scheduling for every department',
    'login.feature3': 'Role-based access, protected end to end',
    'login.welcome': 'Welcome back',
    'login.signInSubtitle': 'Sign in to continue to your dashboard',
    'login.username': 'Username',
    'login.usernamePlaceholder': 'Enter your username',
    'login.password': 'Password',
    'login.passwordPlaceholder': 'Enter your password',
    'login.signIn': 'Sign In',
    'login.signingIn': 'Signing in...',
    'login.footer': 'Need an account? Contact your system administrator.',

    'dashboard.casesTitle': 'Cases',
    'dashboard.filter.mine': 'Mine',
    'dashboard.filter.forwardedToMe': 'Forwarded to Me',
    'dashboard.empty': 'No cases here yet.',
    'dashboard.col.name': 'Name',
    'dashboard.col.phone': 'Phone',
    'dashboard.col.department': 'Department',
    'dashboard.col.procedure': 'Procedure',
    'dashboard.col.status': 'Status',
    'dashboard.col.appointment': 'Appointment',
    'dashboard.col.owner': 'Owner',

    'stats.title': 'Statistics',
    'stats.print': 'Print Monthly Report',
    'stats.export': 'Export to Excel',
    'stats.success': 'Successful',
    'stats.failed': 'Failed',
    'stats.waitingIn': 'Waiting In',
    'stats.total': 'Total cases',
    'stats.cases': 'cases',
    'stats.procedures': 'Procedures breakdown',
    'stats.mostUsed': 'Most used',
    'stats.noProcedures': 'No cases with a procedure yet.',
    'stats.report.hospital': 'Al Amal Hospital',
    'stats.report.title': 'Monthly Statistics Report',
    'stats.report.period': 'Period',
    'stats.report.generatedOn': 'Generated on',
    'stats.report.summary': 'Case Outcomes',
    'stats.report.procedure': 'Procedure',
    'stats.report.count': 'Count',
    'stats.report.pct': '% of Total',
    'stats.report.noProcedures': 'No procedures recorded for this month.',

    'cases.forwardedIn.title': 'Forwarded to Me',
    'cases.forwardedIn.subtitle': 'Cases a colleague forwarded to you. Open one to forward it on or record a follow-up.',
    'cases.forwardedIn.empty': 'No cases have been forwarded to you.',
    'cases.forwardedOut.title': 'Forwarded by Me',
    'cases.forwardedOut.subtitle': 'Cases you forwarded to someone else, so you can track where they are now.',
    'cases.forwardedOut.empty': 'You have not forwarded any cases yet.',
    'cases.noMatches': 'No cases match your search.',
    'cases.searchPlaceholder': 'Search by name or phone…',
    'cases.filter.all': 'All',
    'cases.filter.today': 'Today',
    'cases.filter.unsolved': 'Unsolved',
    'cases.filter.todayAppointment': "Today's Appointments",
    'common.view': 'View',
    'cases.assign': 'Assign',
    'cases.certificate': 'Certificate',

    'status.Pending': 'Pending',
    'status.Success': 'Success',
    'status.Failed': 'Failed',
    'status.Waiting': 'Follow Up',
    'status.WaitingIn': 'Waiting In',

    'calendar.title': 'Calendar',
    'calendar.prevDay': 'Previous day',
    'calendar.nextDay': 'Next day',
    'calendar.today': 'Today',
    'calendar.openSlot': 'Open',
    'calendar.bookTitle': 'Book Appointment',
    'calendar.field.name': 'Patient name',
    'calendar.field.namePlaceholder': 'Full name',
    'calendar.field.phone': 'Phone number',
    'calendar.field.description': 'Description',
    'calendar.field.descriptionPlaceholder': "Describe the patient's inquiry…",
    'calendar.field.duration': 'Time of session',
    'calendar.field.procedure': 'Procedure',
    'calendar.field.department': 'Department',
    'calendar.field.startTime': 'Start time',
    'calendar.field.room': 'Room',
    'calendar.room1': 'Room 1',
    'calendar.room2': 'Room 2',
    'dashboard.newPatient': 'New Patient',
    'calendar.field.forwardingDoctor': 'Forwarding doctor',
    'calendar.field.receivingDoctor': 'Receiving doctor',
    'calendar.book': 'Book appointment',
    'calendar.booking': 'Booking…',
    'calendar.slotTaken': 'This slot is already booked.',

    'case.field.phone': 'Phone',
    'case.field.department': 'Department',
    'case.field.procedure': 'Procedure',
    'case.field.duration': 'Time of session',
    'case.field.appointment': 'Appointment',
    'case.field.forwardingDoctor': 'Forwarding doctor',
    'case.field.receivingDoctor': 'Receiving doctor',
    'case.field.createdBy': 'Created by',
    'case.field.owner': 'Current owner',
    'case.field.forwardedBy': 'Forwarded by',
    'case.field.created': 'Created',
    'case.field.description': 'Description',
    'case.action.forward': 'Forward',
    'case.action.followUp': 'Follow-up',
    'case.backToCases': 'Back to cases',
    'case.history': 'History',
    'case.timeline.created': 'created the case',
    'case.timeline.forwardedTo': 'forwarded the case to',
    'case.forward.subtitle': 'Choose a staff member to hand this case to. They will be notified.',
    'case.forward.searchPlaceholder': 'Search by name…',
    'case.forward.noMatches': 'No matching staff.',

    'followup.title': 'Follow-up',
    'followup.outcome': 'Outcome',
    'followup.reason': 'Reason',
    'followup.reasonPlaceholder': 'Add notes about this update…',
    'followup.reasonOptional': 'Notes (optional)',
    'followup.appointmentDate': 'New appointment date & time',
    'followup.duration': 'Time of session',
    'followup.procedure': 'Procedure',
    'followup.department': 'Department',
    'followup.forwardingDoctor': 'Forwarding doctor',
    'followup.receivingDoctor': 'Receiving doctor',
    'followup.waitingTime': 'Follow-up time (optional)',

    'manageLists.title': 'Manage Lists',
    'manageLists.tab.department': 'Departments',
    'manageLists.tab.doctor': 'Doctors',
    'manageLists.tab.procedure': 'Procedures',
    'manageLists.tab.duration': 'Session Durations',
    'manageLists.subtitle.procedure': 'Procedures selectable when booking an appointment.',
    'manageLists.subtitle.duration': 'Appointment lengths offered on the calendar, in minutes.',
    'manageLists.field.minutes': 'Minutes',
    'manageLists.col.minutes': 'Minutes',
    'manageLists.noItems': 'Nothing here yet.',
    'manageLists.noMatches': 'No matches for your search.',

    'error.generic': 'Something went wrong. Please try again.',
    'error.code.INVALID_DATE_RANGE': 'Invalid date range — "From" must be on or before "To".',
    'error.code.INVALID_DURATION': 'Please select a valid time of session.',
    'error.code.INVALID_PROCEDURE': 'Please select a valid procedure.',
    'error.code.INVALID_DEPARTMENT': 'Please select a valid department.',
    'error.code.SLOT_TAKEN': 'This appointment slot is already booked. Please choose another.',
    'error.code.FOLLOWUP_REASON_REQUIRED': 'Please add a reason for this update.',
    'error.code.APPOINTMENT_DATE_REQUIRED': 'Please choose a new appointment date and time.',
    'error.code.CASE_NOT_FOUND': 'This case no longer exists.',
    'error.code.NOT_CASE_OWNER': 'This case is no longer assigned to you.',
    'error.code.CANNOT_FORWARD_SELF': 'You cannot forward a case to yourself.',
    'error.code.INVALID_FORWARD_TARGET': 'Please select a valid staff member to forward to.',
    'error.code.PROCEDURE_NAME_EXISTS': 'A procedure with this name already exists.',
    'error.code.SESSION_DURATION_EXISTS': 'This time of session already exists.'
  },
  ar: {
    'common.logout': 'تسجيل الخروج',
    'common.loading': 'جارٍ التحميل…',
    'common.cancel': 'إلغاء',
    'common.save': 'حفظ',
    'common.saving': 'جارٍ الحفظ...',
    'common.close': 'إغلاق',
    'common.confirm': 'تأكيد',
    'common.search': 'بحث…',
    'common.add': '+ إضافة',
    'common.edit': 'تعديل',
    'common.disable': 'تعطيل',
    'common.enable': 'تفعيل',
    'common.active': 'مفعل',
    'common.disabled': 'معطل',
    'common.optional': 'اختياري',
    'common.selectOption': 'اختر خيارًا',

    'nav.report': 'التقارير',
    'report.title': 'تصدير التقرير',
    'report.from': 'من',
    'report.to': 'إلى',
    'report.export': 'تصدير إلى Excel',
    'report.exporting': 'جارٍ التصدير…',
    'report.noData': 'لا توجد حالات في هذا النطاق الزمني.',
    'report.caseCount': 'حالة',

    'nav.dashboard': 'الرئيسية',
    'nav.calendar': 'التقويم',
    'nav.forwardedToMe': 'محولة إليّ',
    'nav.forwardedByMe': 'حولتها أنا',
    'nav.manageLists': 'إدارة القوائم',
    'nav.userManagement': 'إدارة المستخدمين',

    'lang.toggle': 'English',

    'login.appName': 'نظام مواعيد الأمل',
    'login.subtitle': 'دخول آمن لموظفي المستشفى. سجّل الدخول ببيانات الاعتماد التي زودك بها المسؤول.',
    'login.feature1': 'سجلات المرضى والحالات متزامنة دائمًا',
    'login.feature2': 'جدولة المواعيد بالتقويم لكل قسم',
    'login.feature3': 'صلاحيات حسب الدور، محمية بالكامل',
    'login.welcome': 'مرحبًا بعودتك',
    'login.signInSubtitle': 'سجّل الدخول للوصول إلى لوحتك',
    'login.username': 'اسم المستخدم',
    'login.usernamePlaceholder': 'أدخل اسم المستخدم',
    'login.password': 'كلمة المرور',
    'login.passwordPlaceholder': 'أدخل كلمة المرور',
    'login.signIn': 'تسجيل الدخول',
    'login.signingIn': 'جارٍ تسجيل الدخول...',
    'login.footer': 'تحتاج حسابًا؟ تواصل مع مسؤول النظام.',

    'dashboard.casesTitle': 'الحالات',
    'dashboard.filter.mine': 'حالاتي',
    'dashboard.filter.forwardedToMe': 'محولة إليّ',
    'dashboard.empty': 'لا توجد حالات هنا حتى الآن.',
    'dashboard.col.name': 'الاسم',
    'dashboard.col.phone': 'الهاتف',
    'dashboard.col.department': 'القسم',
    'dashboard.col.procedure': 'الإجراء',
    'dashboard.col.status': 'الحالة',
    'dashboard.col.appointment': 'الموعد',
    'dashboard.col.owner': 'المسؤول',

    'stats.title': 'الإحصائيات',
    'stats.print': 'طباعة تقرير شهري',
    'stats.export': 'تصدير إلى Excel',
    'stats.success': 'ناجحة',
    'stats.failed': 'فاشلة',
    'stats.waitingIn': 'انتظار داخلي',
    'stats.total': 'إجمالي الحالات',
    'stats.cases': 'حالة',
    'stats.procedures': 'توزيع الإجراءات',
    'stats.mostUsed': 'الأكثر استخداماً',
    'stats.noProcedures': 'لا توجد حالات بإجراء محدد بعد.',
    'stats.report.hospital': 'مستشفى الأمل',
    'stats.report.title': 'تقرير الإحصائيات الشهرية',
    'stats.report.period': 'الفترة',
    'stats.report.generatedOn': 'تاريخ الإنشاء',
    'stats.report.summary': 'نتائج الحالات',
    'stats.report.procedure': 'الإجراء',
    'stats.report.count': 'العدد',
    'stats.report.pct': '% من الإجمالي',
    'stats.report.noProcedures': 'لم يتم تسجيل إجراءات لهذا الشهر.',

    'cases.forwardedIn.title': 'محولة إليّ',
    'cases.forwardedIn.subtitle': 'حالات حوّلها أحد الزملاء إليك. افتح حالة لتحويلها أو تسجيل متابعة.',
    'cases.forwardedIn.empty': 'لم تُحوَّل إليك أي حالات.',
    'cases.forwardedOut.title': 'حوّلتها أنا',
    'cases.forwardedOut.subtitle': 'الحالات التي حوّلتها لشخص آخر، لتتابع وضعها الحالي.',
    'cases.forwardedOut.empty': 'لم تُحوِّل أي حالات حتى الآن.',
    'cases.noMatches': 'لا توجد حالات مطابقة لبحثك.',
    'cases.searchPlaceholder': 'البحث بالاسم أو رقم الهاتف…',
    'cases.filter.all': 'الكل',
    'cases.filter.today': 'اليوم',
    'cases.filter.unsolved': 'غير محلولة',
    'cases.filter.todayAppointment': 'مواعيد اليوم',
    'common.view': 'عرض',
    'cases.assign': 'تعيين',
    'cases.certificate': 'شهادة',

    'status.Pending': 'قيد الانتظار',
    'status.Success': 'تم بنجاح',
    'status.Failed': 'فشل',
    'status.Waiting': 'متابعة',
    'status.WaitingIn': 'انتظار داخلي',

    'calendar.title': 'التقويم',
    'calendar.prevDay': 'اليوم السابق',
    'calendar.nextDay': 'اليوم التالي',
    'calendar.today': 'اليوم',
    'calendar.openSlot': 'متاح',
    'calendar.bookTitle': 'حجز موعد',
    'calendar.field.name': 'اسم المريض',
    'calendar.field.namePlaceholder': 'الاسم الكامل',
    'calendar.field.phone': 'رقم الهاتف',
    'calendar.field.description': 'الوصف',
    'calendar.field.descriptionPlaceholder': 'وصف استفسار المريض…',
    'calendar.field.duration': 'مدة الجلسة',
    'calendar.field.procedure': 'الإجراء',
    'calendar.field.department': 'القسم',
    'calendar.field.startTime': 'وقت البداية',
    'calendar.field.room': 'الغرفة',
    'calendar.room1': 'غرفة 1',
    'calendar.room2': 'غرفة 2',
    'dashboard.newPatient': 'مريض جديد',
    'calendar.field.forwardingDoctor': 'الطبيب المحوِّل',
    'calendar.field.receivingDoctor': 'الطبيب المستقبِل',
    'calendar.book': 'حجز الموعد',
    'calendar.booking': 'جارٍ الحجز…',
    'calendar.slotTaken': 'هذا الموعد محجوز مسبقًا.',

    'case.field.phone': 'الهاتف',
    'case.field.department': 'القسم',
    'case.field.procedure': 'الإجراء',
    'case.field.duration': 'مدة الجلسة',
    'case.field.appointment': 'الموعد',
    'case.field.forwardingDoctor': 'الطبيب المحوِّل',
    'case.field.receivingDoctor': 'الطبيب المستقبِل',
    'case.field.createdBy': 'أنشأه',
    'case.field.owner': 'المسؤول الحالي',
    'case.field.forwardedBy': 'حوّله',
    'case.field.created': 'تاريخ الإنشاء',
    'case.field.description': 'الوصف',
    'case.action.forward': 'تحويل',
    'case.action.followUp': 'متابعة',
    'case.backToCases': 'العودة إلى الحالات',
    'case.history': 'السجل',
    'case.timeline.created': 'أنشأ الحالة',
    'case.timeline.forwardedTo': 'حوّل الحالة إلى',
    'case.forward.subtitle': 'اختر موظفًا لتحويل الحالة إليه. سيتم إعلامه فور التحويل.',
    'case.forward.searchPlaceholder': 'البحث بالاسم…',
    'case.forward.noMatches': 'لا يوجد موظف مطابق.',

    'followup.title': 'متابعة',
    'followup.outcome': 'النتيجة',
    'followup.reason': 'السبب',
    'followup.reasonPlaceholder': 'أضف ملاحظات حول هذا التحديث…',
    'followup.reasonOptional': 'ملاحظات (اختياري)',
    'followup.appointmentDate': 'تاريخ ووقت الموعد الجديد',
    'followup.duration': 'مدة الجلسة',
    'followup.procedure': 'الإجراء',
    'followup.department': 'القسم',
    'followup.forwardingDoctor': 'الطبيب المحوِّل',
    'followup.receivingDoctor': 'الطبيب المستقبِل',
    'followup.waitingTime': 'وقت المتابعة (اختياري)',

    'manageLists.title': 'إدارة القوائم',
    'manageLists.tab.department': 'الأقسام',
    'manageLists.tab.doctor': 'الأطباء',
    'manageLists.tab.procedure': 'الإجراءات',
    'manageLists.tab.duration': 'مدد الجلسات',
    'manageLists.subtitle.procedure': 'الإجراءات القابلة للاختيار عند حجز موعد.',
    'manageLists.subtitle.duration': 'مدد المواعيد المتاحة في التقويم، بالدقائق.',
    'manageLists.field.minutes': 'الدقائق',
    'manageLists.col.minutes': 'الدقائق',
    'manageLists.noItems': 'لا يوجد شيء هنا حتى الآن.',
    'manageLists.noMatches': 'لا توجد نتائج مطابقة لبحثك.',

    'error.generic': 'حدث خطأ ما. حاول مرة أخرى.',
    'error.code.INVALID_DATE_RANGE': 'نطاق التاريخ غير صالح — يجب أن يكون "من" قبل "إلى" أو مساوياً له.',
    'error.code.INVALID_DURATION': 'يرجى اختيار مدة جلسة صالحة.',
    'error.code.INVALID_PROCEDURE': 'يرجى اختيار إجراء صالح.',
    'error.code.INVALID_DEPARTMENT': 'يرجى اختيار قسم صالح.',
    'error.code.SLOT_TAKEN': 'هذا الموعد محجوز مسبقًا. يرجى اختيار وقت آخر.',
    'error.code.FOLLOWUP_REASON_REQUIRED': 'يرجى إضافة سبب لهذا التحديث.',
    'error.code.APPOINTMENT_DATE_REQUIRED': 'يرجى اختيار تاريخ ووقت جديد للموعد.',
    'error.code.CASE_NOT_FOUND': 'هذه الحالة غير موجودة بعد الآن.',
    'error.code.NOT_CASE_OWNER': 'هذه الحالة لم تعد مخصصة لك.',
    'error.code.CANNOT_FORWARD_SELF': 'لا يمكنك تحويل حالة إلى نفسك.',
    'error.code.INVALID_FORWARD_TARGET': 'يرجى اختيار موظف صالح للتحويل إليه.',
    'error.code.PROCEDURE_NAME_EXISTS': 'يوجد إجراء بهذا الاسم مسبقًا.',
    'error.code.SESSION_DURATION_EXISTS': 'مدة الجلسة هذه موجودة مسبقًا.'
  }
};

const I18N_STORAGE_KEY = 'alamal.lang';
const I18N_DEFAULT_LANG = 'ar';

function getLang() {
  return localStorage.getItem(I18N_STORAGE_KEY) || I18N_DEFAULT_LANG;
}

function setLang(lang) {
  localStorage.setItem(I18N_STORAGE_KEY, lang);
  window.location.reload();
}

// Translate a key; falls back to English, then to the key itself so missing
// translations are still visible (and obvious) instead of breaking the page.
function t(key) {
  const lang = getLang();
  return I18N_DICT[lang]?.[key] ?? I18N_DICT.en[key] ?? key;
}

// Maps a backend error code (or a plain English message, for safety) to a
// localized string. The API still returns legacy English text in a few
// untouched spots (e.g. ASP.NET model validation) — those pass through as-is.
function tError(message) {
  if (!message) return t('error.generic');
  return I18N_DICT[getLang()]?.[`error.code.${message}`] ?? message;
}

// Re-run after any innerHTML rebuild that introduces new [data-i18n] nodes.
function applyI18n(root = document) {
  const lang = getLang();
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';

  root.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  root.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    el.placeholder = t(el.dataset.i18nPlaceholder);
  });
}

function injectLanguageToggle() {
  // Authenticated pages: inject into drawer for mobile.
  // Desktop lang toggle is handled by nav.js (topbar-lang-btn) — skip here.
  const drawer = document.getElementById('drawer');
  if (drawer) {
    if (document.getElementById('lang-toggle')) return;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'lang-toggle';
    btn.className = 'drawer__lang-toggle';
    btn.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M3 12h18M12 3a13 13 0 0 1 0 18M12 3a13 13 0 0 0 0 18" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>' +
      `<span>${t('lang.toggle')}</span>`;
    btn.addEventListener('click', () => setLang(getLang() === 'ar' ? 'en' : 'ar'));

    drawer.appendChild(btn);
    return;
  }

  const host = document.getElementById('lang-toggle-host');
  if (!host || document.getElementById('lang-toggle')) return;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'lang-toggle';
  btn.className = 'btn-logout';
  btn.textContent = t('lang.toggle');
  btn.addEventListener('click', () => setLang(getLang() === 'ar' ? 'en' : 'ar'));

  host.appendChild(btn);
}

applyI18n();
injectLanguageToggle();
